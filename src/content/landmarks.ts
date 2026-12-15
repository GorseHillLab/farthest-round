/**
 * The trail: landmarks sorted by `at` (traction points, 0..2000), with its forks.
 * Routes: 'main' (default) and 'pivot' (after the Pivot Pass: fewer stops, a jump ahead, riskier).
 * Text is first-pass (TODO(content): the content helper may refine names, order and wording).
 */
import type { Landmark, RiverSpec } from '../engine/types';

function river(r: RiverSpec): RiverSpec {
  return r;
}

export const LANDMARKS: Landmark[] = [
  { id: 'kitchen-table', name: 'The Kitchen Table', kind: 'start', at: 0, picture: 'kitchen-table', text: 'Two laptops, one kettle and a whiteboard of ideas. The trail starts here.' },
  { id: 'incorporation', name: 'Incorporation (Delaware)', kind: 'milestone', at: 40, picture: 'incorporation', text: 'The paperwork is signed. The company is real, and so is the legal bill.', onArrive: [{ type: 'cost', amount: 1500 }, { type: 'reputation', amount: 2 }] },
  { id: 'coworking-space', name: 'The Co-working Space', kind: 'fort-coworking', at: 90, picture: 'coworking', text: 'Hot desks, a fruit bowl and a noticeboard full of people who might help.' },
  { id: 'prototype-ridge', name: 'Prototype Ridge', kind: 'milestone', at: 140, picture: 'prototype-ridge', text: 'The first prototype stands up. It limps, but it stands.', onArrive: [{ type: 'product', amount: 6 }, { type: 'morale', amount: 4 }] },
  { id: 'first-real-user', name: 'First Real User', kind: 'milestone', at: 200, picture: 'first-user', text: 'A stranger used it on purpose and sent an email about it. A kind one, mostly.', onArrive: [{ type: 'reputation', amount: 3 }, { type: 'morale', amount: 5 }] },
  { id: 'demo-day', name: 'Demo Day', kind: 'fort-accelerator', at: 260, picture: 'accelerator', text: 'A stage, a timer and rows of people holding coffee. Mentors are in the hallway.' },
  { id: 'product-hunt-launch', name: 'Product Hunt Launch', kind: 'milestone', at: 320, picture: 'launch', text: 'You launched. The internet looked at it for a whole afternoon.', onArrive: [{ type: 'reputation', amount: 4 }, { type: 'customers', amount: 3 }] },
  {
    id: 'preseed-river', name: 'The Pre-seed River', kind: 'river', at: 380, picture: 'river-preseed',
    text: 'The money you started with is running out. The far bank is a first real round. How do you get across?',
    river: river({ skill: 'financeOps', difficulty: 0.6, vendorCost: 8000, hackDebt: 6, failure: { cashLoss: 15000, weeksLost: 3, morale: 8, tractionLoss: 40 } }),
  },
  { id: 'first-paying-customer', name: 'First Paying Customer', kind: 'milestone', at: 450, picture: 'first-customer', text: 'Someone paid real money. You will frame the first invoice.', onArrive: [{ type: 'flag', flag: 'revenue-on' }, { type: 'customers', amount: 5 }, { type: 'morale', amount: 6 }] },
  { id: 'seed-round', name: 'The Seed Round', kind: 'milestone', at: 520, picture: 'seed-round', text: 'Seed investors are hiring-curious. From here you can hire your first people, if you can pay them.', onArrive: [{ type: 'openHiring' }] },
  { id: 'founder-fight-gulch', name: 'Founder Fight Gulch', kind: 'milestone', at: 590, picture: 'gulch', text: 'Every team comes here. Some leave different people.', forceEvent: 'founder-fight' },
  { id: 'conference-city', name: 'Conference City', kind: 'fort-conference', at: 660, picture: 'conference', text: 'Banners, badges and a lanyard for everyone. Somebody important is walking the floor.' },
  {
    id: 'pivot-pass', name: 'The Pivot Pass', kind: 'fork', at: 730, picture: 'pivot-pass',
    text: 'The trail splits. The old route is long but known. The pass is shorter and steeper, and nobody has tested the market on the far side.',
    fork: [
      { id: 'stay', label: 'Stay on the route', text: 'Keep the product, the customers and the plan.' },
      { id: 'pivot', label: 'Take the Pivot Pass', text: 'Jump ahead 200 points on a new idea. Product quality and customers take a hit; the road gets riskier.', route: 'pivot', effects: [{ type: 'traction', amount: 200 }, { type: 'product', amount: -25 }, { type: 'customers', amount: -25 }, { type: 'morale', amount: -6 }, { type: 'flag', flag: 'pivoted' }] },
    ],
  },
  {
    id: 'compliance-river', name: 'The Compliance River', kind: 'river', at: 800, picture: 'river-compliance',
    text: 'Forms, audits and a very polite stranger from a regulator. It is wide, grey and mostly paperwork.',
    river: river({ skill: 'financeOps', difficulty: 0.62, vendorCost: 30000, hackDebt: 8, failure: { cashLoss: 40000, weeksLost: 4, morale: 8, tractionLoss: 50 } }),
  },
  { id: 'series-a', name: 'Series A', kind: 'milestone', at: 880, picture: 'series-a', text: 'Bigger investors are circling and the questions are about growth, not hope.' },
  { id: 'scaling-desert', name: 'The Scaling Desert', kind: 'milestone', at: 960, picture: 'desert', text: 'More people, more meetings, less shade. Culture does not scale on its own.', onArrive: [{ type: 'morale', amount: -6 }, { type: 'friction', amount: 8 }] },
  {
    id: 'rewrite-river', name: 'The Rewrite River', kind: 'river', at: 1000, routes: ['pivot'], picture: 'river-rewrite',
    text: 'The new idea needs new foundations. The water is cold and the current is strong.',
    river: river({ skill: 'engineering', difficulty: 0.65, vendorCost: 40000, hackDebt: 12, failure: { cashLoss: 40000, weeksLost: 4, morale: 10, tractionLoss: 50 } }),
  },
  {
    id: 'valley-of-death', name: 'The Valley of Death', kind: 'river', at: 1050, picture: 'valley',
    text: 'The money from the last round is thin and the next is not signed. This is the long gap, and it kills good companies.',
    river: river({ skill: 'sales', difficulty: 0.7, vendorCost: 80000, hackDebt: 10, failure: { cashLoss: 100000, weeksLost: 6, morale: 12, tractionLoss: 70 } }),
  },
  { id: 'new-market', name: 'The New Market', kind: 'milestone', at: 1080, routes: ['pivot'], picture: 'new-market', text: 'The new customers are real. The old ones are a story you tell at parties.', onArrive: [{ type: 'product', amount: 10 }, { type: 'customers', amount: 20 }, { type: 'morale', amount: 5 }] },
  { id: 'competitor-canyon', name: 'Competitor Canyon', kind: 'milestone', at: 1140, picture: 'canyon', text: 'A bigger company noticed you. It is not a compliment.', forceEvent: 'competitor-copy' },
  {
    id: 'down-round-gap', name: 'The Down-Round Gap', kind: 'river', at: 1230, picture: 'river-down-round',
    text: 'The market cooled and last year\'s price tag looks brave. Cross it with a plan, not a prayer.',
    river: river({ skill: 'financeOps', difficulty: 0.62, vendorCost: 60000, hackDebt: 8, failure: { cashLoss: 80000, weeksLost: 5, morale: 10, tractionLoss: 60 } }),
  },
  {
    id: 'acquisition-offer', name: 'The Acquisition Offer', kind: 'fork', at: 1320, picture: 'acquisition',
    text: 'A larger company wants to buy you. The number is real and it is not the highest you hoped for.',
    fork: [
      { id: 'take-offer', label: 'Take the offer', text: 'Sell now. Your equity turns into cash.', exit: 'acquisition' },
      { id: 'push-on', label: 'Push on', text: 'Say thank you, say no, and keep walking.', effects: [{ type: 'morale', amount: 2 }, { type: 'flag', flag: 'refused-offer' }] },
    ],
  },
  { id: 'enterprise-plateau', name: 'Enterprise Plateau', kind: 'milestone', at: 1420, picture: 'plateau', text: 'Big contracts, bigger committees. The air is thin and the invoices are long.', onArrive: [{ type: 'flag', flag: 'enterprise-ready' }] },
  {
    id: 'profitability-bridge', name: 'The Profitability Bridge', kind: 'fork', at: 1520, picture: 'bridge',
    text: 'A narrow bridge to an independent company that pays for itself. It only holds if revenue covers costs.',
    fork: [
      { id: 'cross-bridge', label: 'Cross the bridge', text: 'Stay independent. If your revenue covers your costs you are ramen-profitable; if not you become a zombie.', exit: 'ramen' },
      { id: 'push-on', label: 'Keep climbing', text: 'Stay on the long road to the bell.' },
    ],
  },
  { id: 'ipo-road', name: 'The IPO Road', kind: 'milestone', at: 1700, picture: 'ipo-road', text: 'Bankers, lawyers and a quiet period. The bell is in sight.' },
  { id: 'exit', name: 'The Exit', kind: 'end', at: 2000, picture: 'exit', text: 'The end of the trail. Whatever happens next, you made it here.' },
];

export const LANDMARK_BY_ID: Record<string, Landmark> = Object.fromEntries(LANDMARKS.map((l) => [l.id, l]));
