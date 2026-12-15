/**
 * The chip synthesizer on Web Audio: two pulse voices (duty 12.5, 25 or 50 percent), a triangle bass voice and a
 * noise voice for drums. Notes have a linear ADSR envelope and optional vibrato; everything goes through a master
 * gain and a soft limiter. No samples and no files: every sound is computed from the note.
 */
import type { VoiceEvent } from './track';
import { DRUM_SPEC, MASTER_GAIN, envelopePoints, noiseSource, pulseCoefficients } from './voices';

export class ChipSynth {
  readonly master: GainNode;
  private readonly limiter: DynamicsCompressorNode;
  private readonly waves = new Map<number, PeriodicWave>();
  private noiseBuffer: AudioBuffer | null = null;

  constructor(readonly ctx: AudioContext) {
    this.master = ctx.createGain();
    this.master.gain.value = MASTER_GAIN;
    // a fast, hard-kneed compressor works as a soft limiter
    this.limiter = ctx.createDynamicsCompressor();
    this.limiter.threshold.value = -10;
    this.limiter.knee.value = 8;
    this.limiter.ratio.value = 12;
    this.limiter.attack.value = 0.003;
    this.limiter.release.value = 0.12;
    this.master.connect(this.limiter);
    this.limiter.connect(ctx.destination);
  }

  /** A gain stage into the master, for one piece of music (so it can fade on its own) or the effects. */
  bus(level = 1): GainNode {
    const g = this.ctx.createGain();
    g.gain.value = level;
    g.connect(this.master);
    return g;
  }

  setVolume(v: number): void {
    this.master.gain.value = MASTER_GAIN * Math.max(0, Math.min(1, v));
  }

  private wave(duty: number): PeriodicWave {
    let w = this.waves.get(duty);
    if (!w) {
      const { real, imag } = pulseCoefficients(duty);
      w = this.ctx.createPeriodicWave(real, imag);
      this.waves.set(duty, w);
    }
    return w;
  }

  private noise(): AudioBuffer {
    if (!this.noiseBuffer) {
      const rate = this.ctx.sampleRate;
      const buf = this.ctx.createBuffer(1, rate, rate);
      const data = buf.getChannelData(0);
      const n = noiseSource();
      for (let i = 0; i < data.length; i++) data[i] = n();
      this.noiseBuffer = buf;
    }
    return this.noiseBuffer;
  }

  /** Play one event at `when` (audio-clock seconds) into `dest` (default: the master). Every node stops itself: nothing can stick. */
  play(e: VoiceEvent, when: number, dest: AudioNode = this.master): void {
    const ctx = this.ctx;
    const t0 = Math.max(when, ctx.currentTime);
    const amp = ctx.createGain();
    const pts = envelopePoints(e.env, e.dur);
    amp.gain.setValueAtTime(0, t0);
    for (let i = 1; i < pts.length; i++) amp.gain.linearRampToValueAtTime(pts[i][1] * e.vol * (e.drum ? DRUM_SPEC[e.drum].boost : 1), t0 + pts[i][0]);
    amp.connect(dest);
    const stopAt = t0 + pts[pts.length - 1][0] + 0.02;

    if (e.voice === 'noise') {
      const src = ctx.createBufferSource();
      src.buffer = this.noise();
      src.loop = true;
      const spec = DRUM_SPEC[e.drum ?? 'hat'];
      const f = ctx.createBiquadFilter();
      f.type = spec.type;
      f.frequency.value = spec.freq;
      f.Q.value = spec.q;
      src.connect(f);
      f.connect(amp);
      src.start(t0, (Math.round(t0 * 997) % 900) / 1000);
      src.stop(stopAt);
      return;
    }

    const osc = ctx.createOscillator();
    if (e.voice === 'tri') osc.type = 'triangle';
    else osc.setPeriodicWave(this.wave(e.duty));
    osc.frequency.setValueAtTime(e.freq, t0);
    if (e.freqEnd) osc.frequency.exponentialRampToValueAtTime(e.freqEnd, t0 + e.dur);
    osc.connect(amp);
    osc.start(t0);
    osc.stop(stopAt);
    if (e.vibrato) {
      const lfo = ctx.createOscillator();
      const depth = ctx.createGain();
      lfo.frequency.value = e.vibrato.rate;
      depth.gain.setValueAtTime(0, t0);
      depth.gain.setValueAtTime(e.vibrato.depth, t0 + e.vibrato.delay);
      lfo.connect(depth);
      depth.connect(osc.detune);
      lfo.start(t0);
      lfo.stop(stopAt);
    }
  }
}
