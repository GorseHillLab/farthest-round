/**
 * Random events. HOW TO ADD ONE (no logic changes needed): append a `GameEvent` literal to EVENTS.
 *  - id: unique kebab-case. weight: 1 is ordinary, 0.3 is rare. cooldownWeeks: omit for "once per run".
 *  - conditions: a list, ALL must hold. `{ stat, op, value }`, `{ weather: [...] }`, `{ flag, set }`, `{ route }`.
 *    Stats: see StatKey in engine/types.ts (cash, runwayWeeks, teamSize, avgMorale, product, techDebt, customers, ...).
 *  - weightMods: `{ when: [conditions], mult }` makes it likelier (or rarer) when `when` holds.
 *  - choices: two or three. Each has a `label`, a result `text`, optional certain `effects`, and an optional
 *    `gamble` ({ chance, skill?, skillStep?, win, lose }) whose branches carry their own text and effects.
 *    `requires` greys a choice out unless its conditions hold (for example, enough cash).
 *  - effects: see Effect in engine/types.ts (cash, cost, morale, friction, traction, product, techDebt, customers,
 *    reputation, marketing, weather, flag, weeks, departure, dilute, modifier, openHiring, exit).
 *  - lesson: one plain line shown after the choice: why it matters.
 * Names of people and companies must be invented; satire aims at situations, never at a group of people.
 * More events live in events-setbacks.ts, events-windfalls.ts and events-dilemmas.ts (same format) and are joined at the bottom.
 * An event only a landmark may force (via `forceEvent`) gets the condition `{ flag: 'forced-only', set: true }`, which never holds at random.
 */
import type { GameEvent } from '../engine/types';
import { DILEMMA_EVENTS } from './events-dilemmas';
import { SETBACK_EVENTS } from './events-setbacks';
import { WINDFALL_EVENTS } from './events-windfalls';

const CORE_EVENTS: GameEvent[] = [
  {
    id: 'server-outage',
    title: 'The boilers fall over',
    text: 'At 3 a.m. every gauge in the engine room turns red (the servers are down). Customers are noticing before you are.',
    lesson: 'A repair fund and some cloud headroom are cheaper than a bad night, and a bad reputation.',
    weight: 1,
    cooldownWeeks: 14,
    conditions: [{ stat: 'week', op: '>=', value: 8 }],
    weightMods: [{ when: [{ stat: 'cloud', op: '<=', value: 0 }], mult: 2 }, { when: [{ stat: 'techDebt', op: '>=', value: 30 }], mult: 1.6 }],
    choices: [
      { label: 'Fix it properly', text: 'You spend the night on a real fix. It costs, but it holds.', effects: [{ type: 'cost', amount: 6000 }, { type: 'techDebt', amount: -6 }, { type: 'morale', amount: -3 }] },
      { label: 'Patch it and apologise', text: 'A quick patch and a kind note to customers.', gamble: { chance: 0.55, skill: 'engineering', skillStep: 0.06, win: { text: 'The patch holds and customers thank you for the honesty.', effects: [{ type: 'cost', amount: 1500 }, { type: 'reputation', amount: 2 }] }, lose: { text: 'It falls over again on Friday. Trust takes a hit.', effects: [{ type: 'cost', amount: 3000 }, { type: 'reputation', amount: -5 }, { type: 'customers', amount: -6 }, { type: 'techDebt', amount: 5 }] } } },
    ],
  },
  {
    id: 'competitor-copy',
    title: 'A rival expedition copies your chart',
    text: 'A bigger expedition has launched something suspiciously similar, with a larger flag and a free trial.',
    lesson: 'Copying is a compliment you cannot bank. A loyal customer base and a faster pace are your moat.',
    weight: 0.7,
    cooldownWeeks: 40,
    conditions: [{ stat: 'traction', op: '>=', value: 300 }],
    choices: [
      { label: 'Out-ship them', text: 'You push the roadmap forward and answer with features, not press releases.', effects: [{ type: 'morale', amount: -4 }, { type: 'product', amount: 4 }, { type: 'techDebt', amount: 4 }] },
      { label: 'Talk to your customers', text: 'You call twenty customers. Most are staying.', gamble: { chance: 0.55, skill: 'sales', skillStep: 0.06, win: { text: 'Most stay and two send introductions.', effects: [{ type: 'reputation', amount: 4 }, { type: 'customers', amount: 6 }] }, lose: { text: 'A few drift away anyway.', effects: [{ type: 'customers', amount: -8 }, { type: 'reputation', amount: -2 }] } } },
      { label: 'Ignore them', text: 'You keep your head down. It is calm until it is not.', effects: [{ type: 'customers', amount: -5 }] },
    ],
  },
  {
    id: 'viral-post',
    title: 'The word travels',
    text: 'A stranger wrote kindly about you and it travelled. Your signup page is melting.',
    lesson: 'Attention is not traction. Convert the spike into customers before it fades.',
    weight: 0.8,
    cooldownWeeks: 30,
    conditions: [{ stat: 'product', op: '>=', value: 25 }],
    choices: [
      { label: 'Ride it', text: 'You stay up and onboard everyone you can.', effects: [{ type: 'traction', amount: 30 }, { type: 'customers', amount: 12 }, { type: 'morale', amount: -3 }, { type: 'techDebt', amount: 4 }] },
      { label: 'Cap the signups', text: 'You let in a few at a time and keep the quality.', effects: [{ type: 'traction', amount: 14 }, { type: 'customers', amount: 6 }, { type: 'reputation', amount: 4 }] },
    ],
  },
  {
    id: 'investor-ghosts',
    title: 'A patron goes quiet',
    text: 'The partner who loved your deck has stopped replying. The follow-up email sits unread.',
    lesson: 'Keep several conversations going. A maybe is not a term sheet.',
    weight: 0.9,
    cooldownWeeks: 20,
    conditions: [{ stat: 'week', op: '>=', value: 15 }, { stat: 'rounds', op: '>=', value: 0 }],
    weightMods: [{ when: [{ weather: ['rough', 'funding-winter'] }], mult: 1.6 }],
    choices: [
      { label: 'Follow up politely', text: 'Three nudges and a short update.', gamble: { chance: 0.4, skill: 'sales', skillStep: 0.05, win: { text: 'A reply at last: not now, but an introduction.', effects: [{ type: 'modifier', key: 'fundraise', amount: 0.08, weeks: 12 }] }, lose: { text: 'Still nothing. You lost a week of focus.', effects: [{ type: 'morale', amount: -3 }] } } },
      { label: 'Move on and keep building', text: 'You stop waiting and ship.', effects: [{ type: 'traction', amount: 8 }, { type: 'morale', amount: 1 }] },
    ],
  },
  {
    id: 'press-feature',
    title: 'A newspaper wants a story',
    text: 'A reporter wants a story about your company. Kind, curious and has a deadline.',
    lesson: 'Press helps when you can say one clear sentence about what you do.',
    weight: 0.8,
    cooldownWeeks: 35,
    conditions: [{ stat: 'reputation', op: '>=', value: 4 }],
    choices: [
      { label: 'Give a long interview', text: 'You are warm, honest and a little too long.', gamble: { chance: 0.6, skill: 'sales', skillStep: 0.05, win: { text: 'The piece is glowing and the phones ring.', effects: [{ type: 'reputation', amount: 7 }, { type: 'customers', amount: 10 }, { type: 'modifier', key: 'fundraise', amount: 0.06, weeks: 16 }] }, lose: { text: 'One quote is taken out of context and passed around.', effects: [{ type: 'reputation', amount: -3 }, { type: 'morale', amount: -3 }] } } },
      { label: 'Send a short statement', text: 'Two clear sentences and a link.', effects: [{ type: 'reputation', amount: 3 }, { type: 'customers', amount: 4 }] },
    ],
  },
  {
    id: 'founder-fight',
    title: 'The officers fight',
    text: 'It starts with a pull request and ends with raised voices about who works hardest. The office goes quiet.',
    lesson: 'Cofounder tension is the top killer of young teams. Name it early and agree on who decides what.',
    weight: 1,
    cooldownWeeks: 30,
    conditions: [{ stat: 'maxFriction', op: '>=', value: 40 }, { stat: 'teamSize', op: '>=', value: 2 }],
    weightMods: [{ when: [{ stat: 'maxFriction', op: '>=', value: 65 }], mult: 2 }],
    choices: [
      { label: 'Hold a frank team meeting', text: 'Everyone says the thing they were not saying.', gamble: { chance: 0.6, skill: 'financeOps', skillStep: 0.04, win: { text: 'It is hard, and then it is lighter. Trust returns.', effects: [{ type: 'friction', amount: -25 }, { type: 'morale', amount: 5 }] }, lose: { text: 'It goes badly. Someone storms out.', effects: [{ type: 'friction', amount: 10 }, { type: 'morale', amount: -6 }] } } },
      { label: 'Book a team offsite', text: 'Two days, a cabin and a very long walk.', effects: [{ type: 'cost', amount: 5000 }, { type: 'friction', amount: -18 }, { type: 'morale', amount: 5 }] },
      { label: 'Let it blow over', text: 'It does not blow over.', gamble: { chance: 0.3, win: { text: 'It calms down by itself, this time.', effects: [{ type: 'friction', amount: -5 }] }, lose: { text: 'A cofounder decides they have had enough.', effects: [{ type: 'departure', reason: 'founder-breakup' }, { type: 'friction', amount: -10 }] } } },
    ],
  },
  {
    id: 'hacker-bug',
    title: 'A stranger finds a leak',
    text: 'A security researcher emails you a polite report: your login page has a hole.',
    lesson: 'Treat people who find bugs as friends. A public fix is better than a quiet breach.',
    weight: 0.8,
    cooldownWeeks: 40,
    conditions: [{ stat: 'customers', op: '>=', value: 10 }],
    weightMods: [{ when: [{ stat: 'techDebt', op: '>=', value: 30 }], mult: 1.8 }],
    choices: [
      { label: 'Fix it today and say thanks', text: 'You fix it, publish a note and send a small bounty.', effects: [{ type: 'cost', amount: 3000 }, { type: 'reputation', amount: 4 }, { type: 'techDebt', amount: -4 }] },
      { label: 'Fix it quietly', text: 'You fix it and hope nobody looks.', gamble: { chance: 0.6, skill: 'engineering', skillStep: 0.04, win: { text: 'Nobody notices. You still should have said thanks.', effects: [{ type: 'cost', amount: 1000 }] }, lose: { text: 'The researcher posts about it. It reads badly.', effects: [{ type: 'reputation', amount: -6 }, { type: 'customers', amount: -5 }] } } },
    ],
  },
  {
    id: 'big-customer-custom',
    title: 'A big shipper wants a custom fitting',
    text: 'A large customer will sign a big contract if you build one very specific thing for them.',
    lesson: 'A custom build for one customer can bend the whole roadmap. Say yes only if many would want it.',
    weight: 0.9,
    cooldownWeeks: 30,
    conditions: [{ stat: 'customers', op: '>=', value: 15 }],
    choices: [
      { label: 'Build it', text: 'You rearrange the roadmap and take the cash.', effects: [{ type: 'cash', amount: 25000 }, { type: 'customers', amount: 8 }, { type: 'techDebt', amount: 7 }, { type: 'morale', amount: -3 }] },
      { label: 'Offer a standard plan instead', text: 'You politely hold the line.', gamble: { chance: 0.5, skill: 'sales', skillStep: 0.06, win: { text: 'They sign the standard plan and tell their peers.', effects: [{ type: 'cash', amount: 10000 }, { type: 'customers', amount: 6 }, { type: 'reputation', amount: 2 }] }, lose: { text: 'They walk, politely.', effects: [{ type: 'reputation', amount: -1 }] } } },
    ],
  },
  {
    id: 'acquihire-offer',
    title: 'A bigger ship offers your crew berths',
    text: 'A larger expedition wants your crew, not your cargo. The offer is kind, quick and smaller than you imagined.',
    lesson: 'An acqui-hire can be a soft landing. Compare it with your real runway, and with your pride.',
    weight: 0.1,
    cooldownWeeks: 60,
    conditions: [{ stat: 'week', op: '>=', value: 40 }, { stat: 'runwayWeeks', op: '<=', value: 20 }],
    choices: [
      { label: 'Accept', text: 'You sign. The team lands softly and the product is retired.', effects: [{ type: 'exit', exit: 'acquisition', valueMultiple: 3 }] },
      { label: 'Decline politely', text: 'You say not yet. The team notices you said it.', effects: [{ type: 'morale', amount: 3 }, { type: 'reputation', amount: 1 }] },
    ],
  },
  {
    id: 'advisor-equity',
    title: 'A well-meaning old hand wants shares',
    text: 'A friendly person with a very good title offers to open doors in exchange for equity.',
    lesson: 'Advisor equity is only worth it when the advisor does something. Tie it to results and vesting.',
    weight: 0.8,
    cooldownWeeks: 40,
    conditions: [{ stat: 'week', op: '>=', value: 20 }],
    choices: [
      { label: 'Say yes, with vesting', text: 'You give 0.5 percent over two years, tied to introductions.', gamble: { chance: 0.6, win: { text: 'Three real introductions arrive.', effects: [{ type: 'dilute', percent: 0.5 }, { type: 'modifier', key: 'fundraise', amount: 0.1, weeks: 20 }, { type: 'reputation', amount: 3 }] }, lose: { text: 'The introductions never come. The equity is still gone.', effects: [{ type: 'dilute', percent: 0.5 }] } } },
      { label: 'Offer a coffee instead', text: 'You thank them with a long, useful coffee.', effects: [{ type: 'reputation', amount: 1 }] },
    ],
  },
  {
    id: 'bigtech-layoff',
    title: 'A big shipping line lets its crews go',
    text: 'A large company let thousands of people go. Good engineers are suddenly looking.',
    lesson: 'Hiring markets swing. Cheap talent is welcome, but your runway still has to carry them.',
    weight: 0.6,
    cooldownWeeks: 50,
    conditions: [{ stat: 'week', op: '>=', value: 20 }],
    choices: [
      { label: 'Hire a few', text: 'Talent is cheaper this month. You make a short list.', effects: [{ type: 'modifier', key: 'hireCost', amount: -0.3, weeks: 10 }, { type: 'modifier', key: 'poach', amount: -0.25, weeks: 12 }] },
      { label: 'Keep your team small', text: 'You stay lean and keep your cash.', effects: [{ type: 'morale', amount: 2 }] },
    ],
  },
  {
    id: 'funding-winter',
    title: 'The polar winter begins',
    text: 'Investors have stopped taking meetings. The newsletters use the word "correction" a lot.',
    lesson: 'In a funding winter, cash is oxygen. Extend runway first and grow second.',
    weight: 0.5,
    cooldownWeeks: 60,
    conditions: [{ stat: 'week', op: '>=', value: 25 }, { weather: ['steady', 'rough', 'bull-run'] }],
    choices: [
      { label: 'Cut costs now', text: 'You trim spending and tell the team why.', effects: [{ type: 'weather', to: 'funding-winter' }, { type: 'modifier', key: 'burn', amount: -0.12, weeks: 20 }, { type: 'morale', amount: -4 }] },
      { label: 'Keep spending and hope', text: 'You tell everyone the market will turn.', effects: [{ type: 'weather', to: 'funding-winter' }, { type: 'morale', amount: 1 }] },
    ],
  },
];

export const EVENTS: GameEvent[] = [...CORE_EVENTS, ...SETBACK_EVENTS, ...WINDFALL_EVENTS, ...DILEMMA_EVENTS];
