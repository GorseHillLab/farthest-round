import { arrange } from '../arrange';

/** A departure: a short "Leave Her, Johnny" phrase, slow and bare. */
export const departure = arrange({
  id: 'departure',
  title: 'Departure: Leave Her, Johnny',
  tune: 'Leave Her, Johnny',
  origin: 'Traditional pumping shanty sung at the end of a voyage (British, mid 1800s), in print by the 1800s.',
  bpm: 60,
  beatsPerBar: 4,
  melody: 'e5:1 e5:1 d5:1 c5:1 | a4:2 r:2 | c5:1 c5:1 d5:1 e5:1 | a4:3 r:1',
  chords: ['Am', 'Am', 'Dm', 'Am'],
  style: 'sparse',
  duty: 0.125,
  harmonyDuty: 0.25,
  leadGain: 0.22,
});
