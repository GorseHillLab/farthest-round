import { arrange } from '../arrange';

/** Outposts and stores: "Haul Away, Joe", a brisk deep-sea shanty in D. */
const A = [
  'd5:1 d5:.5 d5:.5 e5:1 f#5:1 | a5:1.5 f#5:.5 e5:2 | d5:1 d5:.5 d5:.5 e5:1 f#5:1 | e5:3 r:1',
  'f#5:1 f#5:.5 f#5:.5 a5:1 f#5:1 | e5:1.5 d5:.5 b4:2 | d5:1 e5:.5 f#5:.5 e5:1 d5:1 | d5:3 r:1',
];
const A2 = [
  'f#5:1 f#5:.5 f#5:.5 g5:1 a5:1 | a5:1.5 f#5:.5 e5:2 | d5:1 d5:.5 d5:.5 e5:1 f#5:1 | e5:3 r:1',
  'f#5:1 f#5:.5 f#5:.5 a5:1 f#5:1 | e5:1.5 d5:.5 b4:2 | d5:1 e5:.5 f#5:.5 e5:1 d5:1 | d5:2 r:2',
];

export const outpost = arrange({
  id: 'outpost',
  title: 'Outposts: Haul Away, Joe',
  tune: 'Haul Away, Joe',
  origin: 'Traditional halyard shanty (British and American, early 1800s), in print by the 1800s.',
  bpm: 112,
  beatsPerBar: 4,
  melody: [...A, ...A2].join(' | '),
  chords: ['D', 'A', 'D', 'A', 'D', 'G', 'A', 'D', 'D', 'A', 'D', 'A', 'D', 'G', 'A', 'D'],
  style: 'shanty',
  drums: true,
  duty: 0.25,
});
