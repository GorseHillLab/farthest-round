/**
 * The sequencer. The pure half (`LoopCursor`, `Timeline`) walks a track's events through its loop and turns beats
 * into seconds, and is unit-tested without a speaker. `Sequencer` is the thin Web Audio half: a lookahead
 * scheduler that books notes on the audio clock a little ahead of time (a short timer only tops the queue up, so
 * the timer's drift never reaches the music).
 */
import { loopBeats, secondsPerBeat, toVoiceEvent, trackBeats, trackEvents } from './track';
import type { NoteEvent, Track, VoiceEvent } from './track';
import type { ChipSynth } from './synth';

/** Walks the events in order, wrapping from the loop end back to the loop start; `beat` is the absolute beat since the start. */
export class LoopCursor {
  private readonly events: NoteEvent[];
  private readonly loop: { start: number; end: number } | null;
  private readonly total: number;
  private i = 0;
  /** Beats already played in earlier passes of the loop. */
  private offset = 0;

  constructor(track: Track) {
    this.events = trackEvents(track);
    this.loop = loopBeats(track);
    this.total = trackBeats(track);
  }

  /** The next event and its absolute beat, without moving; `null` when a track that plays once is over. */
  peek(): { ev: NoteEvent; beat: number } | null {
    const end = this.loop ? this.loop.end : this.total;
    for (;;) {
      if (this.i < this.events.length && this.events[this.i].start < end) return { ev: this.events[this.i], beat: this.offset + this.events[this.i].start };
      if (!this.loop) return null;
      // wrap: the next pass starts at the loop start
      this.offset += this.loop.end - this.loop.start;
      this.i = this.events.findIndex((e) => e.start >= this.loop!.start);
      if (this.i < 0) return null;
    }
  }

  next(): { ev: NoteEvent; beat: number } | null {
    const p = this.peek();
    if (p) this.i++;
    return p;
  }

  /** The absolute beat where the music ends (for a track that plays once), or `Infinity`. */
  get endBeat(): number {
    return this.loop ? Infinity : this.total;
  }
}

/** Beats to seconds with a tempo that can change: a change keeps every time already booked and bends only what comes later. */
export class Timeline {
  private anchorBeat = 0;
  constructor(
    private anchorTime: number,
    private spb: number,
  ) {}

  time(beat: number): number {
    return this.anchorTime + (beat - this.anchorBeat) * this.spb;
  }

  setTempo(spb: number, atBeat: number): void {
    this.anchorTime = this.time(atBeat);
    this.anchorBeat = atBeat;
    this.spb = spb;
  }

  get secondsPerBeat(): number {
    return this.spb;
  }
}

/** How far ahead of the audio clock notes are booked, and how often the queue is topped up (seconds). */
export const LOOKAHEAD = 0.3;
export const TICK = 0.08;

export class Sequencer {
  private cursor: LoopCursor;
  private timeline: Timeline;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private lastBeat = 0;
  private scale: number;
  private running = false;
  /** Called once when a track that plays once has finished sounding. */
  onEnd: () => void = () => {};

  constructor(
    private readonly synth: ChipSynth,
    private readonly track: Track,
    private readonly dest: AudioNode,
    startAt: number,
    scale = 1,
  ) {
    this.cursor = new LoopCursor(track);
    this.scale = scale;
    this.timeline = new Timeline(startAt, secondsPerBeat(track.bpm, scale));
  }

  start(): void {
    this.running = true;
    this.tick();
  }

  /** Change the tempo scale (pace): applies from the next note booked. */
  setScale(scale: number): void {
    if (scale === this.scale) return;
    this.scale = scale;
    this.timeline.setTempo(secondsPerBeat(this.track.bpm, scale), this.lastBeat);
  }

  stop(): void {
    this.running = false;
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
  }

  private tick = (): void => {
    if (!this.running) return;
    const horizon = this.synth.ctx.currentTime + LOOKAHEAD;
    for (;;) {
      const p = this.cursor.peek();
      if (!p) {
        // a one-shot: tell the owner when the last note has had time to ring out
        const endAt = this.timeline.time(this.cursor.endBeat) + 0.3;
        this.timer = setTimeout(() => {
          this.running = false;
          this.onEnd();
        }, Math.max(0, (endAt - this.synth.ctx.currentTime) * 1000));
        return;
      }
      const when = this.timeline.time(p.beat);
      if (when > horizon) break;
      this.cursor.next();
      this.lastBeat = p.beat;
      const e: VoiceEvent = toVoiceEvent(this.track, p.ev, this.timeline.secondsPerBeat, when);
      this.synth.play(e, when, this.dest);
    }
    this.timer = setTimeout(this.tick, TICK * 1000);
  };
}
