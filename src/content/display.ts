/**
 * Every player-visible name for the engine's internal ids, in expedition words, each with a `plain` line that says what it
 * means in startup terms. The screens read these and never hardcode words. Internal ids (`crunch`, `funding-winter`, ...) stay as they are.
 */
import type {
  BurnRate,
  DepartureReason,
  ExitKind,
  FortOption,
  HealthWord,
  HireKind,
  Pace,
  PersonRole,
  PitchKind,
  RiverMethod,
  RoundKind,
  SkillId,
  StopKind,
  StoreCategory,
  SupplyKey,
  Weather,
} from '../engine/types';

export interface DisplayText {
  /** The expedition word. */
  name: string;
  /** What it means in startup terms. */
  plain: string;
  /** A sentence to show when it happens, where it makes sense (`{name}` is the person). */
  line?: string;
}

const d = (name: string, plain: string, line?: string): DisplayText => (line === undefined ? { name, plain } : { name, plain, line });

export const GAME_TITLE = 'Farthest Round';
export const GAME_TAGLINE = 'Launch a startup the way they chased the Farthest South.';

/** Pace: how hard the crew pulls each week. */
export const PACE_DISPLAY: Record<Pace, DisplayText> = {
  sustainable: d('Steady march', 'Sustainable pace: steady progress, the crew stays well'),
  crunch: d('Forced march', 'Crunch: faster progress, morale and quality slip'),
  'death-march': d('Death march', 'Death march: the fastest progress, the crew burns out quickly'),
};

/** Burn rate as rations. The screens add the dollars: see `rationLine`. */
export const BURN_DISPLAY: Record<BurnRate, DisplayText> = {
  lavish: d('Full rations', 'Lavish burn: spend more, the crew is happier and hiring is easier'),
  normal: d('Half rations', 'Normal burn: the usual weekly spend'),
  lean: d('Quarter rations', 'Lean burn: stretch the runway, morale and hiring power suffer'),
};

/** "Half rations: burn $6,400 a week". */
export function rationLine(burn: BurnRate, weeklyBurn: number): string {
  return `${BURN_DISPLAY[burn].name}: burn $${Math.round(weeklyBurn).toLocaleString('en-US')} a week`;
}

/** Market weather as sea and ice conditions. */
export const WEATHER_DISPLAY: Record<Weather, DisplayText> = {
  'bull-run': d('Open water', 'Bull run: investors are keen, deals and hires come easily, prices run high'),
  steady: d('Steady seas', 'Steady market: nothing helps or hurts'),
  rough: d('Heavy pack', 'Rough market: investors are choosy and progress is slower'),
  'funding-winter': d('Polar winter', 'Funding winter: money is scarce, hiring is cheap and progress is slow'),
};

export const HEALTH_DISPLAY: Record<HealthWord, DisplayText> = {
  good: d('Good', 'Morale is high'),
  fair: d('Fair', 'Morale is holding'),
  poor: d('Poor', 'Morale is low: people may leave'),
  'very poor': d('Very poor', 'Morale is close to zero: burnout is near'),
};

/** How people leave. Nobody dies in this game: people go ashore. `line` uses `{name}`. */
export const DEPARTURE_DISPLAY: Record<DepartureReason, DisplayText> = {
  burnout: d('Collapsed from exhaustion', 'Burnout', '{name} collapsed from exhaustion and has gone ashore to recover.'),
  'big-company': d('Took a berth on a bigger ship', 'Left for a big company', '{name} took a berth on a bigger, steadier ship.'),
  poached: d('Signed with a rival expedition', 'Poached by another startup', '{name} signed with a rival expedition.'),
  'founder-breakup': d('A falling-out among the officers', 'Founder breakup', '{name} fell out with the other officers and has left the ship.'),
  'visa-personal': d('Called home', 'Visa or personal reasons', '{name} was called home by family and paperwork, and has left with the crew\'s thanks.'),
};

export const EXIT_DISPLAY: Record<ExitKind, DisplayText> = {
  ipo: d('Planting the Flag', 'IPO: the company goes public'),
  acquisition: d('Taken in tow', 'Acquisition: a bigger company buys yours'),
  'ramen-profitable': d('Wintering Harbour', 'Ramen-profitable: the company pays its own way'),
  'everyone-home': d('Everyone comes home', 'No big exit, but the whole team is still together and in good heart'),
  zombie: d('Adrift', 'Zombie: alive but not going anywhere'),
  shutdown: d('Lost in the ice', 'Shutdown: the money or the team ran out'),
};

export const SKILL_DISPLAY: Record<SkillId, DisplayText> = {
  engineering: d('Shipwright', 'Engineering'),
  product: d('Navigator', 'Product'),
  sales: d('Quartermaster', 'Sales'),
  financeOps: d('Purser', 'Finance and operations'),
  designCraft: d('Sailmaker', 'Design and craft'),
};

export const SUPPLY_DISPLAY: Record<SupplyKey | 'perks' | 'provisions', DisplayText> = {
  provisions: d('Provisions', 'Cash and runway: the weeks you can keep going'),
  equipment: d('Sledges and tents', 'Equipment: laptops and desks'),
  cloud: d('Coal', 'Cloud and tool credits'),
  marketing: d('Cameras and flags', 'Marketing budget'),
  repair: d('Carpenter\'s spares', 'Repair fund for outages and tech debt'),
  perks: d('Morale supplies', 'Employee perks'),
};

export const STORE_CATEGORY_DISPLAY: Record<StoreCategory, DisplayText> = SUPPLY_DISPLAY;

export const STOP_KIND_DISPLAY: Record<StopKind, DisplayText> = {
  start: d('Home port', 'The start: your kitchen table'),
  milestone: d('Landfall', 'A milestone on the way'),
  river: d('Ice crossing', 'A hazard to get past: money, rules or the market'),
  'fort-accelerator': d('Patron dinner', 'Accelerator: cash, mentors and prestige for equity'),
  'fort-coworking': d('Whaling station', 'Coworking space: cheap desks, talent and chats'),
  'fort-conference': d('Lecture circuit', 'Conference or trade show: leads and introductions'),
  fork: d('Parting of the ways', 'A big choice about the route'),
  end: d('The far shore', 'The end of the voyage'),
};

export const RIVER_METHOD_DISPLAY: Record<RiverMethod, DisplayText> = {
  diy: d('Jump the floes', 'Do it yourself: free, risky'),
  hack: d('Rig sledges and cut a channel', 'Ship a hack: cheap, medium risk, adds tech debt'),
  vendor: d('Hire an ice pilot', 'Hire a vendor or consultant: costs cash, safest'),
  wait: d('Wait for the ice to open', 'Wait: costs a week of runway, the market may change'),
};

export const PITCH_DISPLAY: Record<PitchKind, DisplayText> = {
  investor: d('Meet the patrons', 'Pitch investors for money'),
  enterprise: d('Sell the rights', 'Pitch enterprise clients for contracts'),
};

export const ROUND_DISPLAY: Record<RoundKind, DisplayText> = {
  preseed: d('The first purse', 'Pre-seed round'),
  seed: d('The crew signs on', 'Seed round: money to hire'),
  'series-a': d('A new ship and a bigger charter', 'Series A round'),
  bridge: d('Send the boat for help', 'Bridge round: a small raise to reach the next milestone'),
  'down-round': d('Lower the flag price', 'Down round: raising at a lower valuation than last time'),
};

export const FORT_OPTION_DISPLAY: Record<FortOption, DisplayText> = {
  'accelerator-deal': d('Sign the patrons\' charter', 'Standard accelerator deal: cash for equity'),
  mentors: d('Dine with old captains', 'Meet mentors: a network boost'),
  practice: d('Rehearse the speech', 'A pitch practice round'),
  'cheap-desk': d('Rent a hut bunk', 'A cheaper desk from now on'),
  'talent-board': d('Read the notice board', 'A cheaper, likelier hire'),
  chat: d('Share a pipe by the stove', 'A random chat: advice or a lead'),
  booth: d('Hire a stall at the exhibition', 'Buy a booth: leads'),
  introductions: d('Seek introductions at the lectures', 'Investor and client introductions'),
  'crowd-hire': d('Sign a hand from the crowd', 'Hire from the crowd'),
};

export const ROLE_DISPLAY: Record<PersonRole, DisplayText> = {
  founder: d('Expedition leader', 'You, the founder'),
  cofounder: d('Officer', 'Cofounder'),
  hire: d('Crew', 'An employee'),
};

export const HIRE_KIND_DISPLAY: Record<HireKind, DisplayText> = {
  engineer: d('Shipwright', 'Engineer'),
  designer: d('Sailmaker', 'Designer'),
  salesperson: d('Quartermaster\'s mate', 'Salesperson'),
  generalist: d('Able hand', 'Generalist'),
};

/** A short parting line shown after someone leaves, by reason: kind to the person, honest about the cause. */
export const DEPARTURE_PARTING: Record<DepartureReason, string[]> = {
  burnout: ['Pushed too long on too little rest.', 'The company needed a rest it did not give.', 'Tired people leave before they say so.'],
  'big-company': ['The offer was warmer than the weather here.', 'Good luck to them, and a handshake.', 'Steady pay is a strong argument.'],
  poached: ['A better offer arrived at the right moment.', 'They took what they learned here with them.', 'Perks and equity are cheaper than a replacement.'],
  'founder-breakup': ['Small quarrels grow in a small cabin.', 'Nobody spoke up until it was too late.', 'Talk early; the ice does not wait.'],
  'visa-personal': ['Life asked for something the voyage could not give.', 'Paperwork and family come first.', 'They go with the crew\'s thanks.'],
};

/** Words the status screen and menus use again and again. */
export const WORDS = {
  trail: d('The voyage', 'The trail from idea to exit'),
  team: d('The ship\'s company', 'Your team'),
  cofounders: d('Officers', 'Cofounders'),
  hires: d('Crew', 'Employees'),
  cash: d('Stores', 'Cash in the bank'),
  runway: d('Provisions', 'Weeks of cash left at the current burn'),
  burn: d('Rations', 'What you spend each week'),
  pace: d('Marching pace', 'How hard the team works'),
  weather: d('Ice and sea', 'The funding market'),
  product: d('The ship\'s condition', 'Product quality'),
  techDebt: d('Rot in the timbers', 'Tech debt'),
  customers: d('Cargo contracts', 'Customers'),
  traction: d('Distance south', 'Traction'),
  reputation: d('Standing in port', 'Reputation'),
  morale: d('Spirits', 'Team morale'),
  friction: d('Quarrels', 'Tension between people'),
  equity: d('Share of the venture', 'Equity'),
  valuation: d('Price of the charter', 'Valuation'),
  graveyard: d('The ship\'s log of lost expeditions', 'Past runs, with epitaphs'),
  lessons: d('What the voyage taught you', 'The end-of-run lessons'),
  history: d('Learn about the voyage', 'The real story of the Endurance expedition'),
} as const;
