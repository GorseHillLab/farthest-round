import { arrange } from '../arrange';
import { SHENANDOAH } from './shenandoah';

/** "Everyone comes home": "Shenandoah" in the major, warm and even. */
export const home = arrange({
  id: 'home',
  title: 'Everyone comes home: Shenandoah (major)',
  tune: 'Shenandoah',
  origin: 'American river song of the early 1800s, taken to sea and sung as a shanty; traditional, printed in the 1800s.',
  bpm: 66,
  beatsPerBar: 4,
  melody: SHENANDOAH,
  chords: ['C', 'C', 'G', 'C', 'C', 'F', 'G', 'C'],
  style: 'hymn',
  duty: 0.5,
  harmonyDuty: 0.25,
  vibrato: { rate: 5, depth: 12, delay: 0.35 },
  leadGain: 0.22,
});
