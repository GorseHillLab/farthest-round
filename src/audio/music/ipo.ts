import { arrange, transpose } from '../arrange';

/** The IPO ending: "Bound for South Australia", triumphant, the second time round an octave up. */
const M = 'g4:1 b4:1 d5:1 d5:1 | e5:1.5 d5:.5 b4:2 | g4:1 b4:1 d5:1 d5:1 | e5:1.5 d5:.5 d5:2 | d5:1 d5:.5 e5:.5 g5:1 e5:1 | d5:1.5 b4:.5 a4:2 | g4:1 a4:1 b4:1 a4:1 | g4:3 r:1';

export const ipo = arrange({
  id: 'ipo',
  title: 'IPO: Bound for South Australia',
  tune: 'Bound for South Australia',
  origin: 'Traditional shanty (British, early to mid 1800s), in print by the 1800s.',
  bpm: 116,
  beatsPerBar: 4,
  melody: `${M} | ${transpose(M, 12)}`,
  chords: ['G', 'C', 'G', 'C', 'G', 'D', 'G', 'G', 'G', 'C', 'G', 'C', 'G', 'D', 'G', 'G'],
  style: 'shanty',
  drums: true,
  duty: 0.25,
  vibrato: { rate: 5.5, depth: 10, delay: 0.3 },
});
