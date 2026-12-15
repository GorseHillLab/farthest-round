/** Funding rounds, offers and the two pitch result functions. Functions mutate the draft state they are given. */
import { endRun } from './exits';
import {
  availableRounds,
  bestSkill,
  canPitch,
  clamp,
  deliveryCapacity,
  founderMods,
  modifier,
  moneyOf,
  network,
  weeklyCosts,
} from './helpers';
import { dilute } from './people';
import { chance, nextFloat } from './rng';
import { tickWeek } from './trail';
import { T } from './tuning';
import type { GameState, LogEntry, PitchKind, RoundKind } from './types';

type Log = LogEntry[];

function jitter(s: GameState): number {
  return (nextFloat(s) - 0.5) * 0.08;
}

/** How good the investor pitch was, 0..~1. Combines the player's play with the team, product, traction, network and reputation. */
export function investorQuality(s: GameState, round: RoundKind, performance: number): number {
  const skill = (bestSkill(s, 'sales') + bestSkill(s, 'financeOps')) / 10;
  const tr = Math.min(1, s.traction / Math.max(600, T.roundMinTraction[round] * 1.5));
  const q =
    T.pitchPerformanceWeight * performance +
    T.pitchSkillWeight * skill +
    0.1 * (s.product / 100) +
    0.14 * tr +
    0.1 * (network(s) / 5) +
    0.05 * (s.reputation / 100) +
    founderMods(s).pitchBonus +
    (modifier(s, 'fundraise') - 1) * 0.5;
  return q + jitter(s);
}

/** Round terms for a given quality, or null for a pass. Capacity limits cap the cheque (and so dilution). */
export function roundTerms(
  s: GameState,
  round: RoundKind,
  q: number,
): { amount: number; preMoney: number; dilution: number; capped: boolean } | null {
  const threshold = T.investorPass + T.roundHardness[round] + T.weatherFundraisePass[s.weather];
  if (q < threshold) return null;
  const over = q - threshold;
  const fund = founderMods(s).fundraise * modifier(s, 'fundraise') * T.weatherFundraise[s.weather];
  let pre: number;
  if (round === 'down-round') pre = s.valuation * T.downRoundFactor * (0.85 + 0.3 * clamp(q, 0, 1));
  else if (round === 'bridge') pre = Math.max(s.valuation, 2_500_000) * 0.8 * fund;
  else pre = T.roundBasePre[round] * clamp(0.7 + 2 * over, 0.6, 1.8) * fund * (0.8 + s.traction / 1500);
  const maxD = T.roundMaxDilution[round];
  const minD = T.roundMinDilution[round];
  const d = maxD - (maxD - minD) * clamp(over / 0.3, 0, 1);
  const wanted = (pre * d) / (100 - d);
  const burn = weeklyCosts(s).total;
  const weeks = round === 'bridge' ? T.bridgeWeeks * 2 : T.weeksOfBurnCap;
  const cap = Math.max(T.minCheck[round], weeks * burn);
  const amount = Math.round(Math.min(wanted, cap) / 1000) * 1000;
  const capped = wanted > cap;
  const dilution = Math.round(((amount / (pre + amount)) * 100) * 100) / 100;
  return { amount, preMoney: Math.round(pre), dilution, capped };
}

/** How good the enterprise sales call was, 0..~1. */
export function enterpriseQuality(s: GameState, performance: number): number {
  const mods = founderMods(s);
  const weatherAdj = s.weather === 'bull-run' ? 0.04 : s.weather === 'funding-winter' ? -0.05 : s.weather === 'rough' ? -0.02 : 0;
  return (
    0.38 * performance +
    0.24 * (bestSkill(s, 'sales') / 5) +
    0.12 * (s.product / 100) +
    0.1 * (s.reputation / 100) +
    0.1 * (network(s) / 5) +
    mods.pitchBonus +
    mods.enterpriseBonus +
    weatherAdj +
    jitter(s)
  );
}

/**
 * Resolve a pitch. `performance` (0..1) comes from the mini-game; the engine combines it with skills,
 * product, traction, weather and capacity limits. Costs marketing budget and a week. An investor pitch that
 * succeeds opens an offer (phase 'offer'); an enterprise pitch pays off at once. Returns false if not allowed.
 */
export function runPitch(s: GameState, kind: PitchKind, performance: number, round: RoundKind | undefined, log: Log): { ok: boolean; reason?: string } {
  let chosen = round;
  if (kind === 'investor' && !chosen) chosen = availableRounds(s)[0];
  const can = canPitch(s, kind, chosen);
  if (!can.ok) return can;
  const perf = clamp(performance, 0, 1);
  s.supplies.marketing -= T.pitchMarketingCost;
  s.lastPitch[kind] = s.week;
  tickWeek(s, 'activity', log);
  if (s.result || s.offer) return { ok: true };

  if (kind === 'investor') {
    const r = chosen!;
    const q = investorQuality(s, r, perf);
    const terms = roundTerms(s, r, q);
    if (!terms) {
      failPitch(s, true);
      log.push({ type: 'pitch', kind, outcome: 'pass', quality: q, capped: false });
      return { ok: true };
    }
    s.offer = { kind: 'term-sheet', round: r, amount: terms.amount, preMoney: terms.preMoney, dilution: terms.dilution, negotiated: false, forced: false };
    log.push({ type: 'pitch', kind, outcome: 'term-sheet', quality: q, capped: terms.capped });
    return { ok: true };
  }

  const q = enterpriseQuality(s, perf);
  if (q >= T.enterpriseContract) {
    if (s.contracts + 1 > deliveryCapacity(s)) {
      // The committee says yes but the team cannot deliver another contract: it becomes a pilot.
      s.cash += T.pilotCash;
      s.reputation = clamp(s.reputation + T.pilotReputation, 0, 100);
      log.push({ type: 'pitch', kind, outcome: 'pilot', quality: q, capped: true });
      return { ok: true };
    }
    s.contracts += 1;
    s.contractRevenue += Math.round(T.enterpriseWeeklyRevenue * (0.8 + 0.6 * clamp(q, 0, 1)) * founderMods(s).pricing);
    s.reputation = clamp(s.reputation + 4, 0, 100);
    log.push({ type: 'pitch', kind, outcome: 'contract', quality: q, capped: false });
  } else if (q >= T.enterprisePilot) {
    s.cash += T.pilotCash;
    s.reputation = clamp(s.reputation + T.pilotReputation, 0, 100);
    log.push({ type: 'pitch', kind, outcome: 'pilot', quality: q, capped: false });
  } else {
    failPitch(s);
    log.push({ type: 'pitch', kind, outcome: 'stall', quality: q, capped: false });
  }
  return { ok: true };
}

function failPitch(s: GameState, investor = false): void {
  if (investor) s.modifiers.push({ key: 'fundraise', amount: -T.pitchFatigue, until: s.week + T.pitchFatigueWeeks });
  for (const p of s.team) if (p.active) p.morale = clamp(p.morale + T.pitchFailMorale, 0, 100);
  s.reputation = clamp(s.reputation + T.pitchFailReputation, 0, 100);
}

/** Accept the open offer: cash in and dilution for a term sheet, the end of the run for an acquisition. */
export function acceptOffer(s: GameState, log: Log): boolean {
  const o = s.offer;
  if (!o) return false;
  s.offer = null;
  if (o.kind === 'acquisition') {
    endRun(s, 'acquisition', 'offer-accepted', log, o.amount);
    return true;
  }
  const round = o.round!;
  s.cash += o.amount;
  dilute(s, o.dilution);
  s.capTable.investors += o.dilution;
  s.valuation = o.preMoney + o.amount;
  s.rounds.push({ kind: round, week: s.week, amount: o.amount, preMoney: o.preMoney, postMoney: s.valuation, dilution: o.dilution });
  if (round === 'bridge') s.bridgesUsed += 1;
  for (const p of s.team) {
    if (!p.active) continue;
    let m = 4;
    if (round === 'down-round') m = T.downRoundMorale;
    if (round === 'bridge') m = T.bridgeMorale;
    p.morale = clamp(p.morale + m, 0, 100);
  }
  if (round === 'down-round') s.reputation = clamp(s.reputation + T.downRoundReputation, 0, 100);
  else if (round === 'seed' || round === 'series-a') s.reputation = clamp(s.reputation + 3, 0, 100);
  if (round === 'seed') s.hiringOpen = true;
  log.push({ type: 'round-closed', round, amount: o.amount, preMoney: o.preMoney, dilution: o.dilution });
  return true;
}

/** Decline the open offer. Declining a forced emergency bridge closes the company. */
export function declineOffer(s: GameState, log: Log): boolean {
  const o = s.offer;
  if (!o) return false;
  if (o.forced) {
    endRun(s, 'shutdown', 'out-of-cash', log);
    return true;
  }
  s.offer = null;
  return true;
}

/** Push back once on the open offer: better terms if it works, worse (or withdrawn) if not. */
export function negotiate(s: GameState, log: Log): boolean {
  const o = s.offer;
  if (!o || o.negotiated) return false;
  o.negotiated = true;
  const skill = (bestSkill(s, 'sales') + bestSkill(s, 'financeOps')) / 10;
  const p = clamp(T.negotiateBase + 0.3 * skill, 0.1, 0.85);
  const win = nextFloat(s) < p;
  if (win) {
    scaleOffer(o, 1 + T.negotiateUp);
  } else if (chance(s, T.negotiateWithdraw)) {
    s.offer = null;
    log.push({ type: 'offer-changed', accepted: false, amount: 0 });
    return true;
  } else {
    scaleOffer(o, 1 - T.negotiateDown);
  }
  log.push({ type: 'offer-changed', accepted: true, amount: o.amount });
  return true;
}

function scaleOffer(o: NonNullable<GameState['offer']>, f: number): void {
  if (o.kind === 'acquisition') {
    o.amount = Math.round(o.amount * f);
    return;
  }
  // A better valuation means the same cheque costs less equity.
  o.preMoney = Math.round(o.preMoney * f);
  o.dilution = Math.round(((o.amount / (o.preMoney + o.amount)) * 100) * 100) / 100;
}

/** Re-export used by bots to see if cash is critically low. */
export function runwayOf(s: GameState): number {
  return moneyOf(s).runwayWeeks;
}
