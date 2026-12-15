import { arrange } from '../arrange';

/** Game over: a slow, sad phrase of our own (not a traditional tune), played once. */
export const gameover = arrange({
  id: 'gameover',
  title: 'Game over: a slow lament',
  tune: '',
  origin: 'An original phrase written for this game.',
  bpm: 54,
  beatsPerBar: 4,
  melody: 'e5:2 d5:1 c5:1 | b4:2 g#4:2 | a4:3 r:1 | r:4',
  chords: ['Am', 'E', 'Am', 'Am'],
  style: 'sparse',
  loop: null,
  duty: 0.125,
  harmonyDuty: 0.25,
  vibrato: { rate: 4.5, depth: 20, delay: 0.5 },
  leadGain: 0.22,
});
