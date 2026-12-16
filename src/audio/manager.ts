/**
 * The one API the screens use for sound. Sound is OFF by default; the choice is kept in the browser. Nothing is
 * created before the first user gesture (browsers refuse to start audio earlier), nothing plays while the tab is
 * hidden, and nothing touches the network: every sound is computed by `synth.ts`.
 * Where there is no browser (the tests, the simulator) every call quietly does nothing.
 */
import { TRACKS } from './music';
import type { MusicId } from './music';
import { Sequencer } from './sequencer';
import { SFX, sfxEvents } from './sfx';
import type { SfxId } from './sfx';
import { ChipSynth } from './synth';

export const SOUND_KEY = 'farthest-round.sound';
/** Seconds music takes to fade in and out. */
export const FADE = 0.6;

/** Tempo scale of the travel music per pace (and for a rest week). */
export const PACE_SCALE: Record<string, number> = { sustainable: 1, crunch: 1.12, 'death-march': 1.28, rest: 0.82 };

type Listener = (muted: boolean) => void;

interface Playing {
  id: MusicId;
  seq: Sequencer;
  bus: GainNode;
}

export class AudioManager {
  private muted = true;
  private ctx: AudioContext | null = null;
  private synth: ChipSynth | null = null;
  private sfxBus: GainNode | null = null;
  private wanted: MusicId | null = null;
  private current: Playing | null = null;
  /** A one-shot sting while it sounds; the wanted music waits for it to end. */
  private sting: Playing | null = null;
  private scale = 1;
  private unlocked = false;
  private armed = false;
  private listeners = new Set<Listener>();
  private volume = 1;

  constructor(
    private readonly storage: Pick<Storage, 'getItem' | 'setItem'> | null = typeof localStorage === 'undefined' ? null : safeStorage(),
    private readonly win: (Window & typeof globalThis) | null = typeof window === 'undefined' ? null : window,
  ) {
    this.muted = this.read() !== 'on';
  }

  private read(): string | null {
    try {
      return this.storage?.getItem(SOUND_KEY) ?? null;
    } catch {
      return null;
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  onChange(l: Listener): () => void {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  }

  /**
   * Wait for the first key press, tap or click, then make the audio context. Safe to call more than once. The listeners
   * stay: on an iPhone a context made on the first touch can stay stopped, so any later gesture starts it while sound is on.
   */
  unlockOnFirstGesture(): void {
    const w = this.win;
    if (!w || this.unlocked || this.armed) return;
    this.armed = true;
    const go = () => this.gesture();
    for (const ev of EVENTS) w.addEventListener(ev, go, true);
    w.document.addEventListener('visibilitychange', () => this.visibility());
  }

  /** A key press, tap or click: make the context if need be, and if sound is on but the context is stopped, start it. */
  private gesture(): void {
    this.unlock();
    const ctx = this.ctx;
    if (!ctx || !this.audible() || ctx.state === 'running') return;
    this.session('playback');
    void ctx.resume().catch(() => {});
    this.prime();
  }

  /**
   * An iPhone mutes web audio with its silent switch unless the page asks to be treated as playback (Safari 16.4 and
   * later). The game asks only while the player has sound on, which they chose; switching sound off gives it back.
   */
  private session(type: 'playback' | 'auto'): void {
    try {
      const s = (this.win?.navigator as { audioSession?: { type: string } } | undefined)?.audioSession;
      if (s && s.type !== type) s.type = type;
    } catch {
      /* not supported: nothing to do */
    }
  }

  /** A one-sample silent sound started inside a gesture: some iPhones only let a context make sound after one. */
  private prime(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    try {
      const src = ctx.createBufferSource();
      src.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
      src.connect(ctx.destination);
      src.start(0);
    } catch {
      /* nothing to prime */
    }
  }

  /** Create the context now. Only call from a user gesture (the key, tap and click handlers do). */
  private unlock(): void {
    if (this.unlocked || !this.win) return;
    const Ctx: typeof AudioContext | undefined = this.win.AudioContext ?? (this.win as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    this.unlocked = true;
    try {
      this.ctx = new Ctx();
      this.synth = new ChipSynth(this.ctx);
      this.sfxBus = this.synth.bus(0.9);
      this.synth.setVolume(this.volume);
    } catch {
      this.ctx = null;
      this.synth = null;
      return;
    }
    this.sync();
  }

  /** Master volume 0..1 (the listening page uses it; the game leaves it at full). */
  setVolume(v: number): void {
    this.volume = Math.max(0, Math.min(1, v));
    this.synth?.setVolume(this.volume);
  }

  setMuted(m: boolean): void {
    if (m === this.muted) return;
    this.muted = m;
    try {
      this.storage?.setItem(SOUND_KEY, m ? 'off' : 'on');
    } catch {
      /* private mode: the choice just lasts for this visit */
    }
    // switching on is itself a gesture (the key or the button), so the context may be made and started here
    this.session(m ? 'auto' : 'playback');
    if (!m) this.unlock();
    this.sync();
    if (!m) this.prime();
    for (const l of [...this.listeners]) l(m);
  }

  /** Switch sound on or off; returns the words for the screen-reader announcement. */
  toggle(): string {
    this.setMuted(!this.muted);
    return this.muted ? 'Sound off' : 'Sound on';
  }

  private audible(): boolean {
    return !this.muted && !!this.ctx && !(this.win?.document.hidden ?? false);
  }

  private visibility(): void {
    this.sync();
  }

  /** Bring the context and the music in line with muted / hidden / wanted. */
  private sync(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    if (!this.audible()) {
      this.fadeOut();
      void ctx.suspend().catch(() => {});
      return;
    }
    this.session('playback');
    void ctx.resume().catch(() => {});
    if (this.wanted && !this.sting && this.current?.id !== this.wanted) this.begin(this.wanted);
  }

  /** Play a track (a no-op if it is already playing). Remembered while muted or before the first gesture, and starts when sound is on. */
  playMusic(id: MusicId): void {
    this.wanted = id;
    if (this.audible() && !this.sting && this.current?.id !== id) this.begin(id);
  }

  stopMusic(): void {
    this.wanted = null;
    this.fadeOut();
  }

  /** Change the tempo of the travel music to suit a pace (`'sustainable'`, `'crunch'`, `'death-march'`, or `'rest'`). */
  setPaceTempo(pace: string): void {
    this.scale = PACE_SCALE[pace] ?? 1;
    if (this.current && TRACKS[this.current.id].tempoScalable) this.current.seq.setScale(this.scale);
  }

  /**
   * Play a one-shot sting (win or lose) over silence: the current music fades out first, and the wanted music
   * (the last `playMusic`) starts when the sting has finished. Nothing happens while muted or before the first gesture.
   */
  playSting(id: 'sting-win' | 'sting-lose'): void {
    if (!this.audible() || !this.synth) return;
    this.fadeOut();
    this.releaseSting();
    const ctx = this.synth.ctx;
    const now = ctx.currentTime;
    const bus = this.synth.bus(1);
    const seq = new Sequencer(this.synth, TRACKS[id], bus, now + FADE * 0.5);
    const playing: Playing = { id, seq, bus };
    seq.onEnd = () => {
      if (this.sting !== playing) return;
      this.sting = null;
      bus.disconnect();
      this.sync();
    };
    this.sting = playing;
    seq.start();
  }

  playSfx(id: SfxId): void {
    if (!this.audible() || !this.synth || !this.sfxBus || !(id in SFX)) return;
    const when = this.synth.ctx.currentTime + 0.005;
    for (const e of sfxEvents(id)) this.synth.play(e, when + e.time, this.sfxBus);
  }

  private begin(id: MusicId): void {
    if (!this.ctx || !this.synth || this.sting) return;
    const old = this.current;
    if (old) this.release(old);
    const track = TRACKS[id];
    const now = this.ctx.currentTime;
    const bus = this.synth.bus(0);
    bus.gain.setValueAtTime(0, now);
    bus.gain.linearRampToValueAtTime(1, now + FADE);
    const seq = new Sequencer(this.synth, track, bus, now + 0.05, track.tempoScalable ? this.scale : 1);
    const playing: Playing = { id, seq, bus };
    seq.onEnd = () => {
      if (this.current === playing) this.current = null;
      bus.disconnect();
    };
    this.current = playing;
    seq.start();
  }

  private releaseSting(): void {
    const p = this.sting;
    if (!p) return;
    this.sting = null;
    this.release(p);
  }

  private fadeOut(): void {
    this.releaseSting();
    if (!this.current) return;
    const p = this.current;
    this.current = null;
    this.release(p);
  }

  /** Fade a piece out and stop booking its notes; its already-booked notes die away with the fade. */
  private release(p: Playing): void {
    const ctx = this.ctx;
    p.seq.stop();
    if (!ctx) return;
    const now = ctx.currentTime;
    p.bus.gain.cancelScheduledValues(now);
    p.bus.gain.setValueAtTime(p.bus.gain.value, now);
    p.bus.gain.linearRampToValueAtTime(0, now + FADE);
    setTimeout(() => p.bus.disconnect(), (FADE + 0.4) * 1000);
  }
}

const EVENTS = ['pointerdown', 'touchend', 'click', 'keydown'] as const;

function safeStorage(): Pick<Storage, 'getItem' | 'setItem'> | null {
  try {
    return localStorage;
  } catch {
    return null;
  }
}

/** The game's one audio manager. */
export const audio = new AudioManager();

export const unlockOnFirstGesture = (): void => audio.unlockOnFirstGesture();
export const playMusic = (id: MusicId): void => audio.playMusic(id);
export const stopMusic = (): void => audio.stopMusic();
export const playSfx = (id: SfxId): void => audio.playSfx(id);
export const setMuted = (m: boolean): void => audio.setMuted(m);
export const isMuted = (): boolean => audio.isMuted();
export const setPaceTempo = (pace: string): void => audio.setPaceTempo(pace);
export const playSting = (id: 'sting-win' | 'sting-lose'): void => audio.playSting(id);
