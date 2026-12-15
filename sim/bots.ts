/** Bot strategies for the balance simulator. A bot sees only the state and picks one Action at a time. */
import { BACKGROUNDS } from '../src/content/backgrounds';
import { LANDMARK_BY_ID } from '../src/content/landmarks';
import { EVENTS } from '../src/content/events';
import { STORE_ITEMS } from '../src/content/store';
import {
  availableRounds,
  canPitch,
  check,
  fortOptions,
  moneyOf,
  newGame,
  riverOptions,
  step,
  avgMorale,
  activePeople,
} from '../src/engine';
import type { Action, BackgroundId, BurnRate, Effect, EventChoice, GameSetup, GameState, HireKind, PerkId, Pace, RoundKind } from '../src/engine';
import { mulberry32 } from './util';

export interface Strategy {
  name: string;
  /** Counts toward the balance check (the probes do not). */
  sensible: boolean;
  pace: (s: GameState) => Pace;
  burn: (s: GameState) => BurnRate;
  perks: PerkId[];
  /** Shopping list at the store: item id and units. */
  shop: [string, number][];
  /** Restock marketing and repair at stops. */
  restock: boolean;
  /** Pitch to investors: 'needed' when runway is short, 'always' whenever allowed, 'never'. */
  investors: 'needed' | 'always' | 'never';
  enterprise: boolean;
  /** Hire policy: weeks of runway the bot wants left after hiring (Infinity = never), and max hires. */
  hireRunway: number;
  hireMax: number;
  hireKinds: HireKind[];
  restBelow: number;
  counter: 'cash' | 'equity' | 'none';
  forts: boolean;
  pivot: boolean;
  takeAcquisition: boolean;
  /** Crew first: never sell, never winter at the harbour, stay together, never pick an event choice that sells the company. */
  crewFirst: boolean;
  /** Mean pitch performance (0..1). */
  skill: number;
}

const PERKS_BALANCED: PerkId[] = ['health', 'flexible', 'learning'];

const base: Strategy = {
  name: 'base',
  sensible: true,
  pace: () => 'sustainable',
  burn: () => 'normal',
  perks: PERKS_BALANCED,
  shop: [['marketing', 4], ['cloud', 6], ['repair', 3], ['laptops', 1]],
  restock: true,
  investors: 'needed',
  enterprise: true,
  hireRunway: 60,
  hireMax: 4,
  hireKinds: ['engineer', 'salesperson', 'designer', 'generalist'],
  restBelow: 40,
  counter: 'cash',
  forts: true,
  pivot: false,
  takeAcquisition: true,
  crewFirst: false,
  skill: 0.6,
};

export const STRATEGIES: Strategy[] = [
  { ...base, name: 'careful', burn: (s) => (moneyOf(s).runwayWeeks < 30 ? 'lean' : 'normal') },
  { ...base, name: 'balanced', pace: (s) => (s.week % 20 > 15 ? 'crunch' : 'sustainable'), hireMax: 6, hireRunway: 45 },
  {
    ...base,
    name: 'reckless',
    sensible: false,
    pace: () => 'death-march',
    burn: () => 'lavish',
    perks: [],
    shop: [['laptops', 1]],
    restock: false,
    investors: 'never',
    enterprise: false,
    hireRunway: 0,
    hireMax: 8,
    restBelow: -1,
    counter: 'none',
    forts: false,
    pivot: true,
    takeAcquisition: false,
    skill: 0.3,
  },
  { ...base, name: 'perk-heavy', sensible: true, perks: ['health', 'flexible', 'lunch', 'learning', 'retirement', 'offsites', 'office', 'refreshers'] },
  { ...base, name: 'perk-free', sensible: false, perks: [] },
  { ...base, name: 'hires-early', sensible: true, hireRunway: 20, hireMax: 10 },
  { ...base, name: 'always-pitches', sensible: true, investors: 'always' },
  { ...base, name: 'bootstrapper', sensible: false, investors: 'never', takeAcquisition: false, hireMax: 2, hireRunway: 80 },
  {
    ...base,
    name: 'crew-first',
    sensible: true,
    perks: ['health', 'flexible', 'lunch', 'learning', 'offsites'],
    // Push hard only while spirits are high; ease off the moment they dip.
    pace: (s) => (avgMorale(s) > 82 ? 'crunch' : 'sustainable'),
    burn: (s) => (moneyOf(s).runwayWeeks < 20 ? 'lean' : 'normal'),
    restBelow: 45,
    hireMax: 6,
    hireRunway: 50,
    takeAcquisition: false,
    crewFirst: true,
  },
  { ...base, name: 'long-haul', sensible: false, takeAcquisition: false, hireMax: 14, hireRunway: 30 },
];

/** Pick complementary cofounder backgrounds: each new one adds the most to the team's best-skill grid. */
export function chooseTeam(founder: BackgroundId, size: number, seed: number): BackgroundId[] {
  const rng = mulberry32(seed * 7 + 3);
  const team: BackgroundId[] = [founder];
  const best = { ...BACKGROUNDS.find((b) => b.id === founder)!.skills };
  for (let i = 1; i < size; i++) {
    let pickId: BackgroundId = founder;
    let gainBest = -1;
    for (const b of BACKGROUNDS) {
      const gain =
        Object.keys(best).reduce((a, k) => a + Math.max(0, b.skills[k as keyof typeof b.skills] - best[k as keyof typeof best]), 0) + rng() * 1.5;
      if (gain > gainBest && !team.includes(b.id)) {
        gainBest = gain;
        pickId = b.id;
      }
    }
    team.push(pickId);
    const bg = BACKGROUNDS.find((b) => b.id === pickId)!;
    for (const k of Object.keys(best) as (keyof typeof best)[]) best[k] = Math.max(best[k], bg.skills[k]);
  }
  return team.slice(1);
}

export function makeSetup(founder: BackgroundId, cofounders: BackgroundId[]): GameSetup {
  return {
    companyName: 'Sample Works',
    founder: { name: 'Pat Founder', background: founder, focus: 'engineering' },
    cofounders: cofounders.map((b, i) => ({ name: `Partner ${i + 1}`, background: b, focus: 'product' as const })),
  };
}

export interface RunOutcome {
  strategy: string;
  background: BackgroundId;
  teamSize: number;
  exit: string;
  cause: string;
  weeks: number;
  score: number;
  departures: string[];
  steps: number;
  /** Traction points reached when the run ended (0..2000). */
  furthest: number;
  /** Week the first stop (Signing the Articles) was reached; 0 if never. */
  firstStopWeek: number;
  /** Every pitch the bot made: round (or 'enterprise'), outcome, quality, week. */
  pitches: { round: string; outcome: string; q: number; week: number; cash: number }[];
}

/** Play one full run with a strategy. */
export function playRun(founder: BackgroundId, teamSize: number, seed: number, strat: Strategy, trace?: (s: GameState) => void): RunOutcome {
  const rng = mulberry32(seed * 31 + 11);
  const setup = makeSetup(founder, chooseTeam(founder, teamSize, seed));
  let s = newGame(setup, seed);
  const queue: Action[] = [];
  const handledStops = new Set<string>();
  let hires = 0;
  let configuredWeek = -1;
  let steps = 0;
  let firstStopWeek = 0;
  const pitches: RunOutcome['pitches'] = [];
  const apply = (a: Action): void => {
    const r = step(s, a);
    for (const l of r.log) if (l.type === 'pitch') pitches.push({ round: a.type === 'pitch' ? (a.round ?? 'enterprise') : '?', outcome: l.outcome, q: l.quality, week: r.state.week, cash: Math.round(r.state.cash) });
    s = r.state;
    if (s.phase === 'trail' && r.log.some((l) => l.type === 'rejected')) queue.push({ type: 'travel' });
    if (firstStopWeek === 0 && s.visited.includes('incorporation')) firstStopWeek = s.week;
    trace?.(s);
    steps++;
  };

  while (s.phase !== 'ended' && steps < 4000) {
    if (queue.length > 0) {
      apply(queue.shift()!);
      continue;
    }
    switch (s.phase) {
      case 'store': {
        for (const [id, qty] of strat.shop) queue.push({ type: 'buy', item: id, qty });
        const plan: Action[] = [];
        // Scale the shopping to cash: drop the list if cash is tight.
        const spend = strat.shop.reduce((a, [id, q]) => a + STORE_ITEMS.find((i) => i.id === id)!.price * q, 0);
        if (spend > s.cash * 0.35) queue.length = 0;
        queue.push({ type: 'setPerks', perks: strat.perks }, ...plan, { type: 'raiseFriendsFamily' }, { type: 'finishShopping' });
        break;
      }
      case 'trail':
        if (configuredWeek !== s.week) {
          configuredWeek = s.week;
          const pace = strat.pace(s);
          const burn = strat.burn(s);
          if (s.pace !== pace) queue.push({ type: 'setPace', pace });
          if (s.burn !== burn) queue.push({ type: 'setBurn', burn });
          if (queue.length > 0) break;
        }
        apply(decideTrail(s, strat, rng, queue, () => hires++));
        break;
      case 'landmark': {
        const key = `${s.stop!.landmarkId}`;
        if (!handledStops.has(key)) {
          handledStops.add(key);
          planStop(s, strat, queue);
        }
        queue.push({ type: 'continue' });
        break;
      }
      case 'river': {
        const opts = riverOptions(s).filter((o) => o.method !== 'wait' && o.affordable);
        let method: 'diy' | 'hack' | 'vendor' = 'diy';
        if (strat.name === 'reckless') method = 'diy';
        else {
          const score = (o: (typeof opts)[number]) => o.failChance + (o.cost / Math.max(1, s.cash)) * 1.2;
          method = opts.reduce((a, b) => (score(b) < score(a) ? b : a)).method as typeof method;
        }
        apply({ type: 'cross', method });
        break;
      }
      case 'fork': {
        const l = LANDMARK_BY_ID[s.stop!.landmarkId];
        let pickId = l.fork![0].id;
        for (const o of l.fork!) {
          if (o.id === 'pivot' && strat.pivot) pickId = 'pivot';
          if (o.id === 'take-offer' && strat.takeAcquisition) pickId = 'take-offer';
          if (o.id === 'cross-bridge' && !strat.crewFirst && moneyOf(s).netBurnPerWeek <= 0) pickId = 'cross-bridge';
          if (o.id === 'stay-together' && strat.crewFirst) pickId = 'stay-together';
          if (o.id === 'push-on' && !(l.id === 'acquisition-offer' && strat.takeAcquisition) && !(l.id === 'profitability-bridge' && !strat.crewFirst && moneyOf(s).netBurnPerWeek <= 0)) pickId = 'push-on';
        }
        apply({ type: 'chooseFork', option: pickId });
        break;
      }
      case 'event': {
        const ev = EVENTS.find((e) => e.id === s.event!.id)!;
        let ok = ev.choices.map((c, i) => [c, i] as const).filter(([c]) => check(s, c.requires));
        if (strat.crewFirst && ok.some(([c]) => !losesCrewOrCompany(c))) ok = ok.filter(([c]) => !losesCrewOrCompany(c));
        const idx = strat.name === 'reckless' ? ok[ok.length - 1][1] : ok[Math.floor(rng() * ok.length)][1];
        apply({ type: 'chooseEvent', choice: idx });
        break;
      }
      case 'departure': {
        const d = s.departure!;
        let offer: 'cash' | 'equity' | 'none' = 'none';
        if (strat.counter === 'cash' && s.cash > d.cashOffer * 3) offer = 'cash';
        else if (strat.counter !== 'none') offer = 'equity';
        apply({ type: 'counterOffer', offer });
        break;
      }
      case 'offer':
        apply({ type: 'acceptOffer' });
        break;
      default:
        steps = 99999;
    }
  }
  const r = s.result;
  return {
    strategy: strat.name,
    background: founder,
    teamSize,
    exit: r ? r.exit : 'unfinished',
    cause: r ? r.cause : `unfinished:${s.phase}`,
    weeks: s.week,
    score: r ? r.score.total : 0,
    departures: s.departures.map((d) => d.reason),
    steps,
    furthest: s.traction,
    firstStopWeek,
    pitches,
  };
}

function planStop(s: GameState, strat: Strategy, queue: Action[]): void {
  const l = LANDMARK_BY_ID[s.stop!.landmarkId];
  if (strat.restock && s.cash > 15000) {
    if (s.supplies.marketing < 5000) queue.push({ type: 'buy', item: 'marketing', qty: 2 });
    if (s.supplies.repair < 3000) queue.push({ type: 'buy', item: 'repair', qty: 1 });
    if (s.supplies.cloud < 1500 && s.cash > 40000) queue.push({ type: 'buy', item: 'cloud', qty: 2 });
  }
  if (s.stop!.landmarkId === 'seed-round') {
    // nothing special: hiring opened on arrival
  }
  if (strat.forts) {
    for (const o of fortOptions(s)) {
      if (o === 'chat' || o === 'cheap-desk' || o === 'mentors' || o === 'practice' || o === 'introductions') queue.push({ type: 'fort', option: o });
      if (o === 'accelerator-deal' && s.cash < 200000) queue.push({ type: 'fort', option: o });
      if (o === 'booth' && s.cash > 60000 && s.customers > 5) queue.push({ type: 'fort', option: o });
    }
  }
  if (l.kind.startsWith('fort')) queue.push({ type: 'advice' });
}

function decideTrail(s: GameState, strat: Strategy, rng: () => number, queue: Action[], onHire: () => void): Action {
  const m = moneyOf(s);
  const perf = () => Math.min(1, Math.max(0, strat.skill + (rng() - 0.5) * 0.5));

  // investors
  if (strat.investors !== 'never') {
    const rounds = availableRounds(s);
    const want = strat.investors === 'always' || m.runwayWeeks < 40 || (rounds.includes('seed') && m.runwayWeeks < 70) || (rounds.includes('series-a') && m.runwayWeeks < 90);
    if (want && rounds.length > 0) {
      const order: RoundKind[] = m.runwayWeeks < 12 ? ['bridge', 'series-a', 'seed', 'preseed', 'down-round'] : ['series-a', 'seed', 'preseed', 'bridge', 'down-round'];
      const round = order.find((r) => rounds.includes(r) && !(r === 'bridge' && m.runwayWeeks > 20) && !(r === 'down-round' && m.runwayWeeks > 12));
      if (round && canPitch(s, 'investor', round).ok) return { type: 'pitch', kind: 'investor', performance: perf(), round };
    }
  }
  // enterprise
  if (strat.enterprise && canPitch(s, 'enterprise').ok && s.cash > 5000) {
    return { type: 'pitch', kind: 'enterprise', performance: perf() };
  }
  // hiring
  if (s.hiringOpen && hiresAllowed(s, strat, m.runwayWeeks)) {
    const kinds = strat.hireKinds;
    const kind = kinds[(activePeople(s).length + s.staff.engineer) % kinds.length];
    onHire();
    return { type: 'hire', kind };
  }
  // rest
  if (avgMorale(s) < strat.restBelow) return { type: 'rest' };
  // low supplies: nothing to do on the trail except push on
  void queue;
  return { type: 'travel' };
}

/** True if a choice can sell the company or make someone leave (the crew-first bot avoids these). */
function losesCrewOrCompany(c: EventChoice): boolean {
  const all: Effect[] = [...(c.effects ?? []), ...(c.gamble ? [...c.gamble.win.effects, ...c.gamble.lose.effects] : [])];
  return all.some((e) => e.type === 'exit' || e.type === 'departure');
}

function hiresAllowed(s: GameState, strat: Strategy, runway: number): boolean {
  const hired = s.team.filter((p) => p.role === 'hire').length + s.staff.engineer + s.staff.designer + s.staff.salesperson + s.staff.generalist;
  if (hired >= strat.hireMax) return false;
  return runway > strat.hireRunway && s.cash > 40000;
}
