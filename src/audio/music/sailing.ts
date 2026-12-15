import { arrange } from '../arrange';

/** Sailing (the travel loop): "Drunken Sailor" in D dorian. Runs faster at the forced-march pace, slower at rest. */
const LINE = 'a4:.5 a4:.5 a4:.5 a4:.5 a4:.5 a4:.5 a4:.5 f4:.5 | d4:.5 d4:.5 d4:.5 d4:.5 d4:.5 f4:.5 a4:1';
const EARLY = 'd5:1 d5:.5 c5:.5 a4:1 f4:1 | d4:3 r:1';
const HEY = 'd5:1 d5:.5 d5:.5 d5:1 c5:.5 a4:.5 | c5:1 c5:.5 c5:.5 c5:1 a4:.5 g4:.5';

export const sailing = arrange({
  id: 'sailing',
  title: 'Sailing: Drunken Sailor',
  tune: 'Drunken Sailor',
  origin: 'Traditional sea shanty (Irish and British, early 1800s), in print by the 1800s; a work song.',
  bpm: 126,
  beatsPerBar: 4,
  melody: [LINE, LINE, LINE, EARLY, HEY, HEY, HEY, EARLY].join(' | '),
  chords: ['Dm', 'Dm', 'Dm', 'Dm', 'Dm', 'Dm', 'Dm', 'Dm', 'Dm', 'C', 'Dm', 'C', 'Dm', 'C', 'Dm', 'Dm'],
  style: 'shanty',
  drums: true,
  tempoScalable: true,
  duty: 0.25,
});
