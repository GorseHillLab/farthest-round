/**
 * The offline renderer: mixes the same voice events the synth plays into PCM samples in plain JavaScript (no Web
 * Audio). Used by the tests (loudness, clipping, pitch, length) and by `npm run audio:render`, which writes WAV
 * previews. It follows the synth's voices closely but is not sample-identical to the browser's mix.
 */
import { trackBeats, voiceEvents } from './track';
import type { Track, VoiceEvent } from './track';
import { DRUM_SPEC, MASTER_GAIN, biquad, envelopeAt, envelopePoints, freqAt, noiseSource } from './voices';

export const RENDER_RATE = 22050;
/** The soft limiter: transparent at low levels, never past 1. */
export const softLimit = (x: number): number => Math.tanh(x);

/** Mix events (times in seconds) into mono samples, `seconds` long. */
export function renderEvents(events: VoiceEvent[], seconds: number, sampleRate = RENDER_RATE): Float32Array {
  const out = new Float32Array(Math.ceil(seconds * sampleRate));
  const noise = noiseSource();
  for (const e of events) {
    const pts = envelopePoints(e.env, e.dur);
    const total = pts[pts.length - 1][0];
    const start = Math.round(e.time * sampleRate);
    const n = Math.min(Math.ceil(total * sampleRate), out.length - start);
    let phase = 0;
    // drum filter state
    const spec = e.drum ? DRUM_SPEC[e.drum] : null;
    const c = spec ? biquad(spec.type, spec.freq, spec.q, sampleRate) : null;
    let x1 = 0;
    let x2 = 0;
    let y1 = 0;
    let y2 = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sampleRate;
      const env = envelopeAt(pts, t) * e.vol;
      let v: number;
      if (c && spec) {
        const x = noise();
        const y = c.b0 * x + c.b1 * x1 + c.b2 * x2 - c.a1 * y1 - c.a2 * y2;
        x2 = x1;
        x1 = x;
        y2 = y1;
        y1 = y;
        v = y * spec.boost;
      } else {
        phase += freqAt(e, t) / sampleRate;
        phase -= Math.floor(phase);
        v = e.voice === 'tri' ? 4 * Math.abs(phase - 0.5) - 1 : phase < e.duty ? 1 : -1;
      }
      out[start + i] += v * env;
    }
  }
  return out;
}

export interface RenderOptions {
  sampleRate?: number;
  /** Tempo scale (1 = as written). */
  scale?: number;
  /** Only these channels (by index); default all. */
  channels?: number[];
  /** Seconds of ring-out after the last note. */
  tail?: number;
}

/** One play-through of a track: its notes mixed and soft-limited. The length is the track's length plus the tail. */
export function renderTrack(t: Track, opts: RenderOptions = {}): Float32Array {
  const rate = opts.sampleRate ?? RENDER_RATE;
  const scale = opts.scale ?? 1;
  const tail = opts.tail ?? 0.5;
  const keep = opts.channels ? new Set(opts.channels) : null;
  const evs = voiceEvents(keep ? { ...t, channels: t.channels.filter((_, i) => keep.has(i)) } : t, scale);
  const seconds = trackBeats(t) * (60 / (t.bpm * scale)) + tail;
  return finish(renderEvents(evs, seconds, rate));
}

/** The master stage: gain, then the soft limiter. */
export function finish(samples: Float32Array): Float32Array {
  for (let i = 0; i < samples.length; i++) samples[i] = softLimit(samples[i] * MASTER_GAIN);
  return samples;
}

/** Loudness numbers for the tests and the preview script. */
export function stats(s: Float32Array): { peak: number; rms: number; rmsDb: number; nonZero: number } {
  let peak = 0;
  let sum = 0;
  let nonZero = 0;
  for (const v of s) {
    const a = Math.abs(v);
    if (a > peak) peak = a;
    if (a > 1e-4) nonZero++;
    sum += v * v;
  }
  const rms = Math.sqrt(sum / Math.max(1, s.length));
  return { peak, rms, rmsDb: 20 * Math.log10(Math.max(rms, 1e-9)), nonZero };
}

/** The pitch of a stretch of samples in Hz by autocorrelation (smallest strong lag between `minHz` and `maxHz`), or 0. */
export function detectPitch(s: Float32Array, rate: number, minHz = 60, maxHz = 2000): number {
  const minLag = Math.floor(rate / maxHz);
  const maxLag = Math.min(Math.floor(rate / minHz), s.length >> 1);
  const r: number[] = [];
  let best = 0;
  for (let lag = minLag; lag <= maxLag; lag++) {
    let sum = 0;
    for (let i = 0; i + lag < s.length; i++) sum += s[i] * s[i + lag];
    r[lag] = sum / (s.length - lag);
    if (r[lag] > best) best = r[lag];
  }
  if (best <= 0) return 0;
  // the first lag that is a local peak within 90% of the best: avoids octave-down errors
  for (let lag = minLag + 1; lag < maxLag; lag++) {
    if (r[lag] >= best * 0.9 && r[lag] >= r[lag - 1] && r[lag] >= r[lag + 1]) {
      // parabolic refinement
      const a = r[lag - 1];
      const b = r[lag];
      const c = r[lag + 1];
      const shift = (a - c) / (2 * (a - 2 * b + c) || 1);
      return rate / (lag + shift);
    }
  }
  return 0;
}

/** 16-bit mono WAV file bytes. */
export function toWav16(samples: Float32Array, sampleRate: number): Uint8Array {
  const bytes = new Uint8Array(44 + samples.length * 2);
  const v = new DataView(bytes.buffer);
  const str = (o: number, s: string) => [...s].forEach((ch, i) => v.setUint8(o + i, ch.charCodeAt(0)));
  str(0, 'RIFF');
  v.setUint32(4, 36 + samples.length * 2, true);
  str(8, 'WAVEfmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, sampleRate, true);
  v.setUint32(28, sampleRate * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  str(36, 'data');
  v.setUint32(40, samples.length * 2, true);
  samples.forEach((x, i) => v.setInt16(44 + i * 2, Math.round(Math.max(-1, Math.min(1, x)) * 32767), true));
  return bytes;
}
