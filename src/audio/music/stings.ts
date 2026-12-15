import { arrange } from '../arrange';

/** Two short original stings (not traditional tunes), played once. */
export const stingWin = arrange({
  id: 'sting-win',
  title: 'Sting: good news',
  tune: '',
  origin: 'An original fanfare written for this game.',
  bpm: 132,
  beatsPerBar: 4,
  melody: 'g4:.5 c5:.5 e5:.5 g5:.5 c6:2 | c6:4',
  chords: ['C', 'C'],
  style: 'sparse',
  loop: null,
  duty: 0.25,
});

export const stingLose = arrange({
  id: 'sting-lose',
  title: 'Sting: bad news',
  tune: '',
  origin: 'An original phrase written for this game.',
  bpm: 76,
  beatsPerBar: 4,
  melody: 'e5:1 d5:1 b4:1 a4:1 | g#4:4',
  chords: ['Am', 'E'],
  style: 'sparse',
  loop: null,
  duty: 0.125,
});
