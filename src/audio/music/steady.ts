import { arrange } from '../arrange';

/** The quieter good endings (acquisition, ramen-profitable): "Santiana", easy and steady. */
export const steady = arrange({
  id: 'steady',
  title: 'Steady ending: Santiana',
  tune: 'Santiana',
  origin: 'Traditional halyard shanty (British and American, mid 1800s), in print by the 1800s.',
  bpm: 108,
  beatsPerBar: 4,
  melody: 'g4:1 g4:.5 a4:.5 b4:1 d5:1 | e5:1.5 d5:.5 b4:2 | g4:1 g4:.5 a4:.5 b4:1 d5:1 | d5:3 r:1 | e5:1 e5:.5 d5:.5 e5:1 g5:1 | g5:1.5 e5:.5 d5:2 | b4:1 b4:.5 a4:.5 g4:1 a4:1 | g4:3 r:1',
  chords: ['G', 'C', 'G', 'G', 'C', 'G', 'D', 'G'],
  style: 'shanty',
  drums: true,
  duty: 0.5,
  harmonyDuty: 0.25,
});
