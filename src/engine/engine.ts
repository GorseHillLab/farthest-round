/**
 * The Farthest Round engine: `newGame`, `step` and friends. Pure: state in, new state out (the input is never
 * changed); all randomness comes from the seeded generator stored in the state.
 */
import { BACKGROUND_BY_ID } from '../content/backgrounds';
import { resolveEvent } from './effects';
import { acceptOffer, declineOffer, negotiate, runPitch } from './funding';
import { clamp, lead } from './helpers';
import { hire, resolveCounterOffer } from './people';
import { seedToState } from './rng';
import { buy, raiseFriendsFamily, sell, setPerks, trade } from './supplies';
import { adviceAction, chooseForkOption, crossRiver, fortAction, settle, tickWeek, weekFlow } from './trail';
import { T } from './tuning';
import type {
  Action,
  GameSetup,
  GameState,
  LogEntry,
  Person,
  PersonSetup,
  Phase,
  PitchKind,
  RoundKind,
  SkillId,
  Skills,
  StepResult,
  TickMode,
} from './types';

function skillsFor(setup: PersonSetup): Skills {
  const bg = BACKGROUND_BY_ID[setup.background];
  const skills: Skills = { ...bg.skills };
  if (bg.pickFocus) {
    const focus: SkillId = setup.focus === 'product' ? 'product' : 'engineering';
    skills[focus] = 4;
  }
  return skills;
}

function makePerson(id: number, setup: PersonSetup, role: Person['role'], equity: number): Person {
  const bg = BACKGROUND_BY_ID[setup.background];
  return {
    id,
    name: setup.name,
    role,
    background: setup.background,
    title: role === 'founder' ? 'Founder' : 'Cofounder',
    skills: skillsFor(setup),
    morale: T.startMorale,
    equity,
    friction: 5,
    traits: [...bg.traits],
    salary: T.founderSalary,
    joined: 0,
    active: true,
  };
}

/**
 * Start a run: the lead founder, up to four cofounders, the company, equity (default even split) and cash.
 * The game opens in the 'store' phase (pre-seed shopping). Throws only on an invalid setup.
 */
export function newGame(setup: GameSetup, seed: number): GameState {
  if (setup.cofounders.length > 4) throw new Error('At most four cofounders');
  const n = setup.cofounders.length + 1;
  let split = setup.equitySplit;
  if (!split || split.length !== n || split.some((x) => !(x > 0)) || Math.abs(split.reduce((a, b) => a + b, 0) - 100) > 0.01) {
    split = Array.from({ length: n }, () => 100 / n);
  }
  const team = [
    makePerson(0, setup.founder, 'founder', split[0]),
    ...setup.cofounders.map((c, i) => makePerson(i + 1, c, 'cofounder', split[i + 1])),
  ];
  const cash =
    BACKGROUND_BY_ID[setup.founder.background].startingCash +
    setup.cofounders.reduce((a, c) => a + BACKGROUND_BY_ID[c.background].startingCash * T.cofounderSavingsShare, 0);
  return {
    version: 1,
    seed,
    rng: seedToState(seed),
    companyName: setup.companyName,
    founderBackground: setup.founder.background,
    startingCofounders: setup.cofounders.length,
    phase: 'store',
    week: 0,
    traction: 0,
    route: 'main',
    visited: ['kitchen-table'],
    stop: null,
    river: null,
    weather: 'steady',
    pace: 'sustainable',
    burn: 'normal',
    perks: [],
    perkEffect: 0,
    cash,
    supplies: { equipment: T.startingEquipment, cloud: 0, marketing: 0, repair: 0 },
    priceIndex: 1,
    team,
    staff: { engineer: 0, designer: 0, salesperson: 0, generalist: 0 },
    nextPersonId: team.length,
    capTable: { investors: 0, others: 0 },
    rounds: [],
    valuation: 0,
    product: 5,
    techDebt: 0,
    customers: 0,
    contractRevenue: 0,
    contracts: 0,
    reputation: 5,
    networkBoost: 0,
    hiringOpen: false,
    coworkDesk: false,
    bridgesUsed: 0,
    friendsFamilyRaised: false,
    flags: [],
    modifiers: [],
    eventHistory: [],
    lastPitch: { investor: -99, enterprise: -99 },
    queue: [],
    event: null,
    departure: null,
    offer: null,
    departures: [],
    rested: 0,
    stats: { crunchWeeks: 0, deathMarchWeeks: 0, perkSpend: 0, burned: 0 },
    result: null,
  };
}

/** Which action types the player may take in each phase. */
export const ACTIONS_BY_PHASE: Record<Phase, Action['type'][]> = {
  store: ['buy', 'sell', 'setPerks', 'raiseFriendsFamily', 'finishShopping'],
  trail: ['travel', 'rest', 'setPace', 'setBurn', 'setPerks', 'talk', 'hire', 'pitch', 'trade'],
  landmark: ['continue', 'buy', 'sell', 'trade', 'setPerks', 'setPace', 'setBurn', 'talk', 'hire', 'pitch', 'fort', 'advice'],
  river: ['cross', 'setPace', 'setBurn'],
  fork: ['chooseFork'],
  event: ['chooseEvent'],
  departure: ['counterOffer'],
  offer: ['acceptOffer', 'declineOffer', 'negotiate'],
  ended: [],
};

/** The action types allowed right now. */
export function availableActions(state: GameState): Action['type'][] {
  return ACTIONS_BY_PHASE[state.phase];
}

function reject(log: LogEntry[], action: Action, reason: string): false {
  log.push({ type: 'rejected', action: action.type, reason });
  return false;
}

function run(s: GameState, action: Action, log: LogEntry[]): boolean {
  if (!ACTIONS_BY_PHASE[s.phase].includes(action.type)) return reject(log, action, `not-allowed-in-${s.phase}`);
  const refuse = (reason: string | null): boolean => (reason ? reject(log, action, reason) : true);
  switch (action.type) {
    case 'buy':
      return refuse(buy(s, action.item, action.qty, log));
    case 'sell':
      return refuse(sell(s, action.item, action.qty, log));
    case 'trade':
      return refuse(trade(s, action.from, action.to, action.amount, log));
    case 'setPerks':
      return refuse(setPerks(s, action.perks, log));
    case 'raiseFriendsFamily':
      return refuse(raiseFriendsFamily(s, log));
    case 'finishShopping':
      s.phase = 'trail';
      return true;
    case 'travel':
      weekFlow(s, 'travel', log);
      return true;
    case 'rest':
      weekFlow(s, 'rest', log);
      return true;
    case 'setPace':
      s.pace = action.pace;
      log.push({ type: 'pace', pace: action.pace });
      return true;
    case 'setBurn':
      s.burn = action.burn;
      log.push({ type: 'burn', burn: action.burn });
      return true;
    case 'talk': {
      const p = s.team.find((x) => x.id === action.personId && x.active);
      if (!p) return reject(log, action, 'no-such-person');
      p.morale = clamp(p.morale + T.talkMorale, 0, 100);
      p.friction = clamp(p.friction + T.talkFriction, 0, 100);
      log.push({ type: 'talked', personId: p.id });
      tickWeek(s, 'activity', log);
      return true;
    }
    case 'hire': {
      const r = hire(s, action.kind, action.source ?? 'open', log);
      return r.ok ? true : reject(log, action, r.reason ?? 'hire');
    }
    case 'pitch': {
      const r = runPitch(s, action.kind, action.performance, action.round, log);
      return r.ok ? true : reject(log, action, r.reason ?? 'pitch');
    }
    case 'acceptOffer':
      return acceptOffer(s, log) || reject(log, action, 'no-offer');
    case 'declineOffer':
      return declineOffer(s, log) || reject(log, action, 'no-offer');
    case 'negotiate':
      return negotiate(s, log) || reject(log, action, 'cannot-negotiate');
    case 'fort':
      return fortAction(s, action.option, log) || reject(log, action, 'fort-option');
    case 'advice':
      return adviceAction(s, log) || reject(log, action, 'already-advised');
    case 'chooseFork':
      return chooseForkOption(s, action.option, log) || reject(log, action, 'fork-option');
    case 'continue':
      s.stop = null;
      return true;
    case 'cross':
      return crossRiver(s, action.method, log) || reject(log, action, 'cannot-afford');
    case 'chooseEvent':
      return resolveEvent(s, action.choice, log) || reject(log, action, 'choice-not-allowed');
    case 'counterOffer':
      return resolveCounterOffer(s, action.offer, log) || reject(log, action, 'cannot-afford');
  }
}

/**
 * Apply one player decision. Returns the new state and a structured log of what happened. An illegal
 * action leaves the state unchanged and logs a `rejected` entry. The input state is never mutated.
 */
export function step(state: GameState, action: Action): StepResult {
  const log: LogEntry[] = [];
  if (state.phase === 'ended') {
    reject(log, action, 'run-ended');
    return { state, log };
  }
  const s = structuredClone(state);
  if (!run(s, action, log)) return { state, log };
  settle(s, log);
  return { state: s, log };
}

/** One week of travel, rest, activity or waiting as a pure helper (departures and events included for travel and rest). */
export function weeklyTick(state: GameState, mode: TickMode = 'travel'): StepResult {
  const s = structuredClone(state);
  const log: LogEntry[] = [];
  if (mode === 'travel' || mode === 'rest') weekFlow(s, mode, log);
  else tickWeek(s, mode, log);
  settle(s, log);
  return { state: s, log };
}

/**
 * The pitch result function for the two mini-games. `performance` 0..1 comes from the player's play; the engine
 * combines it with skills, product, traction, weather and capacity limits. For an investor pitch the result is
 * an offer (phase 'offer') or a pass; for an enterprise pitch a contract, pilot or stall.
 */
export function resolvePitch(state: GameState, kind: PitchKind, performance: number, round?: RoundKind): StepResult {
  return step(state, { type: 'pitch', kind, performance, round });
}

/** The lead founder (the player's own character). */
export function playerCharacter(state: GameState): Person {
  return lead(state);
}

/** Serialize a state for saving. */
export function serialize(state: GameState): string {
  return JSON.stringify(state);
}

/** Restore a saved state. */
export function deserialize(text: string): GameState {
  const s = JSON.parse(text) as GameState;
  // Saves from before the lesson totals existed get empty ones.
  s.stats ??= { crunchWeeks: 0, deathMarchWeeks: 0, perkSpend: 0, burned: 0 };
  return s;
}
