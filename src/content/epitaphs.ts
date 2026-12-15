/**
 * Epitaph templates for the ship's log of lost (and finished) expeditions, one set per way to end.
 * `{company}` and `{founder}` are filled in by the screens. Nobody dies in this game: people leave, and lines are kind.
 * How people leave has its own words in display.ts (DEPARTURE_DISPLAY).
 */
import type { EpitaphSet } from '../engine/types';

export const EPITAPHS: EpitaphSet[] = [
  { exit: 'ipo', lines: ['{company} planted the flag. {founder} did not sleep, but for once it was worth it.', 'The first day of trading was loud. The second was the beginning of an ordinary, enormous job.', '{company} went public and the cap table finally made sense.', 'The far shore, at last. The crew cheered, then asked what the next voyage was.'] },
  { exit: 'acquisition', lines: ['{company} was taken in tow by a bigger ship. {founder} kept the lanyard.', 'Sold, signed and handed over. The integration plan was optimistic.', '{company} joined a bigger expedition. The best ideas moved on with it.', 'A good berth on a larger ship. The old flag is folded in a drawer.'] },
  { exit: 'ramen-profitable', lines: ['{company} wintered on its own earnings. {founder} still eats noodles and has never been freer.', 'Small, calm and profitable. Nobody will write a headline; the ledger is happy.', '{company} never needed the next round, and that was the point.', 'A snug harbour and a warm stove. The ship pays for itself.'] },
  { exit: 'everyone-home', lines: ['{company} did not plant a flag. Every soul who sailed came home, and that was the real record.', 'No exit, no bell, no headline. {founder} counted the crew on the quay: all of them.', 'The goal was missed and the team was kept. Both of those are things you can build on.', '{company} turned back with the whole crew, in good heart. The next voyage starts with friends.'] },
  { exit: 'zombie', lines: ['{company} is adrift, technically. The dashboard has not changed in months.', 'Not sailing, not sinking. {founder} checks the numbers on Mondays, from habit.', '{company} is still afloat, still hopeful, and long past the plan.', 'The wind dropped and the sails hang. The ship waits for a reason to move.'] },
  { exit: 'shutdown', lines: ['{company} was lost in the ice. {founder} learned more here than in any job.', 'The stores ran out before the idea did. That happens to good expeditions too.', '{company} closed with its head high and its servers switched off.', 'The ship is gone and the crew walked off. They will sail again, wiser and with better maps.'] },
];
