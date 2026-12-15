/** The measurable facts about a run that the end-of-run lessons (content/lessons.ts) are tied to. Pure: state in, facts out. */
import { PERKS } from '../content/perks';
import { activePeople, annualRevenue, avgMorale, headcount, moneyOf, playerEquity } from './helpers';
import type { DepartureReason, GameState } from './types';

export interface RunFacts {
  /** Weeks of cash left at the final net burn (999 when profitable). */
  runwayWeeks: number;
  /** Net cash burned over the run per dollar of final annual revenue; null when there is no revenue. */
  burnMultiple: number | null;
  /** Percent of the company held by investors and other outsiders. */
  dilutionPct: number;
  /** Percent the player (founder #1) still owns. */
  founderEquity: number;
  /** People who left, in total and by reason. */
  departures: number;
  leftBigCompany: number;
  leftPoached: number;
  leftBurnout: number;
  leftBreakup: number;
  leftPersonal: number;
  /** People aboard now. */
  crewAboard: number;
  /** Dollars spent on perks over the run, and how many perks are in place. */
  perkSpend: number;
  perkCount: number;
  /** Weeks of crunch or death march. */
  crunchWeeks: number;
  deathMarchWeeks: number;
  /** Product quality 0..100 and tech debt 0..100. */
  product: number;
  techDebt: number;
  customers: number;
  /** Average morale 0..100. */
  morale: number;
  /** Weeks the whole team stayed together (the whole run if nobody left, otherwise until the first departure). */
  weeksTogether: number;
  /** Total weeks of the run. */
  weeks: number;
}

/** Numeric fact keys a lesson can be tied to (all but `burnMultiple` are always numbers). */
export type FactKey = { [K in keyof RunFacts]: RunFacts[K] extends number | null ? K : never }[keyof RunFacts];

export function runFacts(s: GameState): RunFacts {
  const count = (r: DepartureReason): number => s.departures.filter((d) => d.reason === r).length;
  const arr = annualRevenue(s);
  const firstLeft = s.departures.length > 0 ? Math.min(...s.departures.map((d) => d.week)) : s.week;
  return {
    runwayWeeks: Math.round(moneyOf(s).runwayWeeks),
    burnMultiple: arr > 0 ? Math.round((s.stats.burned / arr) * 10) / 10 : null,
    dilutionPct: Math.round((s.capTable.investors + s.capTable.others) * 10) / 10,
    founderEquity: Math.round(playerEquity(s) * 10) / 10,
    departures: s.departures.length,
    leftBigCompany: count('big-company'),
    leftPoached: count('poached'),
    leftBurnout: count('burnout'),
    leftBreakup: count('founder-breakup'),
    leftPersonal: count('visa-personal'),
    crewAboard: headcount(s),
    perkSpend: Math.round(s.stats.perkSpend),
    perkCount: Math.min(s.perks.length, PERKS.length),
    crunchWeeks: s.stats.crunchWeeks,
    deathMarchWeeks: s.stats.deathMarchWeeks,
    product: Math.round(s.product),
    techDebt: Math.round(s.techDebt),
    customers: Math.round(s.customers),
    morale: Math.round(activePeople(s).length ? avgMorale(s) : 0),
    weeksTogether: firstLeft,
    weeks: s.week,
  };
}
