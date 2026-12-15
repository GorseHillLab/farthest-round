/**
 * The voyage south: landmarks sorted by `at` (traction points, 0..2000), with its forks.
 * Routes: 'main' (default) and 'pivot' (after the Pivot Strait: fewer stops, a jump ahead, riskier). Landmarks from the
 * pack onward are on both routes. `name` is the expedition name, `plain` says what it means in startup terms.
 * Real geography is used lightly; ids are internal and stay stable.
 */
import type { Landmark, RiverSpec } from '../engine/types';

function river(r: RiverSpec): RiverSpec {
  return r;
}

const BOTH: Landmark['routes'] = ['main', 'pivot'];

export const LANDMARKS: Landmark[] = [
  { id: 'kitchen-table', name: 'Home Port', plain: 'The kitchen table: day one', kind: 'start', at: 0, picture: 'kitchen-table', text: 'Two laptops, one kettle and a chart of ideas pinned to the wall. The quay is outside and the ice is a long way south.' },
  { id: 'incorporation', name: 'Signing the Articles', plain: 'Incorporation', kind: 'milestone', at: 40, picture: 'incorporation', text: 'Everyone signs the ship\'s articles. The company is real, and so is the lawyer\'s bill.', onArrive: [{ type: 'cost', amount: 1500 }, { type: 'reputation', amount: 2 }] },
  { id: 'coworking-space', name: 'The Whaling Station', plain: 'A coworking space: shared desks, supplies and crew', kind: 'fort-coworking', at: 90, picture: 'coworking', text: 'A shared hut with a stove, a long table and a noticeboard of people who might sign on or lend a hand.' },
  { id: 'prototype-ridge', name: 'The Roaring Forties', plain: 'Building the first prototype', kind: 'milestone', at: 140, picture: 'prototype-ridge', text: 'Fast winds, wild seas and the first prototype standing at last. It limps, but it stands.', onArrive: [{ type: 'product', amount: 6 }, { type: 'morale', amount: 4 }] },
  { id: 'first-real-user', name: 'Discovery Hut', plain: 'Your first real user: customer discovery', kind: 'milestone', at: 200, picture: 'first-user', text: 'A stranger walked in out of the weather, used the thing on purpose and wrote about it afterwards. Kindly, mostly.', onArrive: [{ type: 'reputation', amount: 3 }, { type: 'morale', amount: 5 }] },
  { id: 'demo-day', name: 'The Patron Dinner', plain: 'An accelerator: demo day, mentors and a standard deal', kind: 'fort-accelerator', at: 260, picture: 'accelerator', text: 'The Geographical Society\'s long table, candles, and sponsors with open cheque books. Old captains hold court by the fire.' },
  { id: 'launch-day', name: 'Casting Off', plain: 'Your public launch', kind: 'milestone', at: 320, picture: 'launch', text: 'The whole quay came to see you off. The public looked at your launch for a whole afternoon.', onArrive: [{ type: 'reputation', amount: 4 }, { type: 'customers', amount: 3 }] },
  {
    id: 'preseed-river', name: 'The Pre-seed Ice', plain: 'Runway crunch before the first real round', kind: 'river', at: 380, picture: 'river-preseed',
    text: 'The money you set out with is running low. The far side is a first real round. How will you cross the ice?',
    river: river({ skill: 'financeOps', difficulty: 0.6, vendorCost: 8000, hackDebt: 6, failure: { cashLoss: 15000, weeksLost: 3, morale: 8, tractionLoss: 40 } }),
  },
  { id: 'first-paying-customer', name: 'First Paying Cargo', plain: 'Your first paying customer', kind: 'milestone', at: 450, picture: 'first-customer', text: 'Someone paid real money for what you carry. You will frame the first receipt.', onArrive: [{ type: 'flag', flag: 'revenue-on' }, { type: 'customers', amount: 5 }, { type: 'morale', amount: 6 }] },
  { id: 'seed-round', name: 'The Crew Signs On', plain: 'The seed round: hiring opens', kind: 'milestone', at: 520, picture: 'seed-round', text: 'The seed patrons have backed the voyage. From here you can sign on a crew, if you can feed them.', onArrive: [{ type: 'openHiring' }] },
  { id: 'founder-fight-gulch', name: 'The Officers\' Quarrel', plain: 'Cofounder conflict', kind: 'milestone', at: 590, picture: 'gulch', text: 'Every ship\'s officers come to this. Some come out different people.', forceEvent: 'founder-fight' },
  { id: 'conference-city', name: 'The Lecture Circuit', plain: 'A conference and trade show: leads, introductions, hires', kind: 'fort-conference', at: 660, picture: 'conference', text: 'Lantern slides, port exhibitions and a stall for everyone. Somebody important is working the room.' },
  {
    id: 'pivot-pass', name: 'The Pivot Strait', plain: 'Fork: stay the course or pivot to a new idea', kind: 'fork', at: 730, picture: 'pivot-pass',
    text: 'The channel splits. The old route is long but charted. The strait is shorter and narrower, and nobody has sounded the water on the far side.',
    fork: [
      { id: 'stay', label: 'Keep your heading', text: 'Keep the product, the customers and the plan.' },
      { id: 'pivot', label: 'Take the Pivot Strait', text: 'Jump ahead 200 points on a new idea. Product quality and customers take a hit; the water gets riskier.', route: 'pivot', effects: [{ type: 'traction', amount: 200 }, { type: 'product', amount: -25 }, { type: 'customers', amount: -25 }, { type: 'morale', amount: -6 }, { type: 'flag', flag: 'pivoted' }] },
    ],
  },
  {
    id: 'compliance-river', name: 'The Compliance Strait', plain: 'Regulation, audits and paperwork', kind: 'river', at: 800, picture: 'river-compliance',
    text: 'Forms, inspections and a very polite harbour official. The strait is wide, grey and mostly paperwork.',
    river: river({ skill: 'financeOps', difficulty: 0.62, vendorCost: 30000, hackDebt: 8, failure: { cashLoss: 40000, weeksLost: 4, morale: 8, tractionLoss: 50 } }),
  },
  { id: 'series-a', name: 'A New Ship, a Bigger Charter', plain: 'Series A: bigger investors, growth questions', kind: 'milestone', at: 880, picture: 'series-a', text: 'Bigger patrons are circling and their questions are about growth, not hope.' },
  { id: 'scaling-desert', name: 'The Doldrums', plain: 'Scaling strain: culture and hiring', kind: 'milestone', at: 960, picture: 'desert', text: 'More hands, more meetings, and not a breath of wind. Culture does not scale on its own.', onArrive: [{ type: 'morale', amount: -6 }, { type: 'friction', amount: 8 }] },
  {
    id: 'rewrite-river', name: 'The Rewrite Floes', plain: 'Rebuilding the product for the new idea', kind: 'river', at: 1000, routes: ['pivot'], picture: 'river-rewrite',
    text: 'The new idea needs a new hull. The water is cold and the floes are moving.',
    river: river({ skill: 'engineering', difficulty: 0.65, vendorCost: 40000, hackDebt: 12, failure: { cashLoss: 40000, weeksLost: 4, morale: 10, tractionLoss: 50 } }),
  },
  {
    id: 'valley-of-death', name: 'Beset in the Pack', plain: 'The valley of death: a long gap between rounds', kind: 'river', at: 1050, routes: BOTH, picture: 'valley',
    text: 'The ice has closed round the ship and the money from the last round is thin. You cannot go on and you cannot go back: wait, ration, and keep the crew busy.',
    river: river({ skill: 'sales', difficulty: 0.7, vendorCost: 80000, hackDebt: 10, failure: { cashLoss: 100000, weeksLost: 6, morale: 12, tractionLoss: 70 } }),
  },
  { id: 'new-market', name: 'The Uncharted Coast', plain: 'The new market after a pivot', kind: 'milestone', at: 1080, routes: ['pivot'], picture: 'new-market', text: 'The new customers are real. The old ones are a story you tell in port.', onArrive: [{ type: 'product', amount: 10 }, { type: 'customers', amount: 20 }, { type: 'morale', amount: 5 }] },
  { id: 'ship-crushed', name: 'The Ship Is Crushed', plain: 'A crisis that breaks the old plan and forces a decision', kind: 'milestone', at: 1100, routes: BOTH, picture: 'ship-crushed', text: 'The pack tightens. Timbers groan, then give. The ship you built the plan around is lost, and the crew is standing on the ice looking at you.', forceEvent: 'ship-crushed' },
  { id: 'ice-camp', name: 'Ice Camp', plain: 'Routine and morale after the setback', kind: 'milestone', at: 1130, routes: BOTH, picture: 'ice-camp', text: 'Tents, a stove, a timetable on the wall. The camp is small and the days are orderly. Routine is what holds a crew together.', onArrive: [{ type: 'morale', amount: 3 }, { type: 'techDebt', amount: -4 }] },
  { id: 'competitor-canyon', name: 'The Race for the Pole', plain: 'A competitor is chasing the same market', kind: 'milestone', at: 1165, routes: BOTH, picture: 'canyon', text: 'Another expedition has the same chart and a bigger ship. It is not a compliment, but it is proof the pole is worth reaching.', forceEvent: 'competitor-copy' },
  {
    id: 'boat-journey', name: 'The Boat Journey', plain: 'A bridge round: a small crew goes for help', kind: 'fork', at: 1195, routes: BOTH, picture: 'boat-journey',
    text: 'The money will not last the winter. One option is to send a small crew in the lifeboat to find help: a bridge round that costs equity. The other is to stay together and make the stores last.',
    fork: [
      { id: 'send-boat', label: 'Send the boat for help', text: 'A bridge round: about $100,000 in cash for a sliver of equity. A small crew goes, and the ones left behind feel it.', effects: [{ type: 'cash', amount: 100000 }, { type: 'dilute', percent: 8 }, { type: 'friction', amount: 6 }, { type: 'morale', amount: -3 }, { type: 'flag', flag: 'boat-sent' }] },
      { id: 'stay-together', label: 'Stay together and wait', text: 'No new money. The camp pulls closer, and a week of rest does the crew good.', effects: [{ type: 'morale', amount: 5 }, { type: 'friction', amount: -8 }, { type: 'weeks', amount: 1 }] },
    ],
  },
  {
    id: 'down-round-gap', name: 'Elephant Island', plain: 'The down-round gap: bare survival on a lower valuation', kind: 'river', at: 1235, routes: BOTH, picture: 'river-down-round',
    text: 'A bare shingle spit with no shelter but an upturned boat. The market cooled and last year\'s price tag looks brave. Cross it with a plan, not a prayer.',
    river: river({ skill: 'financeOps', difficulty: 0.62, vendorCost: 60000, hackDebt: 8, failure: { cashLoss: 80000, weeksLost: 5, morale: 10, tractionLoss: 60 } }),
  },
  { id: 'rescue', name: 'The Rescue', plain: 'The turnaround: new money, new confidence', kind: 'milestone', at: 1280, routes: BOTH, picture: 'rescue', text: 'A small ship pushes through the last of the ice. Faces on the deck, hands out. Everyone who is here gets aboard.', onArrive: [{ type: 'morale', amount: 8 }, { type: 'reputation', amount: 5 }, { type: 'weather', to: 'steady' }] },
  {
    id: 'acquisition-offer', name: 'The Tow Offer', plain: 'An acquisition offer from a bigger company', kind: 'fork', at: 1320, routes: BOTH, picture: 'acquisition',
    text: 'A larger expedition offers to take you in tow. The number is real and it is not the highest you hoped for.',
    fork: [
      { id: 'take-offer', label: 'Take the tow', text: 'Sell now. Your equity turns into cash.', exit: 'acquisition' },
      { id: 'push-on', label: 'Push on alone', text: 'Say thank you, say no, and keep sailing.', effects: [{ type: 'morale', amount: 2 }, { type: 'flag', flag: 'refused-offer' }] },
    ],
  },
  { id: 'enterprise-plateau', name: 'The Great Ice Barrier', plain: 'Enterprise customers: big contracts, big committees', kind: 'milestone', at: 1420, routes: BOTH, picture: 'plateau', text: 'A wall of ice with big contracts on top and bigger committees behind. The air is thin and the invoices are long.', onArrive: [{ type: 'flag', flag: 'enterprise-ready' }] },
  {
    id: 'profitability-bridge', name: 'Wintering Harbour', plain: 'Fork: become ramen-profitable, or keep going', kind: 'fork', at: 1520, routes: BOTH, picture: 'bridge',
    text: 'A sheltered harbour where a crew can sit out the winter on its own earnings. It only works if revenue covers costs.',
    fork: [
      { id: 'cross-bridge', label: 'Winter in the harbour', text: 'Stay independent. If your revenue covers your costs you are ramen-profitable; if not you are adrift.', exit: 'ramen' },
      { id: 'push-on', label: 'Keep sailing south', text: 'Stay on the long road to the pole.' },
    ],
  },
  { id: 'ipo-road', name: 'The Last Degrees', plain: 'Preparing to go public', kind: 'milestone', at: 1700, routes: BOTH, picture: 'ipo-road', text: 'Bankers, lawyers and a quiet period. The pole is in sight.' },
  { id: 'exit', name: 'Planting the Flag', plain: 'The end of the voyage: IPO or exit', kind: 'end', at: 2000, routes: BOTH, picture: 'exit', text: 'The far shore. Whatever happens next, you made it here.' },
];

export const LANDMARK_BY_ID: Record<string, Landmark> = Object.fromEntries(LANDMARKS.map((l) => [l.id, l]));
