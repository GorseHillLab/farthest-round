/** Sound effects: short sounds from the same chip voices (a few notes, glides and drum hits each). Pure data; the manager plays them, the tests render them. */
import { DEFAULT_ENV, DRUM_LENGTH, midiToHz } from './track';
import type { Duty, Env, VoiceEvent, VoiceId } from './track';

export type SfxId = 'menu-move' | 'menu-choose' | 'back' | 'error' | 'buy' | 'sell' | 'event' | 'leave' | 'accept' | 'arrive' | 'pitch-result';

interface Step {
  /** Seconds after the start. */
  at: number;
  voice: VoiceId;
  /** MIDI note (ignored for drums). */
  note?: number;
  /** Glide to this MIDI note. */
  to?: number;
  dur?: number;
  vol: number;
  duty?: Duty;
  env?: Env;
  drum?: 'kick' | 'snare' | 'hat';
}

const blip: Env = { a: 0.002, d: 0.04, s: 0.5, r: 0.03 };
const bell: Env = { a: 0.002, d: 0.18, s: 0.15, r: 0.1 };

export interface SfxDef {
  name: string;
  steps: Step[];
}

export const SFX: Record<SfxId, SfxDef> = {
  'menu-move': { name: 'Menu move', steps: [{ at: 0, voice: 'pulse2', note: 84, dur: 0.035, vol: 0.2, duty: 0.25, env: blip }] },
  'menu-choose': {
    name: 'Menu choose',
    steps: [
      { at: 0, voice: 'pulse1', note: 76, dur: 0.05, vol: 0.3, duty: 0.5, env: blip },
      { at: 0.055, voice: 'pulse1', note: 83, dur: 0.09, vol: 0.3, duty: 0.5, env: blip },
    ],
  },
  back: {
    name: 'Back',
    steps: [
      { at: 0, voice: 'pulse1', note: 76, dur: 0.05, vol: 0.28, duty: 0.25, env: blip },
      { at: 0.055, voice: 'pulse1', note: 69, dur: 0.09, vol: 0.28, duty: 0.25, env: blip },
    ],
  },
  error: {
    name: 'Error',
    steps: [
      { at: 0, voice: 'pulse1', note: 52, dur: 0.1, vol: 0.32, duty: 0.125, env: blip },
      { at: 0.11, voice: 'pulse1', note: 49, dur: 0.16, vol: 0.32, duty: 0.125, env: blip },
    ],
  },
  buy: {
    name: 'Buy',
    steps: [
      { at: 0, voice: 'noise', drum: 'hat', vol: 0.4 },
      { at: 0.03, voice: 'pulse1', note: 88, dur: 0.07, vol: 0.26, duty: 0.25, env: bell },
      { at: 0.1, voice: 'pulse1', note: 93, dur: 0.16, vol: 0.26, duty: 0.25, env: bell },
    ],
  },
  sell: {
    name: 'Sell',
    steps: [
      { at: 0, voice: 'pulse1', note: 93, dur: 0.07, vol: 0.26, duty: 0.25, env: bell },
      { at: 0.07, voice: 'pulse1', note: 86, dur: 0.1, vol: 0.26, duty: 0.25, env: bell },
      { at: 0.16, voice: 'noise', drum: 'hat', vol: 0.4 },
    ],
  },
  event: {
    name: 'Event sting',
    steps: [
      { at: 0, voice: 'tri', note: 55, dur: 0.4, vol: 0.5 },
      { at: 0, voice: 'pulse1', note: 67, dur: 0.12, vol: 0.28, duty: 0.25, env: blip },
      { at: 0.14, voice: 'pulse1', note: 70, dur: 0.12, vol: 0.28, duty: 0.25, env: blip },
      { at: 0.28, voice: 'pulse1', note: 74, dur: 0.3, vol: 0.28, duty: 0.25, env: bell },
    ],
  },
  leave: {
    name: 'Someone leaves',
    steps: [
      { at: 0, voice: 'pulse1', note: 72, dur: 0.2, vol: 0.28, duty: 0.5 },
      { at: 0.22, voice: 'pulse1', note: 67, dur: 0.2, vol: 0.28, duty: 0.5 },
      { at: 0.44, voice: 'pulse1', note: 60, dur: 0.5, vol: 0.28, duty: 0.5, env: { a: 0.01, d: 0.3, s: 0.3, r: 0.2 } },
      { at: 0, voice: 'tri', note: 48, dur: 0.9, vol: 0.5 },
    ],
  },
  accept: {
    name: 'Offer accepted',
    steps: [
      { at: 0, voice: 'pulse1', note: 72, dur: 0.09, vol: 0.28, duty: 0.25, env: blip },
      { at: 0.1, voice: 'pulse1', note: 76, dur: 0.09, vol: 0.28, duty: 0.25, env: blip },
      { at: 0.2, voice: 'pulse1', note: 79, dur: 0.09, vol: 0.28, duty: 0.25, env: blip },
      { at: 0.3, voice: 'pulse1', note: 84, dur: 0.35, vol: 0.3, duty: 0.25, env: bell },
      { at: 0.3, voice: 'tri', note: 48, dur: 0.35, vol: 0.5 },
    ],
  },
  arrive: {
    name: 'Landmark arrival',
    steps: [
      { at: 0, voice: 'pulse1', note: 67, dur: 0.22, vol: 0.28, duty: 0.5, env: bell },
      { at: 0.24, voice: 'pulse1', note: 74, dur: 0.22, vol: 0.28, duty: 0.5, env: bell },
      { at: 0.48, voice: 'pulse1', note: 79, dur: 0.6, vol: 0.3, duty: 0.5, env: { a: 0.01, d: 0.35, s: 0.3, r: 0.25 }, },
      { at: 0.48, voice: 'tri', note: 43, dur: 0.6, vol: 0.5 },
    ],
  },
  'pitch-result': {
    name: 'Pitch result',
    steps: [
      { at: 0, voice: 'noise', drum: 'snare', vol: 0.5 },
      { at: 0.12, voice: 'pulse1', note: 64, to: 76, dur: 0.18, vol: 0.26, duty: 0.25, env: blip },
      { at: 0.32, voice: 'pulse1', note: 79, dur: 0.1, vol: 0.28, duty: 0.25, env: blip },
      { at: 0.42, voice: 'pulse1', note: 83, dur: 0.3, vol: 0.28, duty: 0.25, env: bell },
    ],
  },
};

export const SFX_IDS = Object.keys(SFX) as SfxId[];

/** The voice events of a sound effect, times from zero. */
export function sfxEvents(id: SfxId): VoiceEvent[] {
  return SFX[id].steps.map((s) => {
    if (s.voice === 'noise') {
      const drum = s.drum ?? 'hat';
      return { time: s.at, dur: DRUM_LENGTH[drum], voice: 'noise', freq: 0, vol: s.vol, duty: 0.5, env: DEFAULT_ENV.noise, drum };
    }
    const dur = s.dur ?? 0.1;
    return { time: s.at, dur, voice: s.voice, freq: midiToHz(s.note ?? 69), freqEnd: s.to === undefined ? undefined : midiToHz(s.to), vol: s.vol, duty: s.duty ?? 0.5, env: s.env ?? DEFAULT_ENV[s.voice] };
  });
}

/** How long a sound effect lasts, in seconds, tail included. */
export function sfxSeconds(id: SfxId): number {
  return Math.max(...sfxEvents(id).map((e) => e.time + e.dur + e.env.r)) + 0.02;
}
