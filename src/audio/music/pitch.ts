import { arrange } from '../arrange';

/** The pitch games: "Blow the Man Down", quick. */
const A = 'd5:1 d5:.5 d5:.5 b4:1 g4:1 | a4:1 b4:.5 a4:.5 g4:2 | d5:1 d5:.5 d5:.5 b4:1 g4:1 | a4:3 r:1';
const B = 'b4:1 b4:.5 c5:.5 d5:1 b4:1 | a4:1 b4:.5 a4:.5 g4:2 | g4:1 a4:.5 b4:.5 a4:1 f#4:1 | g4:3 r:1';
const B2 = 'b4:1 b4:.5 c5:.5 d5:1 b4:1 | a4:1 b4:.5 a4:.5 g4:2 | g4:1 a4:.5 b4:.5 a4:1 f#4:1 | g4:2 r:2';

export const pitch = arrange({
  id: 'pitch',
  title: 'Pitches: Blow the Man Down',
  tune: 'Blow the Man Down',
  origin: 'Traditional shanty (British and American, early 1800s), in print by the 1800s.',
  bpm: 152,
  beatsPerBar: 4,
  melody: [A, B, A, B2].join(' | '),
  chords: ['G', 'D', 'G', 'D', 'G', 'D', 'D', 'G', 'G', 'D', 'G', 'D', 'G', 'D', 'D', 'G'],
  style: 'shanty',
  drums: true,
  duty: 0.125,
  leadGain: 0.24,
});
