/** Epitaph templates per way to leave. `{company}` and `{founder}` are filled in by the screens. TODO(content): more lines. */
import type { EpitaphSet } from '../engine/types';

export const EPITAPHS: EpitaphSet[] = [
  { exit: 'ipo', lines: ['{company} rang the bell. {founder} did not sleep, but for once it was worth it.', 'The first day of trading was loud. The second was the beginning of an ordinary, enormous job.', '{company} went public and the cap table finally made sense.'] },
  { exit: 'acquisition', lines: ['{company} found a good home. {founder} kept the lanyard.', 'Sold, signed and handed over. The integration plan was optimistic.', '{company} joined a bigger company. The best ideas moved on with it.'] },
  { exit: 'ramen-profitable', lines: ['{company} paid its own way. {founder} still eats noodles and has never been freer.', 'Small, calm and profitable. Nobody will write a headline; the bank balance is happy.', '{company} never needed the next round, and that was the point.'] },
  { exit: 'zombie', lines: ['{company} is alive, technically. The dashboard has not changed in months.', 'Not growing, not dying. {founder} checks the numbers on Mondays, from habit.', '{company} is still open, still hopeful, and long past the plan.'] },
  { exit: 'shutdown', lines: ['{company} ran out of road. {founder} learned more here than in any job.', 'The cash ended before the idea did. That happens to good companies too.', '{company} closed with its head high and its servers switched off.'] },
];
