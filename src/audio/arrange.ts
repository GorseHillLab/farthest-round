/**
 * Our own arrangements: a traditional melody plus one chord per bar and a style become a whole track (lead, harmony,
 * triangle bass and, if wanted, drums). The bass lines, chord figures and drum patterns here are ours; each style
 * is a few lines of rhythm, written once and used by the tracks that need that feel.
 */
import { midiOf, parseNotes } from './track';
import type { Channel, Duty, Track, Vibrato } from './track';

export type Style = 'waltz' | 'shanty' | 'sparse' | 'hymn';

export interface Arrangement {
  id: string;
  title: string;
  tune: string;
  origin: string;
  bpm: number;
  beatsPerBar: number;
  /** The melody in the compact note text (`|` between bars). */
  melody: string;
  /** One chord per bar: `G`, `Am`, `Bb`, `D7`. */
  chords: string[];
  style: Style;
  drums?: boolean;
  /** Bars (0-based, end exclusive) that loop; omit to loop the whole track, `null` to play once. */
  loop?: { startBar: number; endBar: number } | null;
  tempoScalable?: boolean;
  duty?: Duty;
  vibrato?: Vibrato;
  /** Quieter or louder than usual. */
  leadGain?: number;
  harmonyDuty?: Duty;
}

const CHORD_RE = /^([A-G])([#b]?)(m|dim)?7?$/;

/** The chord's notes: the bass root (low), a fifth for the bass, and the third and fifth for the harmony voice. */
export function chordTones(name: string): { root: number; five: number; third: number; top: number } {
  const m = CHORD_RE.exec(name);
  if (!m) throw new Error(`Bad chord "${name}"`);
  const pc = (midiOf(`${m[1].toLowerCase()}${m[2]}4`) as number) - 60;
  let root = 36 + pc;
  if (root < 43) root += 12;
  const five = root + 7 <= 55 ? root + 7 : root - 5;
  const base = pc + 60 >= 67 ? pc + 48 : pc + 60;
  const minor = m[3] === 'm' || m[3] === 'dim';
  return { root, five, third: base + (minor ? 3 : 4), top: base + (m[3] === 'dim' ? 6 : 7) };
}

const names = ['c', 'c#', 'd', 'd#', 'e', 'f', 'f#', 'g', 'g#', 'a', 'a#', 'b'];
const noteName = (n: number): string => `${names[n % 12]}${Math.floor(n / 12) - 1}`;

/** The melody text moved up or down by `semitones`. */
export function transpose(src: string, semitones: number): string {
  return src
    .split(/\s+/)
    .map((tok) => {
      const m = /^([a-g][#b]?-?\d)(:.*)$/.exec(tok);
      return m ? noteName((midiOf(m[1]) as number) + semitones) + m[2] : tok;
    })
    .join(' ');
}

/** The melody text with the given letters flattened (a major tune turned minor: `flatten(s, 'eab')`). */
export function flatten(src: string, letters: string): string {
  return src.replace(new RegExp(`(^|\\s)([${letters}])(-?\\d)`, 'g'), '$1$2b$3');
}

type Bar = (t: ReturnType<typeof chordTones>, n: number) => { bass: string; harmony: string; drums: string };

const half = (n: number): number => n / 2;

const STYLES: Record<Style, Bar> = {
  // oom-pah-pah
  waltz: (t, n) => ({
    bass: `${noteName(t.root)}:1 r:${n - 1}`,
    harmony: `r:1 ${noteName(t.third)}:.5@.7 ${noteName(t.top)}:.5@.7 ${noteName(t.third)}:.5@.7 ${noteName(t.top)}:.5@.7`,
    drums: `k:1@.5 h:1@.4 h:1@.4`,
  }),
  // a walking root-and-fifth bass, offbeat chord stabs, kick and snare
  shanty: (t) => ({
    bass: `${noteName(t.root)}:1 ${noteName(t.five)}:1 ${noteName(t.root)}:1 ${noteName(t.five)}:1`,
    harmony: `r:.5 ${noteName(t.third)}:.5@.7 r:.5 ${noteName(t.top)}:.5@.7 r:.5 ${noteName(t.third)}:.5@.7 r:.5 ${noteName(t.top)}:.5@.7`,
    drums: `k:.5 h:.5@.5 s:.5@.8 h:.5@.5 k:.5 h:.5@.5 s:.5@.8 h:.5@.5`,
  }),
  // one held bass note, two slow held chord tones, no drums
  sparse: (t, n) => ({
    bass: `${noteName(t.root)}:${n}`,
    harmony: `${noteName(t.third)}:${half(n)}@.6 ${noteName(t.top)}:${half(n)}@.6`,
    drums: `r:${n}`,
  }),
  // even and plain, a bass note per beat pair and a rocking chord
  hymn: (t, n) => ({
    bass: `${noteName(t.root)}:${half(n)} ${noteName(t.five)}:${half(n)}`,
    harmony: Array.from({ length: n }, (_, i) => `${noteName(i % 2 ? t.top : t.third)}:1@.65`).join(' '),
    drums: `r:${n}`,
  }),
};

/** Build a whole track from an arrangement. Throws if the melody and the chords do not line up (the tests catch it). */
export function arrange(a: Arrangement): Track {
  const lead = parseNotes(a.melody, a.beatsPerBar);
  const bars = a.chords.length;
  const per = STYLES[a.style];
  const bass: string[] = [];
  const harmony: string[] = [];
  const drums: string[] = [];
  for (const c of a.chords) {
    const p = per(chordTones(c), a.beatsPerBar);
    bass.push(p.bass);
    harmony.push(p.harmony);
    drums.push(p.drums);
  }
  const channels: Channel[] = [
    { name: 'lead', voice: 'pulse1', duty: a.duty ?? 0.25, gain: a.leadGain ?? 0.26, vibrato: a.vibrato, notes: lead },
    { name: 'harmony', voice: 'pulse2', duty: a.harmonyDuty ?? 0.5, gain: 0.13, notes: parseNotes(harmony.join(' | '), a.beatsPerBar) },
    { name: 'bass', voice: 'tri', gain: 0.3, notes: parseNotes(bass.join(' | '), a.beatsPerBar) },
  ];
  if (a.drums) channels.push({ name: 'drums', voice: 'noise', gain: 0.15, notes: parseNotes(drums.join(' | '), a.beatsPerBar) });
  const track: Track = {
    id: a.id,
    title: a.title,
    tune: a.tune,
    origin: a.origin,
    bpm: a.bpm,
    beatsPerBar: a.beatsPerBar,
    loop: a.loop === undefined ? { startBar: 0, endBar: bars } : a.loop,
    tempoScalable: !!a.tempoScalable,
    channels,
  };
  const lengths = channels.map((c) => c.notes.reduce((s, n) => s + n[1], 0));
  if (lengths.some((l) => Math.abs(l - bars * a.beatsPerBar) > 1e-9)) throw new Error(`${a.id}: the melody is ${lengths[0]} beats, ${bars} chords make ${bars * a.beatsPerBar}`);
  return track;
}
