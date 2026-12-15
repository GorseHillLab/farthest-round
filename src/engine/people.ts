/** People: equity, departures (and counter-offers), hiring. All functions mutate the draft state they are given. */
import { FIRST_NAMES, HIRE_TEMPLATES, LAST_NAMES } from '../content/store';
import { endRun } from './exits';
import {
  activePeople,
  avgMorale,
  clamp,
  founderMods,
  hireChance,
  hireFee,
  lead,
  modifier,
  staffCount,
} from './helpers';
import { chance, nextFloat, pick, weightedIndex } from './rng';
import { T } from './tuning';
import type {
  DepartureReason,
  HireKind,
  LogEntry,
  Person,
  PendingDeparture,
  GameState,
} from './types';

type Log = LogEntry[];

/** Dilute everyone (people, investors, others) by `percent`; the caller gives the freed percent to the recipient. */
export function dilute(s: GameState, percent: number): void {
  const f = 1 - percent / 100;
  for (const p of s.team) if (p.active) p.equity *= f;
  s.capTable.investors *= f;
  s.capTable.others *= f;
}

/** Remove a person for a reason: equity is split between the leaver (kept as "others") and the team. */
export function removePerson(s: GameState, p: Person, reason: DepartureReason, log: Log): void {
  p.active = false;
  const kept = p.equity * T.leaverKeeps;
  const freed = p.equity - kept;
  s.capTable.others += kept;
  p.equity = 0;
  const rest = activePeople(s);
  const total = rest.reduce((a, x) => a + x.equity, 0);
  if (total > 0) for (const x of rest) x.equity += (freed * x.equity) / total;
  else s.capTable.investors += freed;
  s.departures.push({ week: s.week, name: p.name, reason, role: p.role });
  log.push({ type: 'departed', personId: p.id, name: p.name, reason });
  if (p.id === lead(s).id) {
    endRun(s, 'shutdown', reason === 'burnout' ? 'founder-burnout' : 'founder-left', log);
    return;
  }
  const others = activePeople(s).filter((x) => x.id !== lead(s).id).length + staffCount(s);
  if (s.startingCofounders > 0 && others === 0) endRun(s, 'shutdown', 'no-team', log);
}

/** Weekly risk of each reason for a person, as probabilities. */
export function departureRisks(s: GameState, p: Person): Record<Exclude<DepartureReason, 'burnout'>, number> {
  const mods = founderMods(s);
  const shortfall = Math.max(0, T.perkNeed - s.perkEffect);
  const moraleFactor = 1 + Math.max(0, 50 - p.morale) * T.moraleRiskScale;
  const isEngineer = p.skills.engineering >= 4;
  // A crew that is well looked after and in good heart is far less tempted to leave.
  const content = p.morale >= T.contentMorale && shortfall <= 0 ? T.contentRiskMult : 1;
  let big = T.bigCoBase * moraleFactor * (1 + shortfall * 0.08);
  if (isEngineer) big *= T.bigCoEngineer;
  if (s.weather === 'funding-winter') big *= T.bigCoWinter;
  if (s.weather === 'rough') big *= T.bigCoRough;
  if (p.traits.includes('big-company-alumnus')) big *= T.bigCoAlumnus;
  big *= content * mods.poach * modifier(s, 'poach');
  if (p.traits.includes('loyal')) big *= 0.5;

  let poach = T.poachBase * moraleFactor * (1 + shortfall * T.poachShortfall);
  if (p.equity < T.lowEquityBelow) poach *= T.poachLowEquity;
  if (p.traits.includes('star')) poach *= T.poachStar;
  if (p.traits.includes('restless')) poach *= 1.5;
  if (s.flags.includes('competitor-raised')) poach *= T.poachCompetitorRaised;
  poach *= content * mods.poach * modifier(s, 'poach');
  if (p.traits.includes('loyal')) poach *= 0.5;

  const isCofounder = p.role === 'cofounder';
  const breakup = isCofounder && p.friction > T.breakupFrom ? (p.friction - T.breakupFrom) * T.breakupPerPoint : 0;
  const visa = T.visaBase * (p.traits.includes('visa') ? T.visaTrait * mods.visaRisk : 1);
  return { 'big-company': big, poached: poach, 'founder-breakup': breakup, 'visa-personal': visa };
}

/** Counter-offer prices for a person. */
export function counterPrices(p: Person): { cashOffer: number; equityOffer: number } {
  return { cashOffer: Math.round(p.salary * T.counterCashWeeks), equityOffer: T.counterEquity };
}

/** Roll the week's departures. A burned-out person goes at once; others may give a warning with a counter-offer chance. */
export function rollDepartures(s: GameState, log: Log): void {
  const leadId = lead(s).id;
  for (const p of s.team) {
    if (!p.active || s.result) continue;
    if (p.morale <= T.burnoutAt) {
      removePerson(s, p, 'burnout', log);
      continue;
    }
    if (p.id === leadId) continue;
    const risks = departureRisks(s, p);
    const entries = Object.entries(risks) as [Exclude<DepartureReason, 'burnout'>, number][];
    const total = entries.reduce((a, [, v]) => a + v, 0);
    const r = nextFloat(s);
    if (r >= total) continue;
    const idx = weightedIndex(s, entries.map(([, v]) => v));
    const reason = entries[idx][0];
    const lured = reason === 'big-company' || reason === 'poached';
    if (lured && (s.week < T.departureGraceWeeks || (p.settledUntil !== undefined && p.settledUntil > s.week))) continue;
    if (lured) {
      const d: PendingDeparture = { personId: p.id, reason, ...counterPrices(p) };
      s.queue.push({ type: 'departure', departure: d });
      log.push({ type: 'departure-warning', personId: p.id, reason });
    } else {
      removePerson(s, p, reason, log);
    }
  }
  rollStaffAttrition(s, log);
}

function rollStaffAttrition(s: GameState, log: Log): void {
  const n = staffCount(s);
  if (n === 0 || s.result) return;
  const m = avgMorale(s);
  const moraleFactor = 1 + Math.max(0, 50 - m) * T.moraleRiskScale;
  const winter = s.weather === 'funding-winter' ? T.bigCoWinter : 1;
  const shortfall = Math.max(0, T.perkNeed - s.perkEffect);
  const content = m >= T.contentMorale && shortfall <= 0 ? T.contentRiskMult : 1;
  const p = n * T.staffRiskPerHead * moraleFactor * winter * content * (1 + shortfall * 0.1);
  if (!chance(s, p)) return;
  const kinds = (Object.keys(s.staff) as HireKind[]).filter((k) => s.staff[k] > 0);
  const kind = pick(s, kinds);
  s.staff[kind] -= 1;
  const reasons: DepartureReason[] = ['big-company', 'poached', 'burnout', 'visa-personal'];
  const reason = reasons[weightedIndex(s, [3, 3, m < 40 ? 3 : 0.5, 1])];
  s.departures.push({ week: s.week, name: `a ${kind}`, reason, role: 'staff' });
  log.push({ type: 'departed', personId: null, name: `a ${kind}`, reason });
}

/** Resolve a pending departure with the player's counter-offer choice. */
export function resolveCounterOffer(s: GameState, offer: 'cash' | 'equity' | 'none', log: Log): boolean {
  const d = s.departure;
  if (!d) return false;
  const p = s.team.find((x) => x.id === d.personId);
  s.departure = null;
  if (!p || !p.active) return true;
  if (offer === 'none') {
    removePerson(s, p, d.reason, log);
    return true;
  }
  let cost = 0;
  let base: number;
  if (offer === 'cash') {
    if (s.cash < d.cashOffer) {
      s.departure = d;
      return false;
    }
    cost = d.cashOffer;
    s.cash -= cost;
    base = T.counterCashChance;
  } else {
    base = T.counterEquityChance;
  }
  const win = clamp(base + (p.morale - 50) * T.counterMoraleBonus, 0.1, 0.9);
  const success = chance(s, win);
  if (offer === 'equity') {
    dilute(s, d.equityOffer);
    p.equity += d.equityOffer;
  }
  log.push({ type: 'counter-offer', personId: p.id, offer, success, cost });
  if (success) {
    p.morale = clamp(p.morale + 15, 0, 100);
    p.settledUntil = s.week + 20;
  } else {
    removePerson(s, p, d.reason, log);
  }
  return true;
}

function personName(s: GameState): string {
  return `${pick(s, FIRST_NAMES)} ${pick(s, LAST_NAMES)}`;
}

/** Try to hire. Pays the fee, then rolls acceptance. Returns false if the action is not allowed (no change made). */
export function hire(s: GameState, kind: HireKind, source: 'open' | 'board' | 'crowd', log: Log): { ok: boolean; reason?: string } {
  if (!s.hiringOpen) return { ok: false, reason: 'hiring-closed' };
  if (source === 'board' && !(s.stop && s.stop.used.includes('talent-board'))) return { ok: false, reason: 'no-talent-board' };
  if (source === 'crowd' && !(s.stop && s.stop.used.includes('crowd-hire'))) return { ok: false, reason: 'no-crowd' };
  const fee = hireFee(s, kind, source);
  if (s.cash < fee) return { ok: false, reason: 'cash' };
  if (!chance(s, hireChance(s, source))) {
    const lost = Math.round(fee * T.hireFailFeeShare);
    s.cash -= lost;
    log.push({ type: 'hire-failed', kind, fee: lost });
    return { ok: true };
  }
  s.cash -= fee;
  const t = HIRE_TEMPLATES.find((x) => x.kind === kind)!;
  dilute(s, t.grant);
  if (activePeople(s).length < T.namedSlots) {
    const skills = { ...t.skills };
    const traits: Person['traits'] = [];
    if (chance(s, 0.08)) traits.push('star');
    if (chance(s, 0.12)) traits.push('restless');
    if (chance(s, 0.1)) traits.push('loyal');
    if (chance(s, 0.15)) traits.push('big-company-alumnus');
    const person: Person = {
      id: s.nextPersonId++,
      name: personName(s),
      role: 'hire',
      hireKind: kind,
      title: t.title,
      skills,
      morale: Math.round(avgMorale(s)) || T.startMorale,
      equity: t.grant,
      friction: 0,
      traits,
      salary: t.salary,
      joined: s.week,
      active: true,
    };
    s.team.push(person);
    log.push({ type: 'hired', personId: person.id, kind, fee });
  } else {
    s.staff[kind] += 1;
    s.capTable.others += t.grant;
    log.push({ type: 'hired', personId: null, kind, fee });
  }
  return { ok: true };
}

/** Pick someone for an effect that makes a person leave. */
export function pickLeaver(s: GameState, reason: DepartureReason): Person | undefined {
  const leadId = lead(s).id;
  const cands = activePeople(s).filter((p) => p.id !== leadId);
  if (cands.length === 0) return undefined;
  if (reason === 'founder-breakup') {
    const co = cands.filter((p) => p.role === 'cofounder');
    if (co.length === 0) return undefined;
    return co.reduce((a, b) => (b.friction > a.friction ? b : a));
  }
  return pick(s, cands);
}
