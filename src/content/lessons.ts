/**
 * "What the voyage taught you": lesson cards for the end screen, the history note for "Learn about the voyage", and the
 * title-screen recruitment text. All text is ours. The screens call `runFacts(state)` (engine) and then `lessonsFor(facts)`.
 *
 * A card is tied to ONE measurable fact about the run. Its tiers are checked in order; the first whose `when` holds is the
 * card's verdict for this run (a card with no matching tier is skipped). `{v}` in a headline is the fact's value, formatted by `format`.
 */
import type { FactKey, RunFacts } from '../engine/facts';

export type LessonVerdict = 'good' | 'warn' | 'bad';
export type FactFormat = 'weeks' | 'money' | 'percent' | 'count' | 'ratio' | 'points';

export interface LessonTier {
  when: { op: '>=' | '<='; value: number };
  verdict: LessonVerdict;
  /** One line about this run; `{v}` is the formatted fact. */
  headline: string;
  /** The plain explanation of why it mattered, in startup terms. */
  explain: string;
}

export interface LessonCard {
  id: string;
  /** The fact it is tied to (a key of RunFacts). */
  fact: FactKey;
  format: FactFormat;
  /** The idea in a few words, always shown with the card (for example "Runway"). */
  concept: string;
  /** Checked in order. */
  tiers: LessonTier[];
}

export const LESSONS: LessonCard[] = [
  {
    id: 'runway', fact: 'runwayWeeks', format: 'weeks', concept: 'Runway',
    tiers: [
      { when: { op: '>=', value: 60 }, verdict: 'good', headline: 'You finished with {v} of runway.', explain: 'Runway is time: the weeks you can be wrong and still try again. A long runway at the end means you were never forced to take a bad deal.' },
      { when: { op: '<=', value: 8 }, verdict: 'bad', headline: 'You finished with only {v} of runway.', explain: 'Short runway weakens every negotiation: investors can smell the deadline. Start raising, or cutting, when you still have more than six months.' },
    ],
  },
  {
    id: 'burn-multiple', fact: 'burnMultiple', format: 'ratio', concept: 'Burn multiple',
    tiers: [
      { when: { op: '<=', value: 2 }, verdict: 'good', headline: 'You burned ${v} for each $1 of yearly revenue you built.', explain: 'The burn multiple is how much cash you spend to add a dollar of revenue. Under two is efficient: growth that does not need a bottomless purse.' },
      { when: { op: '>=', value: 8 }, verdict: 'bad', headline: 'You burned ${v} for each $1 of yearly revenue you built.', explain: 'A burn multiple this high means growth is being bought, not earned. Check churn, pricing and whether the hires are producing revenue.' },
    ],
  },
  {
    id: 'dilution', fact: 'dilutionPct', format: 'percent', concept: 'Dilution',
    tiers: [
      { when: { op: '<=', value: 30 }, verdict: 'good', headline: 'Outsiders ended with {v} of the company.', explain: 'Every round sells a slice of the company. Raising only what you need keeps more of the result for the team that did the work.' },
      { when: { op: '>=', value: 55 }, verdict: 'bad', headline: 'Outsiders ended with {v} of the company.', explain: 'When outsiders hold most of the company, the people doing the work own the least of it. Early money is expensive: take it when it buys real progress, not just comfort.' },
    ],
  },
  {
    id: 'founder-equity', fact: 'founderEquity', format: 'percent', concept: 'Your own share',
    tiers: [
      { when: { op: '<=', value: 4 }, verdict: 'warn', headline: 'You ended owning {v} of the company.', explain: 'Rounds, option grants and departures all thin out the founder\'s share. Plan the cap table before the rounds, not after: a founder with almost nothing left has little reason to stay.' },
    ],
  },
  {
    id: 'people-left', fact: 'departures', format: 'count', concept: 'Keeping the team',
    tiers: [
      { when: { op: '<=', value: 0 }, verdict: 'good', headline: 'Nobody left the ship.', explain: 'A team that stays together keeps its memory, its trust and its speed. Replacing a person costs months, not just a fee.' },
      { when: { op: '>=', value: 4 }, verdict: 'bad', headline: '{v} people left during the voyage.', explain: 'Turnover is a tax on everything: hiring fees, lost knowledge and the mood of those who stay. Find out why they went before the next person does.' },
    ],
  },
  {
    id: 'left-bigger-ship', fact: 'leftBigCompany', format: 'count', concept: 'Big-company offers',
    tiers: [
      { when: { op: '>=', value: 2 }, verdict: 'warn', headline: '{v} people took berths on bigger, steadier ships.', explain: 'Big companies pay more and promise safety. You win the argument with growth, ownership and a mission, and by keeping your best people from feeling stuck.' },
    ],
  },
  {
    id: 'left-rival', fact: 'leftPoached', format: 'count', concept: 'Poaching',
    tiers: [
      { when: { op: '>=', value: 2 }, verdict: 'warn', headline: '{v} people signed with a rival expedition.', explain: 'People get poached when their equity is thin and nobody has asked how they are doing. A counter-offer helps, but the real defence is a reason to stay long before the offer.' },
    ],
  },
  {
    id: 'burnout', fact: 'leftBurnout', format: 'count', concept: 'Burnout',
    tiers: [
      { when: { op: '>=', value: 1 }, verdict: 'bad', headline: '{v} collapsed from exhaustion.', explain: 'Burnout is the cost of too many hard weeks without enough rest. A person lost to it takes their knowledge and some of the team\'s trust along.' },
    ],
  },
  {
    id: 'falling-out', fact: 'leftBreakup', format: 'count', concept: 'Cofounder conflict',
    tiers: [
      { when: { op: '>=', value: 1 }, verdict: 'bad', headline: '{v} officers fell out and left.', explain: 'Cofounder conflict is the most common killer of young companies. Agree who decides what, talk about tension while it is small, and revisit the equity split when roles change.' },
    ],
  },
  {
    id: 'perks', fact: 'perkSpend', format: 'money', concept: 'Morale supplies (perks)',
    tiers: [
      { when: { op: '<=', value: 15000 }, verdict: 'warn', headline: 'You spent {v} on perks over the whole voyage.', explain: 'Perks are cheap next to hiring fees and lost months. Health cover, flexible hours and a hot meal are the ones people actually notice.' },
      { when: { op: '>=', value: 250000 }, verdict: 'warn', headline: 'You spent {v} on perks over the whole voyage.', explain: 'Perks help up to a point and then they only burn the stores. A few well-chosen ones beat a long list.' },
    ],
  },
  {
    id: 'crunch', fact: 'crunchWeeks', format: 'weeks', concept: 'Crunch',
    tiers: [
      { when: { op: '<=', value: 6 }, verdict: 'good', headline: 'You spent {v} in crunch.', explain: 'A steady pace is not slow. It is what you can keep up for a hundred weeks, and a team that keeps it up does more in the end than one that sprints and collapses.' },
      { when: { op: '>=', value: 30 }, verdict: 'bad', headline: 'You spent {v} in crunch.', explain: 'One crunch is a sprint; thirty is a habit. Crunch builds tech debt, strains friendships and costs more weeks later than it saves now.' },
    ],
  },
  {
    id: 'product', fact: 'product', format: 'points', concept: 'Product quality',
    tiers: [
      { when: { op: '>=', value: 70 }, verdict: 'good', headline: 'Your product ended at {v} out of 100.', explain: 'A product people like sells itself a little. Quality is the cheapest marketing you can buy, and it compounds.' },
      { when: { op: '<=', value: 30 }, verdict: 'bad', headline: 'Your product ended at {v} out of 100.', explain: 'A weak product makes every other job harder: selling, hiring, raising money. Ship small, listen to users and fix the things they actually complain about.' },
    ],
  },
  {
    id: 'tech-debt', fact: 'techDebt', format: 'points', concept: 'Tech debt',
    tiers: [
      { when: { op: '>=', value: 50 }, verdict: 'warn', headline: 'Tech debt ended at {v} out of 100.', explain: 'Shortcuts are loans with interest. Pay some down each quarter with a repair fund and a rest week, or the interest will eat the progress.' },
    ],
  },
  {
    id: 'morale', fact: 'morale', format: 'points', concept: 'Morale',
    tiers: [
      { when: { op: '>=', value: 75 }, verdict: 'good', headline: 'The crew\'s spirits ended at {v} out of 100.', explain: 'Morale first: a crew in good heart works harder, stays longer and gives you bad news early. It is the cheapest thing you will ever protect.' },
      { when: { op: '<=', value: 40 }, verdict: 'bad', headline: 'The crew\'s spirits ended at {v} out of 100.', explain: 'Low spirits are an early warning. People rarely quit at the moment they are tired; they quit a few weeks after nobody noticed.' },
    ],
  },
  {
    id: 'customers', fact: 'customers', format: 'count', concept: 'Product-market fit',
    tiers: [
      { when: { op: '>=', value: 100 }, verdict: 'good', headline: 'You ended with {v} customers.', explain: 'Customers who stay and bring friends are what product-market fit looks like: you are pulled forward, not pushing.' },
      { when: { op: '<=', value: 10 }, verdict: 'warn', headline: 'You ended with only {v} customers.', explain: 'If customers are few, talk to them until you know why. Building more before you know is the most expensive way to find out.' },
    ],
  },
  {
    id: 'together', fact: 'weeksTogether', format: 'weeks', concept: 'Staying together',
    tiers: [
      { when: { op: '>=', value: 100 }, verdict: 'good', headline: 'The whole team stayed together for {v}.', explain: 'Long-lasting teams build trust that no process can replace. In the real Endurance story, keeping everyone together was the whole point of the voyage.' },
    ],
  },
];

export interface LessonResult {
  id: string;
  concept: string;
  verdict: LessonVerdict;
  /** The run's own line, with the value filled in. */
  headline: string;
  explain: string;
  /** The raw fact value. */
  value: number;
}

/** Format a fact for display ("14 weeks", "$32,000", "38%"). */
export function formatFact(value: number, format: FactFormat): string {
  const n = Math.round(value);
  switch (format) {
    case 'weeks':
      return value >= 999 ? 'unlimited time (you were profitable)' : `${n} ${n === 1 ? 'week' : 'weeks'}`;
    case 'money':
      return `$${n.toLocaleString('en-US')}`;
    case 'percent':
      return `${Math.round(value * 10) / 10}%`;
    case 'ratio':
      return `${Math.round(value * 10) / 10}`;
    case 'points':
    case 'count':
      return String(n);
  }
}

const ORDER: Record<LessonVerdict, number> = { bad: 0, warn: 1, good: 2 };

/**
 * The lessons that apply to a run, worst first, then the good news. `limit` caps how many cards to show (default 6, with at least
 * one good card kept in when there is one, so the screen never reads as pure scolding).
 */
export function lessonsFor(facts: RunFacts, limit = 6): LessonResult[] {
  const all: LessonResult[] = [];
  for (const card of LESSONS) {
    const raw = facts[card.fact];
    if (raw === null || raw === undefined) continue;
    const tier = card.tiers.find((t) => (t.when.op === '>=' ? raw >= t.when.value : raw <= t.when.value));
    if (!tier) continue;
    all.push({
      id: card.id,
      concept: card.concept,
      verdict: tier.verdict,
      headline: tier.headline.replace('{v}', formatFact(raw, card.format)),
      explain: tier.explain,
      value: raw,
    });
  }
  all.sort((a, b) => ORDER[a.verdict] - ORDER[b.verdict]);
  if (all.length <= limit) return all;
  const picked = all.slice(0, limit);
  if (!picked.some((l) => l.verdict === 'good')) {
    const good = all.find((l) => l.verdict === 'good');
    if (good) picked[picked.length - 1] = good;
  }
  return picked;
}

// ---------------------------------------------------------------- history: "Learn about the voyage"

export interface HistoryPage {
  title: string;
  /** Short paragraphs, plain facts. */
  text: string[];
}

export interface LeadershipLesson {
  title: string;
  /** What the history shows, and how the game's mechanics echo it. */
  text: string;
}

/**
 * A short, factual note on the Endurance expedition (1914 to 1917) for the "Learn about the voyage" screen. No invented quotes:
 * everything here is a plain fact of the record, and nobody's words are put in their mouth.
 */
export const HISTORY: { title: string; pages: HistoryPage[]; leadership: LeadershipLesson[]; sources: string } = {
  title: 'The Endurance expedition, 1914 to 1917',
  pages: [
    {
      title: 'The plan',
      text: [
        'In 1914 Ernest Shackleton led the Imperial Trans-Antarctic Expedition. The plan was to cross the Antarctic continent on foot, from the Weddell Sea to the Ross Sea, by way of the South Pole.',
        'The expedition ship was the Endurance, with a crew of 28 men. It sailed from England in August 1914, just as the First World War began, and left South Georgia, the last port, in December.',
      ],
    },
    {
      title: 'Beset in the ice',
      text: [
        'In January 1915 the Endurance became stuck in the pack ice of the Weddell Sea, not far from the coast where the party meant to land. The ship could not move, and the crew spent the Antarctic winter on board, drifting with the ice.',
        'The ice slowly crushed the ship. The men left the Endurance in October 1915 and she sank in November. All 28 men were now camping on the sea ice with three lifeboats and what they could carry from the wreck.',
      ],
    },
    {
      title: 'Elephant Island and the boat journey',
      text: [
        'In April 1916 the men took to the lifeboats and, after several days at sea, landed on Elephant Island, a bare, rocky place far from any shipping lane.',
        'Shackleton and five others then sailed one of the boats, the James Caird, about 800 nautical miles across a stormy ocean to South Georgia, with Frank Worsley, the Endurance\'s captain, navigating. After a hard crossing of the island on foot, they reached a whaling station.',
      ],
    },
    {
      title: 'The rescue',
      text: [
        'It took several attempts to get a ship through the ice to Elephant Island. In August 1916 a Chilean steam tug, the Yelcho, reached the men who had waited there for more than four months.',
        'All 28 men of the Endurance expedition came home. The expedition never crossed the continent, but it is remembered as one of the great stories of survival and leadership.',
      ],
    },
    {
      title: 'Why this game is called Farthest Round',
      text: [
        '"Farthest South" was the polar record chase of the early 1900s: how close could anyone get to the South Pole. The ship Discovery, used on Robert Falcon Scott\'s expedition of 1901 to 1904, carried Shackleton on his first Antarctic voyage. In 1909 Shackleton\'s own party turned back about 97 nautical miles from the Pole, a farthest-south record, because the food would not stretch any further.',
        'A funding "round" is the other half of the pun. Both are about how far you can go on what you carry. The Discovery, too, is a pun: customer discovery and product discovery.',
      ],
    },
    {
      title: 'A note on the record',
      text: [
        'A separate party, the Ross Sea party, laid supply depots from the other side of the continent for the same expedition. It faced its own hardships and lost three men. This game follows the Endurance.',
        'Many books and the expedition members\' own diaries tell the story in detail. The recruitment advertisement often quoted for the expedition is of doubtful origin, so we wrote our own.',
      ],
    },
  ],
  leadership: [
    { title: 'Keep morale first', text: 'On the ice, the men kept up concerts, games and meals. Spirits were treated as a resource that could be spent or saved. In the game, perks and rest do the same job.' },
    { title: 'Keep routines', text: 'Watches, meals and chores continued on the ice. A fixed day gives a stuck crew a shape. When a company is stuck, the schedule is the one thing that is still under your control.' },
    { title: 'Change the plan when the plan breaks', text: 'The crossing of the continent was abandoned the moment the ship was lost. The new aim was simple: get everyone home. A startup\'s first plan is often lost in the ice too.' },
    { title: 'Never lose the team', text: 'The expedition missed its goal and is still remembered as a success because every one of the 28 men came back. That is the idea behind "Everyone comes home".' },
  ],
  sources: 'Summarised from the widely published record of the expedition. Dates and figures are rounded.',
};

// ---------------------------------------------------------------- the title-screen recruitment text

/** Our own recruitment text for the title screen, in the spirit of the famous advertisement of doubtful origin. */
export const WANTED_AD = {
  headline: 'WANTED: FOUNDERS FOR A HAZARDOUS JOURNEY',
  lines: [
    'Wages small and uncertain. Hours long.',
    'Months of fog, doubt and ice before the first customer.',
    'Many ventures lost; some of them good ones.',
    'Bring warm boots, a patient cofounder and a sense of humour.',
    'A safe return is not promised, but nobody is left on the ice.',
    'Honour, a good story and perhaps a little equity if you succeed.',
  ],
  apply: 'Apply at Home Port: the kitchen table.',
} as const;
