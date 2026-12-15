import { arrange } from '../arrange';

/** Title: "Spanish Ladies", a slow waltz (3/4). The pick-up note sits at the end of a phrase so the loop flows. */
const A = 'g4:1 g4:.5 g4:.5 a4:.5 b4:.5 | d5:1.5 b4:.5 a4:.5 g4:.5 | a4:1 a4:.5 b4:.5 a4:1 | g4:2 d4:1';
const B = 'g4:1 g4:.5 g4:.5 a4:.5 b4:.5 | d5:1.5 b4:.5 a4:.5 g4:.5 | a4:1 b4:.5 a4:.5 g4:1 | g4:2 r:1';
const C = 'b4:1 b4:.5 c5:.5 d5:1 | d5:1 d5:.5 e5:.5 d5:1 | c5:1 b4:.5 c5:.5 a4:1 | b4:2 d4:1';
const D = 'g4:1 g4:.5 a4:.5 b4:1 | d5:1 b4:.5 a4:.5 g4:1 | a4:1 a4:.5 b4:.5 a4:1 | g4:2 d4:1';

export const title = arrange({
  id: 'title',
  title: 'Title: Spanish Ladies',
  tune: 'Spanish Ladies',
  origin: 'English naval song of the late 1700s, printed in the 1800s; traditional.',
  bpm: 84,
  beatsPerBar: 3,
  melody: [A, B, C, D].join(' | '),
  chords: ['G', 'G', 'D', 'G', 'G', 'G', 'D', 'G', 'Em', 'D', 'Am', 'D', 'G', 'G', 'D', 'G'],
  style: 'waltz',
  duty: 0.25,
  vibrato: { rate: 5.5, depth: 14, delay: 0.25 },
});
