import { arrange, flatten } from '../arrange';
import { SHENANDOAH } from './shenandoah';

/** Ice crossings, rivers, events and crises: "Shenandoah" in the minor, slow and sparse. */
export const ice = arrange({
  id: 'ice',
  title: 'Ice and crisis: Shenandoah (minor)',
  tune: 'Shenandoah',
  origin: 'American river song of the early 1800s, taken to sea and sung as a shanty; traditional, printed in the 1800s.',
  bpm: 60,
  beatsPerBar: 4,
  melody: flatten(SHENANDOAH, 'eab'),
  chords: ['Cm', 'Cm', 'Gm', 'Cm', 'Cm', 'Ab', 'Gm', 'Cm'],
  style: 'sparse',
  duty: 0.125,
  harmonyDuty: 0.25,
  vibrato: { rate: 5, depth: 18, delay: 0.4 },
  leadGain: 0.22,
});
