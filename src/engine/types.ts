/**
 * Every type the Farthest Round engine and content use. The screens build against this file.
 *
 * Rules: GameState is plain JSON (no Dates, Maps, Sets, functions, undefined-holes), so saving
 * is `JSON.stringify(state)` and resuming is `JSON.parse`. Money is whole US dollars, equity is a
 * percentage 0..100, morale/friction/quality are 0..100, skills are 0..5.
 */

// ---------------------------------------------------------------- vocabulary

export const SKILL_IDS = ['engineering', 'product', 'sales', 'financeOps', 'designCraft'] as const;
/** The five skills in the grid (Finance and Operations is `financeOps`, Design and Craft is `designCraft`). */
export type SkillId = (typeof SKILL_IDS)[number];
/** A skill grid: each skill 0 to 5. */
export type Skills = Record<SkillId, number>;

export type BackgroundId =
  | 'vc-kid'
  | 'serial-founder'
  | 'big-tech-engineer'
  | 'consultant'
  | 'mba'
  | 'domain-expert'
  | 'researcher'
  | 'sales-leader'
  | 'product-designer'
  | 'bootcamp-grad'
  | 'employee-five'
  | 'veteran'
  | 'immigrant-founder'
  | 'student'
  | 'dropout';

/** Work pace: faster traction, worse morale, more bugs and tech debt. */
export type Pace = 'sustainable' | 'crunch' | 'death-march';
/** Burn rate: lean stretches runway and lowers morale and hiring power; lavish does the reverse. */
export type BurnRate = 'lean' | 'normal' | 'lavish';
/** Market weather. */
export type Weather = 'bull-run' | 'steady' | 'rough' | 'funding-winter';

export type PerkId =
  | 'health'
  | 'flexible'
  | 'lunch'
  | 'learning'
  | 'retirement'
  | 'offsites'
  | 'office'
  | 'refreshers';

/** The four supply pools bought at the store (unspent cash is the runway buffer). */
export type SupplyKey = 'equipment' | 'cloud' | 'marketing' | 'repair';
/** Store categories: the four supplies plus perks. (Runway = the cash you do not spend.) */
export type StoreCategory = SupplyKey | 'perks';

export type HireKind = 'engineer' | 'designer' | 'salesperson' | 'generalist';
export type PersonRole = 'founder' | 'cofounder' | 'hire';
export type Trait = 'star' | 'restless' | 'loyal' | 'visa' | 'big-company-alumnus';

export type DepartureReason =
  | 'burnout'
  | 'big-company'
  | 'poached'
  | 'founder-breakup'
  | 'visa-personal';

export type ExitKind = 'ipo' | 'acquisition' | 'ramen-profitable' | 'everyone-home' | 'zombie' | 'shutdown';
export type RoundKind = 'preseed' | 'seed' | 'series-a' | 'bridge' | 'down-round';
export type PitchKind = 'investor' | 'enterprise';
export type RiverMethod = 'diy' | 'hack' | 'vendor' | 'wait';
export type RouteId = 'main' | 'pivot';

export type FortOption =
  | 'accelerator-deal' // standard deal: cash for equity (accelerator)
  | 'mentors' // network boost (accelerator)
  | 'practice' // pitch practice round (accelerator)
  | 'cheap-desk' // cheaper rent from now on (coworking)
  | 'talent-board' // a cheaper, likelier hire (coworking)
  | 'chat' // random chat: advice or a lead (coworking)
  | 'booth' // buy a booth: leads (conference)
  | 'introductions' // investor and client introductions (conference)
  | 'crowd-hire'; // hire from the crowd (conference)

// ---------------------------------------------------------------- content types

/** Multipliers a founder background applies to the run (1 = no change, 0 = none for additive ones). */
export interface BackgroundMods {
  /** Product-quality growth multiplier ("ships fast"). */
  shipSpeed: number;
  /** Customer growth multiplier. */
  customerGrowth: number;
  /** Revenue-per-customer multiplier. */
  pricing: number;
  /** Weekly cost multiplier ("scrappy"). */
  burn: number;
  /** Multiplier on every person's chance to be poached or lured away. */
  poach: number;
  /** Multiplier on valuations and check sizes. */
  fundraise: number;
  /** Added to every pitch's quality score (0.05 = a little better). */
  pitchBonus: number;
  /** Added to enterprise pitches only. */
  enterpriseBonus: number;
  /** Multiplier on negative morale changes (0.6 = holds under pressure). */
  moraleResilience: number;
  /** Added to the success chance of every event gamble. */
  gambleBonus: number;
  /** Multiplier on traction when the team's best engineering skill is under 3 (needs a technical cofounder). */
  needsTech: number;
  /** Multiplier on the weekly chance of a visa or personal departure. */
  visaRisk: number;
}

/** A founder or cofounder background. */
export interface Background {
  id: BackgroundId;
  name: string;
  /** One kind sentence. */
  description: string;
  /** Starting cash in dollars (a cofounder with this background adds a quarter of it as savings). */
  startingCash: number;
  /** Score multiplier: poorer start, bigger multiplier. */
  multiplier: number;
  skills: Skills;
  /** Network rating 0..5: investor access, introductions. */
  network: number;
  /** The quirk, in words. */
  quirk: string;
  mods: BackgroundMods;
  /** If true the player picks `focus` (engineering or product) and gets that skill at 4. */
  pickFocus?: boolean;
  traits: Trait[];
}

export type StopKind =
  | 'start'
  | 'milestone'
  | 'river'
  | 'fort-accelerator'
  | 'fort-coworking'
  | 'fort-conference'
  | 'fork'
  | 'end';

export interface RiverSpec {
  /** Skill that helps a do-it-yourself crossing. */
  skill: SkillId;
  /** 0..1: chance a plain DIY crossing fails at steady weather and zero skill. */
  difficulty: number;
  /** Dollars a vendor costs. */
  vendorCost: number;
  /** Tech debt a hack adds. */
  hackDebt: number;
  /** What a failure costs. */
  failure: { cashLoss: number; weeksLost: number; morale: number; tractionLoss: number };
}

export interface ForkOption {
  id: string;
  label: string;
  text: string;
  /** Route the player takes after choosing (omit to stay on the current one). */
  route?: RouteId;
  /** Effects applied when chosen. */
  effects?: Effect[];
  /** `acquisition`: take the offer. `ramen`: try to end ramen-profitable. */
  exit?: 'acquisition' | 'ramen';
  /** Conditions to choose it (shown disabled otherwise). */
  requires?: Condition[];
}

/** A stop on the trail. The list in `content/landmarks.ts` is sorted by `at`. */
export interface Landmark {
  id: string;
  name: string;
  kind: StopKind;
  /** Traction points at which the stop sits (0..2000). */
  at: number;
  /** Routes the landmark is on (default: ['main']). */
  routes?: RouteId[];
  /** Short text shown on arrival. */
  text: string;
  /** Key the screens use to pick the picture. */
  picture: string;
  /** What the stop means in startup terms, in plain words (shown under the expedition name). */
  plain?: string;
  /** Effects applied on arrival (unlocks such as hiring, strain, flags). */
  onArrive?: Effect[];
  /** Event id forced on arrival. */
  forceEvent?: string;
  river?: RiverSpec;
  fork?: ForkOption[];
}

export interface PerkDef {
  id: PerkId;
  /** The expedition name (a morale supply). */
  name: string;
  /** The startup perk it stands for, in plain words. */
  plain?: string;
  /** One line. */
  text: string;
  /** Dollars per person per month. */
  monthlyCostPerPerson: number;
  /** Morale points it adds to the "perk score". */
  morale: number;
}

export interface StoreItem {
  id: string;
  category: SupplyKey;
  /** The expedition name. */
  name: string;
  /** The startup item it stands for, in plain words. */
  plain?: string;
  text: string;
  /** Base price in dollars per unit (a stop's price index multiplies it). */
  price: number;
  /** How much of the supply one unit adds (dollars for cloud/marketing/repair, condition points for equipment). */
  amount: number;
  /** Most units you can hold at once (counted as supply total / amount). */
  maxUnits: number;
}

export interface HireTemplate {
  kind: HireKind;
  title: string;
  skills: Skills;
  /** Dollars per week. */
  salary: number;
  /** Equity grant in percent, diluting everyone. */
  grant: number;
}

export interface EpitaphSet {
  exit: ExitKind;
  /** Templates; `{company}` and `{founder}` are replaced by the screens. */
  lines: string[];
}

// ---------------------------------------------------------------- events (authoring format)

export type StatKey =
  | 'week'
  | 'traction'
  | 'cash'
  | 'runwayWeeks'
  | 'netBurn'
  | 'teamSize'
  | 'avgMorale'
  | 'maxFriction'
  | 'product'
  | 'techDebt'
  | 'customers'
  | 'perkCount'
  | 'reputation'
  | 'hiringOpen' // 1 or 0
  | 'valuation'
  | 'rounds'
  | 'cloud'
  | 'repair'
  | 'marketing'
  | 'engineers' // best engineering skill on the team
  | 'sales'; // best sales skill on the team

/**
 * A condition. Authors combine them in a list: ALL must hold.
 * - `{ stat, op, value }` compares a number.
 * - `{ weather: [...] }` holds if the weather is one of them.
 * - `{ flag, set }` holds if the flag is (or is not) set.
 * - `{ route }` holds on that route.
 */
export type Condition =
  | { stat: StatKey; op: '>=' | '<=' | '>' | '<'; value: number }
  | { weather: Weather[] }
  | { flag: string; set: boolean }
  | { route: RouteId };

export type WhoSpec = 'all' | 'random' | 'founder';

/** An effect. Events, landmarks and forks apply these; the engine interprets them. */
export type Effect =
  | { type: 'cash'; amount: number }
  /** Pays from the repair fund first, then cash (outages, fixes). */
  | { type: 'cost'; amount: number }
  | { type: 'morale'; amount: number; who?: WhoSpec }
  | { type: 'friction'; amount: number }
  | { type: 'traction'; amount: number }
  | { type: 'product'; amount: number }
  | { type: 'techDebt'; amount: number }
  | { type: 'customers'; amount: number }
  | { type: 'reputation'; amount: number }
  | { type: 'marketing'; amount: number }
  | { type: 'weather'; to: Weather }
  | { type: 'flag'; flag: string; set?: boolean }
  /** Lose (positive) a number of weeks: the clock runs, costs are paid, no traction. */
  | { type: 'weeks'; amount: number }
  /** Someone leaves now (random active non-lead person unless `who` given). */
  | { type: 'departure'; reason: DepartureReason }
  /** Give equity to an outsider (advisor): dilutes everyone by this percent. */
  | { type: 'dilute'; percent: number }
  /** A temporary multiplier change: `key` x (1 + amount) for `weeks`. */
  | { type: 'modifier'; key: ModifierKey; amount: number; weeks: number }
  | { type: 'openHiring' }
  /** Ends the run with an acquisition at `valueMultiple` x annual revenue (min the last valuation x 0.5). */
  | { type: 'exit'; exit: 'acquisition'; valueMultiple: number };

export type ModifierKey = 'traction' | 'burn' | 'poach' | 'morale' | 'hireCost' | 'fundraise';

/** The result of a choice: text and effects. */
export interface Resolution {
  text: string;
  effects: Effect[];
}

export interface EventChoice {
  label: string;
  /** Shown disabled unless all hold. */
  requires?: Condition[];
  /** Shown after the choice. */
  text: string;
  /** Always applied. */
  effects?: Effect[];
  /**
   * An optional gamble: with probability `chance` (+ `skillStep` per point of the team's best
   * `skill`, + the background's gamble bonus, clamped 0.05..0.95) `win` applies; otherwise `lose`.
   */
  gamble?: {
    chance: number;
    skill?: SkillId;
    skillStep?: number;
    win: Resolution;
    lose: Resolution;
  };
}

/** One random event. Add events to `content/events.ts` as `GameEvent` literals; no logic needed. */
export interface GameEvent {
  id: string;
  title: string;
  /** The situation, in the game's voice. */
  text: string;
  /** One-line "why it matters", shown after the choice. */
  lesson: string;
  /** Base weight (1 = ordinary, 0.3 = rare). */
  weight: number;
  /** All must hold for the event to be eligible. */
  conditions?: Condition[];
  /** Multiply the weight by `mult` when `when` holds (all of `when`). */
  weightMods?: { when: Condition[]; mult: number }[];
  /** Weeks before it may fire again (default: never twice). */
  cooldownWeeks?: number;
  /** Two or three choices. */
  choices: EventChoice[];
}

// ---------------------------------------------------------------- game state

export interface Person {
  id: number;
  name: string;
  role: PersonRole;
  background?: BackgroundId;
  hireKind?: HireKind;
  title: string;
  skills: Skills;
  /** 0..100. 0 = burned out. */
  morale: number;
  /** Percent of the company this person owns (0..100). */
  equity: number;
  /** 0..100 tension with the rest of the team. */
  friction: number;
  traits: Trait[];
  /** Dollars per week. */
  salary: number;
  /** After a successful counter-offer the person will not warn again until this week. */
  settledUntil?: number;
  /** Week they joined. */
  joined: number;
  active: boolean;
}

export interface Supplies {
  /** Condition 0..100 of laptops and hardware. Under 30 it slows work. */
  equipment: number;
  /** Dollars of credits (covers server costs while it lasts). */
  cloud: number;
  /** Dollars of marketing budget for pitches and the booth. */
  marketing: number;
  /** Dollars in the repair fund. */
  repair: number;
}

export interface RoundRecord {
  kind: RoundKind;
  week: number;
  amount: number;
  preMoney: number;
  postMoney: number;
  /** Percent of the company sold. */
  dilution: number;
}

export interface Modifier {
  key: ModifierKey;
  amount: number;
  /** Last week (inclusive) it applies. */
  until: number;
}

export interface DepartureRecord {
  week: number;
  name: string;
  reason: DepartureReason;
  role: PersonRole | 'staff';
}

export type OfferKind = 'term-sheet' | 'acquisition';

/** A pending deal the player may accept, decline or (once) negotiate. */
export interface Offer {
  kind: OfferKind;
  round?: RoundKind;
  /** Cash in (term sheet) or exit price (acquisition). */
  amount: number;
  preMoney: number;
  /** Percent sold (term sheet). */
  dilution: number;
  negotiated: boolean;
  /** True for an emergency bridge when cash ran out: declining it ends the run. */
  forced: boolean;
}

export interface PendingDeparture {
  personId: number;
  reason: DepartureReason;
  /** Counter-offer prices: dollars, and percent equity. */
  cashOffer: number;
  equityOffer: number;
}

export interface RiverState {
  landmarkId: string;
  /** Weeks waited here; each makes the crossing a little easier. */
  waited: number;
}

export interface StopState {
  landmarkId: string;
  /** Fort options already used at this stop. */
  used: FortOption[];
  advised: boolean;
}

export type Phase =
  | 'store' // pre-seed shopping, before the first week
  | 'trail' // the status screen
  | 'landmark' // at a milestone or fort
  | 'river'
  | 'fork'
  | 'event'
  | 'departure'
  | 'offer'
  | 'ended';

export type Pending =
  | { type: 'event'; id: string }
  | { type: 'departure'; departure: PendingDeparture };

export interface ScoreBreakdown {
  exitValue: number;
  /** Founder (player) equity percent at exit. */
  equity: number;
  /** exitValue x equity. */
  equityValue: number;
  /** "Everyone comes home" only: points for survivors, morale and the weeks the team stayed together (0 otherwise). */
  crew?: number;
  health: number;
  product: number;
  customers: number;
  cash: number;
  subtotal: number;
  multiplier: number;
  total: number;
}

export interface GameResult {
  exit: ExitKind;
  /** Why it ended (free key, e.g. 'out-of-cash', 'founder-burnout', 'ipo-bell'). */
  cause: string;
  week: number;
  score: ScoreBreakdown;
}

/** Totals kept over the run (whole dollars and weeks). */
export interface RunStats {
  /** Weeks of travel or activity at a crunch or death-march pace. */
  crunchWeeks: number;
  /** The part of those at the death-march pace. */
  deathMarchWeeks: number;
  /** Dollars spent on perks. */
  perkSpend: number;
  /** Net cash burned: the sum of each week's costs minus revenue, when positive. */
  burned: number;
}

export interface GameState {
  version: 1;
  seed: number;
  /** The random generator's state (mulberry32). Saved so resuming is exact. */
  rng: number;
  companyName: string;
  founderBackground: BackgroundId;
  /** Cofounders at the start (0..4). */
  startingCofounders: number;
  phase: Phase;
  week: number;
  /** 0..2000. */
  traction: number;
  route: RouteId;
  /** Landmark ids already reached. */
  visited: string[];
  stop: StopState | null;
  river: RiverState | null;
  weather: Weather;
  pace: Pace;
  burn: BurnRate;
  perks: PerkId[];
  /** Smoothed perk score the team actually feels (moves toward the perks' total). */
  perkEffect: number;
  cash: number;
  supplies: Supplies;
  /** Price index at the current stop (1 = base). */
  priceIndex: number;
  team: Person[];
  /** Abstract headcount beyond the five named slots, by kind. */
  staff: Record<HireKind, number>;
  nextPersonId: number;
  /** Equity held by investors, and by others (departed people, advisors, abstract hires), in percent. Person equity + these = 100. */
  capTable: { investors: number; others: number };
  rounds: RoundRecord[];
  /** Post-money of the last round (0 if none). */
  valuation: number;
  /** Product quality 0..100. */
  product: number;
  /** Tech debt 0..100. */
  techDebt: number;
  customers: number;
  /** Weekly revenue from enterprise contracts (dollars). */
  contractRevenue: number;
  /** Contracts signed (delivery load). */
  contracts: number;
  /** 0..100. */
  reputation: number;
  /** 0..5 extra network from mentors, introductions. */
  networkBoost: number;
  hiringOpen: boolean;
  /** True once the team rents a cheap coworking desk. */
  coworkDesk: boolean;
  bridgesUsed: number;
  friendsFamilyRaised: boolean;
  flags: string[];
  modifiers: Modifier[];
  /** Events seen: id and the week. */
  eventHistory: { id: string; week: number }[];
  /** Last week of each pitch kind (cooldown). */
  lastPitch: Record<PitchKind, number>;
  /** Items waiting to be shown, first first. */
  queue: Pending[];
  event: { id: string } | null;
  departure: PendingDeparture | null;
  offer: Offer | null;
  departures: DepartureRecord[];
  /** Weeks of rest taken. */
  rested: number;
  /** Running totals the end-of-run lessons draw on. */
  stats: RunStats;
  result: GameResult | null;
}

// ---------------------------------------------------------------- setup

export interface PersonSetup {
  name: string;
  background: BackgroundId;
  /** For backgrounds with `pickFocus` (the dropout). */
  focus?: 'engineering' | 'product';
}

export interface GameSetup {
  companyName: string;
  founder: PersonSetup;
  /** 0 to 4 cofounders. */
  cofounders: PersonSetup[];
  /** Equity percent for [founder, ...cofounders]; must sum to 100, otherwise split evenly. */
  equitySplit?: number[];
}

// ---------------------------------------------------------------- actions

/** Every decision a player can make. `step(state, action)` interprets it according to `state.phase`. */
export type Action =
  // store and supplies (phases: store, landmark, trail for sell/perks)
  | { type: 'buy'; item: string; qty: number }
  | { type: 'sell'; item: string; qty: number }
  | { type: 'trade'; from: SupplyKey; to: SupplyKey; amount: number }
  | { type: 'setPerks'; perks: PerkId[] }
  | { type: 'raiseFriendsFamily' }
  | { type: 'finishShopping' }
  // the weekly loop (phase: trail)
  | { type: 'travel' }
  | { type: 'rest' }
  | { type: 'setPace'; pace: Pace }
  | { type: 'setBurn'; burn: BurnRate }
  | { type: 'talk'; personId: number }
  | { type: 'hire'; kind: HireKind; source?: 'open' | 'board' | 'crowd' }
  /** `performance` 0..1 comes from the mini-game. `round` only for investor pitches. */
  | { type: 'pitch'; kind: PitchKind; performance: number; round?: RoundKind }
  // deals (phase: offer)
  | { type: 'acceptOffer' }
  | { type: 'declineOffer' }
  | { type: 'negotiate' }
  // stops
  | { type: 'fort'; option: FortOption }
  | { type: 'advice' }
  | { type: 'chooseFork'; option: string }
  | { type: 'continue' }
  // hazards and surprises
  | { type: 'cross'; method: RiverMethod }
  | { type: 'chooseEvent'; choice: number }
  | { type: 'counterOffer'; offer: 'cash' | 'equity' | 'none' };

// ---------------------------------------------------------------- log (structured)

/** What happened, structured (screens turn it into words). */
export type LogEntry =
  | { type: 'rejected'; action: string; reason: string }
  | {
      type: 'week';
      week: number;
      mode: TickMode;
      tractionGain: number;
      revenue: number;
      costs: number;
      cash: number;
    }
  | { type: 'weather'; from: Weather; to: Weather }
  | { type: 'arrived'; landmarkId: string }
  | { type: 'bought'; item: string; qty: number; cost: number }
  | { type: 'sold'; item: string; qty: number; value: number }
  | { type: 'traded'; from: SupplyKey; to: SupplyKey; amount: number; got: number }
  | { type: 'perks'; perks: PerkId[] }
  | { type: 'pace'; pace: Pace }
  | { type: 'burn'; burn: BurnRate }
  | { type: 'talked'; personId: number }
  | { type: 'hired'; personId: number | null; kind: HireKind; fee: number }
  | { type: 'hire-failed'; kind: HireKind; fee: number }
  | { type: 'departure-warning'; personId: number; reason: DepartureReason }
  | { type: 'departed'; personId: number | null; name: string; reason: DepartureReason }
  | { type: 'counter-offer'; personId: number; offer: 'cash' | 'equity'; success: boolean; cost: number }
  | { type: 'event'; eventId: string }
  | {
      type: 'event-result';
      eventId: string;
      choice: number;
      outcome: 'plain' | 'win' | 'lose';
      text: string;
      lesson: string;
    }
  | {
      type: 'river';
      landmarkId: string;
      method: RiverMethod;
      success: boolean;
      chance: number;
      cost: number;
    }
  | { type: 'pitch'; kind: PitchKind; outcome: 'term-sheet' | 'pass' | 'contract' | 'pilot' | 'stall'; quality: number; capped: boolean }
  | { type: 'round-closed'; round: RoundKind; amount: number; preMoney: number; dilution: number }
  | { type: 'offer-changed'; accepted: boolean; amount: number }
  | { type: 'fort'; option: FortOption; success: boolean }
  | { type: 'advice'; fort: StopKind; index: number; text: string }
  | { type: 'fork'; option: string }
  | { type: 'exit'; exit: ExitKind; cause: string; score: number }
  | { type: 'friends-family'; amount: number };

export interface StepResult {
  state: GameState;
  log: LogEntry[];
}

// ---------------------------------------------------------------- derived (helpers return these)

/** Money at a glance. */
export interface Money {
  cash: number;
  /** Gross cost per week (salaries, perks, fixed costs). */
  burnPerWeek: number;
  /** Revenue per week. */
  revenuePerWeek: number;
  /** burnPerWeek - revenuePerWeek (negative = profitable). */
  netBurnPerWeek: number;
  /** Weeks of cash left at the net burn (999 if profitable). */
  runwayWeeks: number;
}

/** How a week is spent: moving on, resting, doing an activity (pitch, fort), or waiting. */
export type TickMode = 'travel' | 'rest' | 'activity' | 'wait';

export type HealthWord = 'good' | 'fair' | 'poor' | 'very poor';
