/** The shared maths of the chip voices (envelopes, wave shapes, noise, drum filters), used by the Web Audio synth and the offline renderer alike. */
import type { Env, VoiceEvent } from './track';

export type Points = [number, number][];

/** The envelope as straight segments, [time, level]: attack, decay to the sustain level, held to the note's end, then the release to zero. */
export function envelopePoints(env: Env, dur: number): Points {
  const pts: Points = [[0, 0]];
  const a = Math.max(0.0005, Math.min(env.a, dur));
  pts.push([a, 1]);
  let level = 1;
  if (dur > a) {
    const d = Math.min(env.d, dur - a);
    level = env.d > 0 ? 1 - (1 - env.s) * (d / env.d) : env.s;
    pts.push([a + d, level]);
  } else {
    level = 1;
  }
  const end = Math.max(dur, a);
  if (end > pts[pts.length - 1][0]) pts.push([end, level]);
  pts.push([end + env.r, 0]);
  return pts;
}

/** Envelope level at time `t` (seconds from the note's start). */
export function envelopeAt(pts: Points, t: number): number {
  if (t <= 0) return 0;
  for (let i = 1; i < pts.length; i++) {
    if (t <= pts[i][0]) {
      const [t0, l0] = pts[i - 1];
      const [t1, l1] = pts[i];
      return t1 === t0 ? l1 : l0 + ((l1 - l0) * (t - t0)) / (t1 - t0);
    }
  }
  return 0;
}

/** Fourier coefficients of a pulse wave of the given duty (for a Web Audio PeriodicWave): band-limited, no aliasing. */
export function pulseCoefficients(duty: number, harmonics = 48): { real: Float32Array; imag: Float32Array } {
  const real = new Float32Array(harmonics + 1);
  const imag = new Float32Array(harmonics + 1);
  for (let n = 1; n <= harmonics; n++) {
    const k = (2 / (n * Math.PI)) * Math.sin(n * Math.PI * duty);
    real[n] = k * Math.cos(n * Math.PI * duty);
    imag[n] = k * Math.sin(n * Math.PI * duty);
  }
  return { real, imag };
}

/** A small seeded noise source, -1..1 (xorshift), the same in the synth and the renderer. */
export function noiseSource(seed = 0x9e3779b9): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 0x80000000 - 1;
  };
}

export interface DrumSpec {
  type: 'lowpass' | 'bandpass' | 'highpass';
  freq: number;
  q: number;
  /** Loudness correction after the filter. */
  boost: number;
}
export const DRUM_SPEC: Record<'kick' | 'snare' | 'hat', DrumSpec> = {
  kick: { type: 'lowpass', freq: 140, q: 0.8, boost: 3.2 },
  snare: { type: 'bandpass', freq: 1900, q: 0.7, boost: 1.4 },
  hat: { type: 'highpass', freq: 7000, q: 0.7, boost: 0.8 },
};

/** Biquad coefficients (RBJ cookbook), normalised by a0: what a Web Audio BiquadFilter does. */
export function biquad(type: DrumSpec['type'], freq: number, q: number, sampleRate: number): { b0: number; b1: number; b2: number; a1: number; a2: number } {
  const w = (2 * Math.PI * freq) / sampleRate;
  const cos = Math.cos(w);
  const alpha = Math.sin(w) / (2 * q);
  let b0: number, b1: number, b2: number;
  if (type === 'lowpass') {
    b0 = (1 - cos) / 2;
    b1 = 1 - cos;
    b2 = b0;
  } else if (type === 'highpass') {
    b0 = (1 + cos) / 2;
    b1 = -(1 + cos);
    b2 = b0;
  } else {
    b0 = alpha;
    b1 = 0;
    b2 = -alpha;
  }
  const a0 = 1 + alpha;
  return { b0: b0 / a0, b1: b1 / a0, b2: b2 / a0, a1: (-2 * cos) / a0, a2: (1 - alpha) / a0 };
}

/** Frequency of a (possibly gliding, possibly vibrato) voice at time `t` into the note. */
export function freqAt(e: VoiceEvent, t: number): number {
  const base = e.freqEnd && e.dur > 0 ? e.freq * Math.pow(e.freqEnd / e.freq, Math.min(1, t / e.dur)) : e.freq;
  const v = e.vibrato;
  if (v && t > v.delay) return base * Math.pow(2, (v.depth * Math.sin(2 * Math.PI * v.rate * (t - v.delay))) / 1200);
  return base;
}

/** Master loudness before the soft limiter, in the synth and in the renderer. */
export const MASTER_GAIN = 0.7;
