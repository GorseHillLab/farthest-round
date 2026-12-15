/** Exits and the final score. */
import { BACKGROUND_BY_ID } from '../content/backgrounds';
import { activePeople, annualRevenue, avgMorale, headcount, moneyOf, playerEquity } from './helpers';
import { T } from './tuning';
import type { ExitKind, GameState, LogEntry, ScoreBreakdown } from './types';

/** What the company is worth in each kind of exit. `override` is an event's own multiple of annual revenue. */
export function exitValue(s: GameState, exit: ExitKind, overrideMultiple?: number): number {
  const arr = annualRevenue(s);
  switch (exit) {
    case 'ipo':
      return Math.round(Math.max(arr * T.ipoRevenueMultiple, s.valuation * T.ipoValuationFloor));
    case 'acquisition': {
      const base = overrideMultiple !== undefined
        ? Math.max(arr * overrideMultiple, s.valuation * 0.5)
        : Math.max(arr * T.acquisitionRevenueMultiple, s.valuation * T.acquisitionValuationShare, T.acquisitionMinValue);
      return Math.round(base * (T.acquisitionProductBase + (T.acquisitionProductSpan * s.product) / 100));
    }
    case 'ramen-profitable':
      return Math.round(arr * T.ramenRevenueMultiple);
    case 'everyone-home':
      return 0; // scored for the crew, not for valuation
    case 'zombie':
      return Math.round(arr * T.zombieRevenueMultiple);
    case 'shutdown':
      return 0;
  }
}

/**
 * "Everyone comes home": nobody who sailed has left (no departure of any kind; a counter-offer that worked counts as staying),
 * at least two people are aboard and the crew's average morale is at least fair.
 */
export function everyoneHome(s: GameState): boolean {
  return s.departures.length === 0 && activePeople(s).length > 0 && headcount(s) >= T.crewMinPeople && avgMorale(s) >= T.crewMinMorale;
}

/**
 * The score: exit value x equity, plus team health, product, customers and cash left, times the background multiplier.
 * "Everyone comes home" has no exit value: it scores the crew instead (survivors, morale, weeks together) plus product, customers and cash.
 */
export function computeScore(s: GameState, exit: ExitKind, value: number): ScoreBreakdown {
  const equity = playerEquity(s);
  const equityValue = (value * equity) / 100;
  const crewEnding = exit === 'everyone-home';
  const health = avgMorale(s) * (crewEnding ? T.crewMoralePoints : T.healthPoints);
  const crew = crewEnding ? headcount(s) * T.crewSurvivorPoints + s.week * T.crewWeekPoints : 0;
  const product = s.product * T.productPoints;
  const customers = s.customers * T.customerPoints;
  const cash = Math.max(0, s.cash) * T.cashPoints;
  const share = exit === 'shutdown' ? T.shutdownScoreShare : exit === 'zombie' ? T.zombieScoreShare : 1;
  const subtotal = Math.round(equityValue + crew + (health + product + customers + cash) * share);
  const multiplier = BACKGROUND_BY_ID[s.founderBackground].multiplier;
  return {
    exitValue: value,
    equity,
    equityValue: Math.round(equityValue),
    crew: Math.round(crew),
    health: Math.round(health),
    product: Math.round(product),
    customers: Math.round(customers),
    cash: Math.round(cash),
    subtotal,
    multiplier,
    total: Math.round(subtotal * multiplier),
  };
}

/** End the run. Safe to call once; later calls are ignored. */
export function endRun(s: GameState, exit: ExitKind, cause: string, log: LogEntry[], value?: number): void {
  if (s.result) return;
  const v = value ?? exitValue(s, exit);
  const score = computeScore(s, exit, v);
  s.result = { exit, cause, week: s.week, score };
  s.phase = 'ended';
  s.offer = null;
  s.event = null;
  s.departure = null;
  s.queue = [];
  s.stop = null;
  s.river = null;
  log.push({ type: 'exit', exit, cause, score: score.total });
}

/**
 * Reaching the far shore: the flag is planted (IPO) if the company is strong enough; otherwise everyone comes home if the whole
 * crew is still aboard in fair spirits; otherwise the company is acquired.
 */
export function resolveEnd(s: GameState, log: LogEntry[]): void {
  const strong = s.product >= T.ipoMinProduct && moneyOf(s).revenuePerWeek >= T.ipoMinRevenueWeekly;
  if (strong) endRun(s, 'ipo', 'ipo-bell', log);
  else if (everyoneHome(s)) endRun(s, 'everyone-home', 'whole-crew-home', log);
  else endRun(s, 'acquisition', 'end-of-trail-sale', log);
}

/** The profitability bridge: profitable means ramen-profitable; otherwise the company is a zombie. */
export function resolveRamen(s: GameState, log: LogEntry[]): void {
  if (moneyOf(s).netBurnPerWeek <= 0) endRun(s, 'ramen-profitable', 'profitable', log);
  else endRun(s, 'zombie', 'bridge-not-profitable', log);
}

/** Exits that count as a money exit for the balance bots. */
export function isSuccess(exit: ExitKind): boolean {
  return exit === 'ipo' || exit === 'acquisition' || exit === 'ramen-profitable';
}

/** The quiet hero ending: not a money exit, but it never feels like losing. */
export function isCrewEnding(exit: ExitKind): boolean {
  return exit === 'everyone-home';
}
