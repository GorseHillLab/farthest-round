/**
 * The track format and everything about it that needs no speaker: parsing the compact note text, turning a
 * track into note events, timing, and validation. Pure; the synth, the sequencer and the offline renderer all
 * read the same events.
 */

export type VoiceId = 'pulse1' | 'pulse2' | 'tri' | 'noise';
/** A MIDI note number (60 = middle C; on the noise voice 1 = kick, 2 = snare, 3 = hat), `null` for a rest, `'tie'` to hold the note before. */
export type Pitch = number | null | 'tie';
/** `[pitch, beats, velocity?]`: velocity is the dynamics, 0..1 (default 1). */
export type Note = [pitch: Pitch, beats: number, vel?: number];

/** Attack, decay and release in seconds; sustain is a level 0..1. */
export interface Env {
  a: number;
  d: number;
  s: number;
  r: number;
}
/** Vibrato: `rate` in Hz, `depth` in cents, starting `delay` seconds into the note. */
export interface Vibrato {
  rate: number;
  depth: number;
  delay: number;
}
export type Duty = 0.125 | 0.25 | 0.5;

export interface Channel {
  name: string;
  voice: VoiceId;
  duty?: Duty;
  /** Channel loudness, 0..1. */
  gain: number;
  env?: Env;
  vibrato?: Vibrato;
  notes: Note[];
}

export interface Track {
  id: string;
  title: string;
  /** The traditional tune the track is built on (empty for an original sting). */
  tune: string;
  /** One line: where the tune comes from. */
  origin: string;
  bpm: number;
  beatsPerBar: number;
  /** Bars (0-based, end exclusive) that repeat; `null` plays once. */
  loop: { startBar: number; endBar: number } | null;
  /** The travel music speeds up and slows down with the pace. */
  tempoScalable: boolean;
  channels: Channel[];
}

/** A note on the beat grid, ties merged. */
export interface NoteEvent {
  ch: number;
  start: number;
  beats: number;
  pitch: number;
  vel: number;
}

/** One sound for a voice at a time in seconds: what the synth and the renderer both play. */
export interface VoiceEvent {
  time: number;
  dur: number;
  voice: VoiceId;
  freq: number;
  /** Glide to this frequency over the note. */
  freqEnd?: number;
  vol: number;
  duty: number;
  env: Env;
  vibrato?: Vibrato;
  drum?: 'kick' | 'snare' | 'hat';
}

export const DRUMS = ['kick', 'snare', 'hat'] as const;
export const DRUM_LENGTH = { kick: 0.13, snare: 0.12, hat: 0.04 } as const;
export const GRID = 16; // notes sit on sixteenths of a beat

const LETTER: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const NOTE_RE = /^([a-g])([#b]?)(-?\d)$/;

export function midiOf(name: string): number | null {
  const m = NOTE_RE.exec(name);
  if (!m) return null;
  return 12 * (Number(m[3]) + 1) + LETTER[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
}

export function midiToHz(n: number): number {
  return 440 * Math.pow(2, (n - 69) / 12);
}

const TOKEN_RE = /^([a-g][#b]?-?\d|r|~|k|s|h):(\d*\.?\d+)(?:@(\d*\.?\d+))?$/;
const DRUM_ID: Record<string, number> = { k: 1, s: 2, h: 3 };

/**
 * Parse the compact text: tokens `pitch:beats[@velocity]` such as `g4:1`, `bb3:.5@.6`; `r` is a rest, `~` a tie
 * (holds the note before), `k`, `s`, `h` are kick, snare and hat for the noise voice. `|` marks a bar line; when
 * `beatsPerBar` is given every bar must add up exactly.
 */
export function parseNotes(src: string, beatsPerBar?: number): Note[] {
  const notes: Note[] = [];
  let barBeats = 0;
  let bar = 1;
  const close = () => {
    if (beatsPerBar !== undefined && Math.abs(barBeats - beatsPerBar) > 1e-9) throw new Error(`Bar ${bar} has ${barBeats} beats, not ${beatsPerBar}`);
    barBeats = 0;
    bar++;
  };
  for (const tok of src.split(/\s+/).filter(Boolean)) {
    if (tok === '|') {
      close();
      continue;
    }
    const m = TOKEN_RE.exec(tok);
    if (!m) throw new Error(`Bad note "${tok}"`);
    const beats = Number(m[2]);
    const vel = m[3] === undefined ? undefined : Number(m[3]);
    const p = m[1];
    const pitch: Pitch = p === 'r' ? null : p === '~' ? 'tie' : p in DRUM_ID ? DRUM_ID[p] : (midiOf(p) as number);
    notes.push(vel === undefined ? [pitch, beats] : [pitch, beats, vel]);
    barBeats += beats;
  }
  if (barBeats !== 0) close();
  return notes;
}

export const channelBeats = (c: Channel): number => c.notes.reduce((s, n) => s + n[1], 0);
export const trackBeats = (t: Track): number => (t.channels.length ? channelBeats(t.channels[0]) : 0);
export const trackBars = (t: Track): number => trackBeats(t) / t.beatsPerBar;
export const secondsPerBeat = (bpm: number, scale = 1): number => 60 / (bpm * scale);
/** Length of one play-through in seconds (without a ring-out tail). */
export const trackSeconds = (t: Track, scale = 1): number => trackBeats(t) * secondsPerBeat(t.bpm, scale);

/** Where the loop begins and ends, in beats (`null` for a track that plays once). */
export function loopBeats(t: Track): { start: number; end: number } | null {
  return t.loop ? { start: t.loop.startBar * t.beatsPerBar, end: t.loop.endBar * t.beatsPerBar } : null;
}

/** Every sounding note of every channel on the beat grid (ties merged, rests dropped), sorted by start then channel. */
export function trackEvents(t: Track): NoteEvent[] {
  const out: NoteEvent[] = [];
  t.channels.forEach((c, ch) => {
    let pos = 0;
    let last: NoteEvent | null = null;
    for (const [pitch, beats, vel] of c.notes) {
      if (pitch === null) {
        last = null;
      } else if (pitch === 'tie') {
        if (last) last.beats += beats;
      } else {
        last = { ch, start: pos, beats, pitch, vel: vel ?? 1 };
        out.push(last);
      }
      pos += beats;
    }
  });
  return out.sort((a, b) => a.start - b.start || a.ch - b.ch);
}

const RANGE: Record<VoiceId, [number, number]> = { pulse1: [48, 96], pulse2: [48, 96], tri: [28, 76], noise: [1, 3] };

/** Everything wrong with a track, in words (empty when it is sound). */
export function validateTrack(t: Track): string[] {
  const e: string[] = [];
  const bad = (msg: string) => e.push(`${t.id}: ${msg}`);
  if (!t.channels.length) return [`${t.id}: no channels`];
  if (!(t.bpm >= 40 && t.bpm <= 220)) bad(`tempo ${t.bpm} out of range`);
  if (!Number.isInteger(t.beatsPerBar) || t.beatsPerBar < 2 || t.beatsPerBar > 6) bad('beats per bar');
  const total = trackBeats(t);
  if (total <= 0 || Math.abs(total / t.beatsPerBar - Math.round(total / t.beatsPerBar)) > 1e-9) bad(`length ${total} beats is not whole bars`);
  const bars = Math.round(total / t.beatsPerBar);
  for (const c of t.channels) {
    if (Math.abs(channelBeats(c) - total) > 1e-9) bad(`channel ${c.name} is ${channelBeats(c)} beats, the first is ${total}`);
    if (!(c.gain > 0 && c.gain <= 1)) bad(`channel ${c.name} gain`);
    const [lo, hi] = RANGE[c.voice];
    let sounding = false;
    for (const [pitch, beats, vel] of c.notes) {
      if (!(beats > 0) || Math.abs(beats * GRID - Math.round(beats * GRID)) > 1e-9) bad(`channel ${c.name}: ${beats} beats is not on the sixteenth grid`);
      if (vel !== undefined && !(vel > 0 && vel <= 1)) bad(`channel ${c.name}: velocity ${vel}`);
      if (typeof pitch === 'number' && (pitch < lo || pitch > hi || !Number.isInteger(pitch))) bad(`channel ${c.name}: note ${pitch} outside ${lo}..${hi}`);
      if (pitch === 'tie' && !sounding) bad(`channel ${c.name}: a tie with nothing to hold`);
      sounding = pitch !== null;
    }
  }
  if (t.loop) {
    const { startBar, endBar } = t.loop;
    if (!Number.isInteger(startBar) || !Number.isInteger(endBar) || startBar < 0 || endBar > bars || startBar >= endBar) bad(`loop bars ${startBar}..${endBar} not inside the ${bars} bars`);
    else {
      const l = loopBeats(t)!;
      // a note may not run over a loop point (it would stick or be cut)
      for (const ev of trackEvents(t)) {
        const end = ev.start + ev.beats;
        if (ev.start < l.start && end > l.start) bad(`channel ${t.channels[ev.ch].name}: a note at beat ${ev.start} runs over the loop start`);
        if (ev.start < l.end && end > l.end) bad(`channel ${t.channels[ev.ch].name}: a note at beat ${ev.start} runs over the loop end`);
      }
    }
  }
  return e;
}

export const DEFAULT_ENV: Record<VoiceId, Env> = {
  pulse1: { a: 0.005, d: 0.09, s: 0.7, r: 0.05 },
  pulse2: { a: 0.004, d: 0.07, s: 0.55, r: 0.04 },
  tri: { a: 0.004, d: 0.02, s: 0.9, r: 0.035 },
  noise: { a: 0.001, d: 0.05, s: 0, r: 0.01 },
};

/** The part of its slot a note sounds, so repeated notes are heard apart. */
export const GATE = 0.93;

/** The voice event for a note event at tempo `spb` (seconds per beat), `time` seconds from the start. */
export function toVoiceEvent(t: Track, ev: NoteEvent, spb: number, time: number): VoiceEvent {
  const c = t.channels[ev.ch];
  const vol = c.gain * ev.vel;
  if (c.voice === 'noise') {
    const drum = DRUMS[Math.max(0, Math.min(2, ev.pitch - 1))];
    return { time, dur: DRUM_LENGTH[drum], voice: 'noise', freq: 0, vol, duty: 0.5, env: DEFAULT_ENV.noise, drum };
  }
  return { time, dur: ev.beats * spb * GATE, voice: c.voice, freq: midiToHz(ev.pitch), vol, duty: c.duty ?? 0.5, env: c.env ?? DEFAULT_ENV[c.voice], vibrato: c.vibrato };
}

/** The events of beats `from` up to `to` (one play-through by default), at tempo scale `scale`, times counted from `from`. */
export function voiceEvents(t: Track, scale = 1, from = 0, to = trackBeats(t)): VoiceEvent[] {
  const spb = secondsPerBeat(t.bpm, scale);
  return trackEvents(t)
    .filter((ev) => ev.start >= from && ev.start < to)
    .map((ev) => toVoiceEvent(t, ev, spb, (ev.start - from) * spb));
}
