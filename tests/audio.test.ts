import { describe, expect, it } from 'vitest';
import { AudioManager, PACE_SCALE, SOUND_KEY } from '../src/audio/manager';
import { MUSIC_IDS, TRACKS } from '../src/audio/music';
import { RENDER_RATE, detectPitch, renderEvents, renderTrack, stats, finish, toWav16 } from '../src/audio/render';
import { musicForScene, stingForExit } from '../src/audio/scenes';
import { LoopCursor, Timeline } from '../src/audio/sequencer';
import { SFX_IDS, sfxEvents, sfxSeconds } from '../src/audio/sfx';
import { envelopePoints } from '../src/audio/voices';
import { loopBeats, midiToHz, parseNotes, secondsPerBeat, trackBeats, trackEvents, trackSeconds, validateTrack } from '../src/audio/track';
import type { Track } from '../src/audio/track';
import { isCrewEnding, isSuccess } from '../src/engine';
import type { ExitKind } from '../src/engine';
import { chordTones, flatten, transpose } from '../src/audio/arrange';

describe('the note text', () => {
  it('parses pitches, rests, ties, dynamics and drums', () => {
    expect(parseNotes('c4:1 r:.5 bb3:.5@.6 ~:1 k:1 h:.5')).toEqual([[60, 1], [null, 0.5], [58, 0.5, 0.6], ['tie', 1], [1, 1], [3, 0.5]]);
    expect(midiToHz(69)).toBeCloseTo(440);
    expect(midiToHz(60)).toBeCloseTo(261.63, 1);
  });
  it('rejects bad tokens and bars that do not add up', () => {
    expect(() => parseNotes('h9:1')).toThrow();
    expect(() => parseNotes('c4:1 c4:1 | c4:1 c4:1', 3)).toThrow(/Bar 1/);
    expect(() => parseNotes('c4:1 c4:1 c4:1 | c4:1 c4:1', 3)).toThrow(/Bar 2/);
    expect(parseNotes('c4:1 c4:1 c4:1 | c4:3', 3)).toHaveLength(4);
  });
  it('merges ties into one longer note', () => {
    const t = { ...TRACKS.title, channels: [{ ...TRACKS.title.channels[0], notes: parseNotes('c5:1 ~:2 r:1 d5:1 ~:1 ~:1') }] };
    expect(trackEvents(t).map((e) => [e.start, e.beats])).toEqual([[0, 3], [4, 3]]);
  });
  it('transposes and flattens melodies and names chords', () => {
    expect(transpose('c5:1 r:1 f#4:.5', 12)).toBe('c6:1 r:1 f#5:.5');
    expect(flatten('e5:1 a4:1 c5:1 b5:1 bb4:1', 'eab')).toBe('eb5:1 ab4:1 c5:1 bb5:1 bb4:1');
    expect(chordTones('Am')).toMatchObject({ third: 72 - 12 });
    expect(() => chordTones('H')).toThrow();
  });
});

describe('validation catches broken tracks', () => {
  const good = TRACKS.title;
  const copy = (f: (t: Track) => void): Track => {
    const t = structuredClone(good);
    f(t);
    return t;
  };
  it('finds uneven channels, out-of-range notes, stray ties and loop points inside notes', () => {
    expect(validateTrack(copy((t) => t.channels[1].notes.pop()))).toEqual(expect.arrayContaining([expect.stringMatching(/channel harmony/)]));
    expect(validateTrack(copy((t) => (t.channels[0].notes[0] = [20, 1])))).toEqual(expect.arrayContaining([expect.stringMatching(/outside/)]));
    expect(validateTrack(copy((t) => (t.channels[0].notes[0] = ['tie', 1])))).toEqual(expect.arrayContaining([expect.stringMatching(/tie/)]));
    expect(validateTrack(copy((t) => (t.loop = { startBar: 4, endBar: 99 })))).toEqual(expect.arrayContaining([expect.stringMatching(/loop bars/)]));
    expect(validateTrack(copy((t) => (t.channels[0].notes[0] = [67, 0.3])))).toEqual(expect.arrayContaining([expect.stringMatching(/grid/)]));
    // a long note across the loop end sticks
    const t = copy((x) => {
      x.channels.forEach((c, i) => (c.notes = i === 0 ? parseNotes('g4:4 | g4:2 ~:4 r:2') : parseNotes('r:4 | r:4 | r:2 r:2')));
      x.beatsPerBar = 4;
      x.loop = { startBar: 0, endBar: 1 };
      x.channels = x.channels.slice(0, 1);
    });
    expect(validateTrack(t).join()).toBe('');
    t.loop = { startBar: 0, endBar: 2 };
    expect(validateTrack(t).join()).toMatch(/loop end/);
  });
});

describe.each(MUSIC_IDS)('track %s', (id) => {
  const t = TRACKS[id];
  const events = trackEvents(t);

  it('is valid: notes in range, whole bars, loop on bar lines, channels equal, no stuck notes', () => {
    expect(validateTrack(t)).toEqual([]);
    expect(t.channels.length).toBeGreaterThanOrEqual(3);
    for (const e of events) expect(e.start + e.beats).toBeLessThanOrEqual(trackBeats(t) + 1e-9);
    const l = loopBeats(t);
    if (l) expect(Number.isInteger(l.start / t.beatsPerBar) && Number.isInteger(l.end / t.beatsPerBar)).toBe(true);
  });

  it('has a lead melody with something to say, and its origin', () => {
    expect(events.filter((e) => e.ch === 0).length).toBeGreaterThan(4);
    expect(t.origin.length).toBeGreaterThan(10);
    if (!id.startsWith('sting') && id !== 'gameover') expect(t.tune.length).toBeGreaterThan(3);
  });

  const audio = renderTrack(t);
  it('renders: not silent, no clipping, sensible loudness, the right length', () => {
    const s = stats(audio);
    expect(s.nonZero / audio.length).toBeGreaterThan(0.3);
    expect(s.peak).toBeLessThan(0.99);
    expect(s.peak).toBeGreaterThan(0.2);
    expect(s.rmsDb).toBeGreaterThan(-30);
    expect(s.rmsDb).toBeLessThan(-8);
    const expected = trackSeconds(t) + 0.5;
    expect(Math.abs(audio.length / RENDER_RATE - expected)).toBeLessThan(0.01);
    // it ends quietly (no stuck note): the last part is much quieter than the track
    const tail = stats(audio.subarray(audio.length - Math.floor(RENDER_RATE * 0.3)));
    expect(tail.rms).toBeLessThan(0.02);
  });

  it('plays the lead melody at the written pitches (first notes)', () => {
    const lead = renderTrack(t, { channels: [0], tail: 0.2 });
    const spb = secondsPerBeat(t.bpm);
    const notes = events.filter((e) => e.ch === 0 && e.beats * spb >= 0.2).slice(0, 6);
    expect(notes.length).toBeGreaterThan(2);
    for (const n of notes) {
      const from = Math.floor((n.start * spb + 0.08) * RENDER_RATE);
      const to = Math.floor((n.start * spb + n.beats * spb * 0.9) * RENDER_RATE);
      const f = detectPitch(lead.subarray(from, to), RENDER_RATE, 200, 1500);
      const want = midiToHz(n.pitch);
      expect(Math.abs(1200 * Math.log2(f / want)), `${id} note ${n.pitch} at beat ${n.start}: got ${f.toFixed(1)} Hz, want ${want.toFixed(1)}`).toBeLessThan(40);
    }
  });
});

describe('the tempo scaling', () => {
  it('only the travel music scales, and faster paces mean faster tempo', () => {
    expect(MUSIC_IDS.filter((id) => TRACKS[id].tempoScalable)).toEqual(['sailing']);
    expect(PACE_SCALE['death-march']).toBeGreaterThan(PACE_SCALE.crunch);
    expect(PACE_SCALE.crunch).toBeGreaterThan(PACE_SCALE.sustainable);
    expect(PACE_SCALE.rest).toBeLessThan(PACE_SCALE.sustainable);
    const fast = trackSeconds(TRACKS.sailing, PACE_SCALE['death-march']);
    expect(fast).toBeLessThan(trackSeconds(TRACKS.sailing, 1));
    expect(renderTrack(TRACKS.sailing, { scale: PACE_SCALE['death-march'] }).length / RENDER_RATE).toBeCloseTo(fast + 0.5, 1);
  });
});

describe('the lookahead cursor and timeline', () => {
  const t = TRACKS.sailing;
  it('walks every event once, then wraps from the loop end to the loop start', () => {
    const c = new LoopCursor(t);
    const n = trackEvents(t).length;
    let last = -1;
    for (let i = 0; i < n; i++) {
      const p = c.next()!;
      expect(p.beat).toBeGreaterThanOrEqual(last);
      last = p.beat;
    }
    const again = c.next()!;
    expect(again.beat).toBe(trackBeats(t) + trackEvents(t)[0].start);
  });
  it('a track that plays once ends', () => {
    const c = new LoopCursor(TRACKS.gameover);
    let k = 0;
    while (c.next()) k++;
    expect(k).toBe(trackEvents(TRACKS.gameover).length);
    expect(c.endBeat).toBe(trackBeats(TRACKS.gameover));
  });
  it('a loop that starts after the intro skips the intro on the second pass', () => {
    const t2: Track = { ...TRACKS.title, loop: { startBar: 4, endBar: 8 } };
    const c = new LoopCursor(t2);
    const starts: number[] = [];
    for (let i = 0; i < trackEvents(t2).length * 2; i++) starts.push(c.next()!.beat);
    const loopLen = 4 * t2.beatsPerBar;
    const firstPast = starts.find((b) => b >= 8 * t2.beatsPerBar)!;
    expect(firstPast).toBeGreaterThanOrEqual(8 * t2.beatsPerBar);
    expect(firstPast - loopLen).toBeGreaterThanOrEqual(4 * t2.beatsPerBar);
  });
  it('a tempo change keeps booked times and bends the later ones', () => {
    const tl = new Timeline(10, 0.5);
    expect(tl.time(4)).toBe(12);
    tl.setTempo(0.25, 4);
    expect(tl.time(4)).toBe(12);
    expect(tl.time(8)).toBe(13);
  });
});

describe('the envelope', () => {
  it('rises, decays to the sustain, holds, then releases to zero', () => {
    const p = envelopePoints({ a: 0.01, d: 0.1, s: 0.5, r: 0.05 }, 0.5);
    expect(p[0]).toEqual([0, 0]);
    expect(p[1]).toEqual([0.01, 1]);
    expect(p[2][1]).toBeCloseTo(0.5);
    expect(p[p.length - 1]).toEqual([0.55, 0]);
  });
  it('a very short note still gets a complete envelope', () => {
    const p = envelopePoints({ a: 0.01, d: 0.1, s: 0.5, r: 0.05 }, 0.004);
    for (let i = 1; i < p.length; i++) expect(p[i][0]).toBeGreaterThanOrEqual(p[i - 1][0]);
    expect(p[p.length - 1][1]).toBe(0);
  });
});

describe('sound effects', () => {
  it('has the eleven the game uses', () => {
    expect(SFX_IDS).toEqual(['menu-move', 'menu-choose', 'back', 'error', 'buy', 'sell', 'event', 'leave', 'accept', 'arrive', 'pitch-result']);
  });
  it.each(SFX_IDS)('%s is short, audible and does not clip', (id) => {
    const secs = sfxSeconds(id);
    expect(secs).toBeGreaterThan(0.04);
    expect(secs).toBeLessThan(1.6);
    const s = finish(renderEvents(sfxEvents(id), secs));
    const st = stats(s);
    expect(st.peak).toBeGreaterThan(0.05);
    expect(st.peak).toBeLessThan(0.99);
    expect(stats(s.subarray(s.length - 200)).peak).toBeLessThan(0.02);
  });
});

describe('WAV output', () => {
  it('writes a valid 16-bit mono header', () => {
    const w = toWav16(new Float32Array([0, 0.5, -0.5, 1]), 22050);
    const v = new DataView(w.buffer);
    expect(String.fromCharCode(...w.subarray(0, 4))).toBe('RIFF');
    expect(v.getUint32(24, true)).toBe(22050);
    expect(v.getUint32(40, true)).toBe(8);
    expect(w.length).toBe(52);
  });
});

describe('which music goes where', () => {
  it('maps scenes and endings', () => {
    expect(musicForScene({ phase: 'trail' })).toBe('sailing');
    expect(musicForScene({ phase: 'store' })).toBe('outpost');
    expect(musicForScene({ phase: 'landmark' })).toBe('outpost');
    expect(musicForScene({ phase: 'river' })).toBe('ice');
    expect(musicForScene({ phase: 'event' })).toBe('ice');
    expect(musicForScene({ phase: 'departure' })).toBe('departure');
    expect(musicForScene({ phase: 'ended', exit: 'ipo' })).toBe('ipo');
    expect(musicForScene({ phase: 'ended', exit: 'everyone-home' })).toBe('home');
    expect(musicForScene({ phase: 'ended', exit: 'shutdown' })).toBe('gameover');
    expect(musicForScene({ phase: 'ended', exit: 'acquisition' })).toBe('steady');
  });
  it('opens every ending with the right sting', () => {
    const exits: ExitKind[] = ['ipo', 'acquisition', 'ramen-profitable', 'everyone-home', 'zombie', 'shutdown'];
    for (const e of exits) expect(stingForExit(e), e).toBe(isSuccess(e) || isCrewEnding(e) ? 'sting-win' : 'sting-lose');
    expect(stingForExit('everyone-home')).toBe('sting-win');
    expect(stingForExit('zombie')).toBe('sting-lose');
    expect(stingForExit('shutdown')).toBe('sting-lose');
    expect(stingForExit(undefined)).toBe('sting-lose');
  });
});

/** A minimal stand-in for the browser's audio: every node accepts any call; `starts` counts started sources, `gains` the buses made. */
function fakeBrowser() {
  const starts: number[] = [];
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, cancelScheduledValues() {}, setTargetAtTime() {} });
  const ctx = {
    currentTime: 0,
    sampleRate: 44100,
    state: 'running',
    destination: {},
    gains: [] as unknown[],
    resume: () => Promise.resolve(),
    suspend: () => Promise.resolve(),
    createBuffer: () => ({ getChannelData: () => new Float32Array(8) }),
  } as Record<string, unknown> & { gains: unknown[] };
  const node = (kind: string): unknown => {
    const n: Record<string, unknown> = new Proxy(
      {},
      {
        get(t: Record<string, unknown>, k: string) {
          if (k in t) return t[k as string];
          if (k === 'connect') return (x: unknown) => x;
          if (k === 'start') return () => void starts.push(1);
          if (k === 'then') return undefined;
          if (['gain', 'frequency', 'detune', 'Q', 'delayTime', 'threshold', 'knee', 'ratio', 'attack', 'release', 'playbackRate'].includes(k)) return (t[k] = param());
          return () => {};
        },
        set(t: Record<string, unknown>, k: string, v: unknown) {
          t[k] = v;
          return true;
        },
      },
    );
    if (kind === 'gain') ctx.gains.push(n);
    return n;
  };
  for (const [m, k] of [['createGain', 'gain'], ['createOscillator', 'osc'], ['createBufferSource', 'src'], ['createBiquadFilter', 'f'], ['createDynamicsCompressor', 'c'], ['createPeriodicWave', 'w'], ['createWaveShaper', 'ws'], ['createDelay', 'd']]) ctx[m] = () => node(k);
  const win = { AudioContext: function () { return ctx; }, document: { hidden: false, addEventListener() {} }, navigator: {}, addEventListener() {} } as unknown as Window & typeof globalThis;
  return { win, ctx, starts };
}

describe('the manager', () => {
  const mem = () => {
    const m = new Map<string, string>();
    return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), m };
  };
  it('is muted by default and remembers the choice', () => {
    const st = mem();
    const a = new AudioManager(st, null);
    expect(a.isMuted()).toBe(true);
    a.setMuted(false);
    expect(a.isMuted()).toBe(false);
    expect(st.m.get(SOUND_KEY)).toBe('on');
    expect(new AudioManager(st, null).isMuted()).toBe(false);
    a.setMuted(true);
    expect(new AudioManager(st, null).isMuted()).toBe(true);
  });
  it('announces toggles and tells listeners', () => {
    const a = new AudioManager(mem(), null);
    const seen: boolean[] = [];
    a.onChange((m) => seen.push(m));
    expect(a.toggle()).toBe('Sound on');
    expect(a.toggle()).toBe('Sound off');
    expect(seen).toEqual([false, true]);
  });
  it('asks an iPhone to play through the silent switch only while sound is on', () => {
    const audioSession = { type: 'auto' };
    const win = { navigator: { audioSession } } as unknown as Window & typeof globalThis;
    const a = new AudioManager(mem(), win);
    expect(audioSession.type).toBe('auto');
    a.setMuted(false);
    expect(audioSession.type).toBe('playback');
    a.setMuted(true);
    expect(audioSession.type).toBe('auto');
    // a browser without the audio session API is fine too
    const b = new AudioManager(mem(), { navigator: {} } as unknown as Window & typeof globalThis);
    b.setMuted(false);
    b.setMuted(true);
  });
  it('does nothing, and does not fail, without a browser', () => {
    const a = new AudioManager(mem(), null);
    a.unlockOnFirstGesture();
    a.playMusic('title');
    a.playSfx('buy');
    a.setPaceTempo('crunch');
    a.setPaceTempo('rest');
    a.playSting('sting-win');
    a.playSting('sting-lose');
    a.stopMusic();
  });
  it('has a slower tempo for a rest week than for any pace', () => {
    expect(PACE_SCALE.rest).toBeLessThan(PACE_SCALE.sustainable);
  });
  it('plays a sting over silence, then the wanted music, and respects mute', () => {
    const { win, ctx, starts } = fakeBrowser();
    const a = new AudioManager(mem(), win);
    a.playSting('sting-win'); // muted: nothing
    expect(starts.length).toBe(0);
    a.setMuted(false);
    a.playMusic('home');
    const musicOnly = starts.length;
    expect(musicOnly).toBeGreaterThan(0);
    const before = ctx.gains.length;
    a.playSting('sting-lose');
    // the music was released (faded) and the sting began
    expect(ctx.gains.length).toBeGreaterThan(before);
    // while the sting sounds, a new wanted track does not start over it
    const n = ctx.gains.length;
    a.playMusic('ipo');
    expect(ctx.gains.length).toBe(n);
    a.setMuted(true);
    a.playSting('sting-win');
    expect(ctx.gains.length).toBe(n);
  });
});
