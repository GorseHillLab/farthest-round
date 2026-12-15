/** The trail: the weekly tick, arrivals, rivers, forts and forks. Functions mutate the draft state they are given. */
import { ADVICE } from '../content/advice';
import { LANDMARK_BY_ID } from '../content/landmarks';
import { applyEffects, queueEvent, rollEvent } from './effects';
import { endRun, resolveEnd, resolveRamen, exitValue } from './exits';
import {
  activePeople,
  avgMorale,
  bestSkill,
  calendar,
  clamp,
  coverage,
  deliveryCapacity,
  founderMods,
  headcount,
  modifier,
  moneyOf,
  moraleModifier,
  nextLandmark,
  weeklyCosts,
  weeklyRevenue,
} from './helpers';
import { dilute, rollDepartures } from './people';
import { chance, nextFloat, weightedIndex } from './rng';
import { T } from './tuning';
import type {
  FortOption,
  GameState,
  Landmark,
  LogEntry,
  Phase,
  RiverMethod,
  TickMode,
  Weather,
} from './types';
import { perkScore } from './helpers';

type Log = LogEntry[];

/** Traction points the team would gain this week in a mode. */
export function tractionGain(s: GameState, mode: TickMode): number {
  if (mode === 'rest' || mode === 'wait') return 0;
  const mods = founderMods(s);
  const skillF = 1 - T.coverageWeight + T.coverageWeight * coverage(s) * 2;
  const headF = Math.pow(Math.max(1, headcount(s)), T.headcountExponent);
  const prodF = T.productFloor + (T.productSpan * s.product) / 100;
  const debtF = Math.max(0.4, 1 - T.debtDrag * s.techDebt);
  const moraleF = T.moraleFloor + ((1 - T.moraleFloor) * avgMorale(s)) / 100;
  const equipF = s.supplies.equipment < T.brokenEquipment ? T.brokenEquipmentMult : 1;
  const techF = bestSkill(s, 'engineering') < T.needsTechBelow ? mods.needsTech : 1;
  const dragF = 1 / (1 + s.traction / T.tractionDragScale);
  const soloF = headcount(s) <= 1 ? T.soloTractionMult : 1;
  const wordF = 1 + Math.min(s.customers, T.wordOfMouthCap) / T.wordOfMouthScale;
  let g =
    T.baseTraction * T.pace[s.pace] * skillF * headF * prodF * debtF * moraleF * equipF * T.weatherTraction[s.weather] * techF * dragF * soloF * wordF * modifier(s, 'traction');
  if (mode === 'activity') g *= T.activityTractionMult;
  return g;
}

/** Re-roll the market weather from the transition table, biased by the season. */
export function rerollWeather(s: GameState, log: Log): void {
  const row = T.weatherNext[s.weather];
  const keys = Object.keys(row) as Weather[];
  const bias = T.seasonBias[calendar(s.week).quarter - 1];
  const weights = keys.map((k) => row[k] * (k === 'bull-run' || k === 'steady' ? bias : 1));
  const next = keys[weightedIndex(s, weights)];
  if (next !== s.weather) {
    log.push({ type: 'weather', from: s.weather, to: next });
    s.weather = next;
  }
}

/** Advance the world by one week: money, people, product, customers, weather. No departures or events. */
export function tickWeek(s: GameState, mode: TickMode, log: Log): void {
  if (s.result) return;
  const mods = founderMods(s);
  const costs = weeklyCosts(s);
  const revenue = weeklyRevenue(s);
  const runwayBefore = moneyOf(s).runwayWeeks;

  // money
  s.cash += revenue - costs.total;
  s.stats.burned += Math.max(0, costs.total - revenue);
  s.stats.perkSpend += costs.perks;
  if ((mode === 'travel' || mode === 'activity') && s.pace !== 'sustainable') {
    s.stats.crunchWeeks += 1;
    if (s.pace === 'death-march') s.stats.deathMarchWeeks += 1;
  }
  s.supplies.cloud = Math.max(0, s.supplies.cloud - costs.serversCovered);
  s.supplies.equipment = Math.max(0, s.supplies.equipment - T.equipmentDecay);
  if (s.techDebt > 0 && s.supplies.repair > 0) {
    const spend = Math.min(s.supplies.repair, T.repairAutoSpend);
    s.supplies.repair -= spend;
    s.techDebt = Math.max(0, s.techDebt - spend * T.repairDebtPerDollar);
  }

  // traction
  const next = nextLandmark(s);
  let gain = tractionGain(s, mode);
  if (mode === 'travel' && next && s.traction + gain > next.at) gain = Math.max(0, next.at - s.traction);
  s.traction += gain;

  // product and debt
  const skillMix = (0.5 * bestSkill(s, 'engineering') + 0.25 * bestSkill(s, 'product') + 0.25 * bestSkill(s, 'designCraft')) / 5;
  const paceQ = s.pace === 'sustainable' ? 1 : s.pace === 'crunch' ? 1.15 : 1.25;
  if (mode === 'travel' || mode === 'activity') {
    s.product += T.productGainBase * mods.shipSpeed * (0.3 + skillMix) * paceQ * (1 - s.product / 105);
    s.techDebt += T.paceDebt[s.pace];
  } else if (mode === 'rest') {
    s.techDebt -= T.restDebtRelief;
  }
  s.product -= s.techDebt * T.productDecayPerDebt;
  const overload = s.contracts > deliveryCapacity(s);
  if (overload) s.product -= 0.5;
  s.product = clamp(s.product, 0, 100);
  s.techDebt = clamp(s.techDebt, 0, 100);

  // customers
  if (s.flags.includes(T.revenueFlag)) {
    const grow = gain * T.customersPerTraction * (0.4 + s.product / 100) * mods.customerGrowth;
    const churn = s.customers * T.customerChurn * (1.4 - s.product / 100);
    s.customers = Math.max(0, s.customers + grow - churn);
  }

  // people
  const stress = runwayBefore < T.lowRunwayStress;
  const paceKey = mode === 'travel' || mode === 'activity' ? s.pace : 'sustainable';
  const people = activePeople(s);
  const founderEq = people.filter((p) => p.role !== 'hire');
  const meanEq = founderEq.length ? founderEq.reduce((a, p) => a + p.equity, 0) / founderEq.length : 0;
  const hasOffsites = s.perks.includes('offsites');
  for (const p of people) {
    let d = T.paceMorale[paceKey] + T.burnMorale[s.burn] + (s.perkEffect - T.perkNeed) * T.perkMoraleScale;
    if (stress) d += T.stressMorale;
    if (overload) d += T.overloadMorale;
    if (s.supplies.equipment < T.brokenEquipment) d -= 0.5;
    d += (T.baselineMorale - p.morale) * T.baselinePull + moraleModifier(s);
    if (d < 0) d *= mods.moraleResilience;
    if (mode === 'rest') d += T.restMorale;
    p.morale = clamp(p.morale + d, 0, 100);

    let f = -T.frictionDecay;
    if (paceKey !== 'sustainable') f += T.frictionCrunch;
    if (stress) f += T.frictionCash;
    if (p.role !== 'hire') f += Math.abs(p.equity - meanEq) * T.frictionPerEquityGap;
    if (hasOffsites) f += T.offsiteFriction;
    p.friction = clamp(p.friction + f, 0, 100);
  }
  const target = perkScore(s.perks);
  s.perkEffect += (target - s.perkEffect) * T.perkResponse;

  if (mode === 'rest') s.rested += 1;

  // calendar and weather
  if (s.week % T.weatherEvery === T.weatherEvery - 1) rerollWeather(s, log);
  s.week += 1;
  s.modifiers = s.modifiers.filter((m) => m.until >= s.week);

  log.push({ type: 'week', week: s.week, mode, tractionGain: gain, revenue, costs: costs.total, cash: s.cash });
  if (s.cash <= 0) cashRunsOut(s, log);
}

/** Out of cash: an emergency bridge from friends and insiders is offered, if any are left; otherwise the company closes. */
export function cashRunsOut(s: GameState, log: Log): void {
  if (s.result || s.offer) return;
  if (s.bridgesUsed >= T.maxBridges || s.rounds.length === 0) {
    endRun(s, 'shutdown', 'out-of-cash', log);
    return;
  }
  const amount = Math.round(weeklyCosts(s).total * T.bridgeWeeks);
  const d = T.bridgeDilution[s.bridgesUsed];
  s.offer = {
    kind: 'term-sheet',
    round: 'bridge',
    amount,
    preMoney: Math.round((amount * (100 - d)) / d),
    dilution: d,
    negotiated: true,
    forced: true,
  };
}

/** One week of play with departures and events: what `travel`, `rest` and the like call. */
export function weekFlow(s: GameState, mode: TickMode, log: Log): void {
  tickWeek(s, mode, log);
  if (s.result || s.offer) return;
  rollDepartures(s, log);
  if (s.result) return;
  if (s.queue.every((q) => q.type !== 'event')) rollEvent(s);
}

export function phaseForStop(l: Landmark): Phase {
  return l.kind === 'river' ? 'river' : l.kind === 'fork' ? 'fork' : 'landmark';
}

/** Arrive at a landmark: apply its unlocks, draw prices, open its screen. */
export function arrive(s: GameState, l: Landmark, log: Log): void {
  s.visited.push(l.id);
  s.priceIndex = T.priceIndexRange[0] + nextFloat(s) * (T.priceIndexRange[1] - T.priceIndexRange[0]);
  s.priceIndex = Math.round(s.priceIndex * 100) / 100;
  log.push({ type: 'arrived', landmarkId: l.id });
  applyEffects(s, l.onArrive, log);
  if (s.result) return;
  if (l.kind === 'end') {
    resolveEnd(s, log);
    return;
  }
  s.stop = { landmarkId: l.id, used: [], advised: false };
  if (l.kind === 'river') s.river = { landmarkId: l.id, waited: 0 };
  if (l.forceEvent) queueEvent(s, l.forceEvent);
}

/**
 * Decide what the player sees next: an open offer, then queued departures and events, then an arrival
 * at the next landmark, then the stop they are at or the status screen. Call after every action.
 */
export function settle(s: GameState, log: Log): void {
  for (let guard = 0; guard < 20; guard++) {
    if (s.result || s.phase === 'store') return;
    if (s.week >= T.maxWeeks) {
      endRun(s, 'zombie', 'out-of-time', log);
      return;
    }
    if (s.offer) {
      s.phase = 'offer';
      return;
    }
    if (s.event) {
      s.phase = 'event';
      return;
    }
    if (s.departure) {
      s.phase = 'departure';
      return;
    }
    const q = s.queue.shift();
    if (q) {
      if (q.type === 'event') s.event = { id: q.id };
      else s.departure = q.departure;
      continue;
    }
    if (!s.stop) {
      const n = nextLandmark(s);
      if (n && s.traction >= n.at) {
        arrive(s, n, log);
        continue;
      }
    }
    s.phase = s.stop ? phaseForStop(LANDMARK_BY_ID[s.stop.landmarkId]) : 'trail';
    return;
  }
}

// ------------------------------------------------------------------ rivers

export interface RiverOption {
  method: RiverMethod;
  /** Dollars it costs now. */
  cost: number;
  /** Chance the crossing fails (0..1). `wait` has none: it costs a week. */
  failChance: number;
  affordable: boolean;
}

function riverLandmark(s: GameState): Landmark | undefined {
  return s.river ? LANDMARK_BY_ID[s.river.landmarkId] : undefined;
}

/** The four options at the current river with their cost and failure chance. */
export function riverOptions(s: GameState): RiverOption[] {
  const l = riverLandmark(s);
  if (!l || !l.river) return [];
  const r = l.river;
  const skill = bestSkill(s, r.skill);
  const w = T.riverWeather[s.weather];
  const waited = s.river?.waited ?? 0;
  const rich = s.cash > r.vendorCost * 3 ? T.riverCashHelp : 0;
  const diy = clamp(r.difficulty + w - skill * T.riverSkillStep - waited * T.riverWaitEasing - rich, T.riverMinFail, 0.95);
  const hackCost = Math.round(r.vendorCost * 0.15);
  const hack = clamp(T.riverHackFail + w * 0.5 - skill * T.riverHackSkillStep - waited * T.riverWaitEasing * 0.5, T.riverMinFail, 0.9);
  const vendor = clamp(T.riverVendorFail + w * 0.1, 0.01, 0.3);
  return [
    { method: 'diy', cost: 0, failChance: diy, affordable: true },
    { method: 'hack', cost: hackCost, failChance: hack, affordable: s.cash >= hackCost },
    { method: 'vendor', cost: r.vendorCost, failChance: vendor, affordable: s.cash >= r.vendorCost },
    { method: 'wait', cost: 0, failChance: 0, affordable: true },
  ];
}

/** Cross (or wait at) the river. Returns false if not allowed. */
export function crossRiver(s: GameState, method: RiverMethod, log: Log): boolean {
  const l = riverLandmark(s);
  if (!l || !l.river || !s.river) return false;
  if (method === 'wait') {
    tickWeek(s, 'wait', log);
    if (s.result) return true;
    s.river.waited += 1;
    if (chance(s, 0.4)) rerollWeather(s, log);
    return true;
  }
  const opt = riverOptions(s).find((o) => o.method === method)!;
  if (!opt.affordable) return false;
  s.cash -= opt.cost;
  if (method === 'hack') s.techDebt = clamp(s.techDebt + l.river.hackDebt, 0, 100);
  const success = !chance(s, opt.failChance);
  log.push({ type: 'river', landmarkId: l.id, method, success, chance: opt.failChance, cost: opt.cost });
  if (!success) {
    const f = l.river.failure;
    s.cash -= f.cashLoss;
    for (const p of activePeople(s)) p.morale = clamp(p.morale - f.morale * founderMods(s).moraleResilience, 0, 100);
    s.traction = Math.max(0, s.traction - f.tractionLoss);
    for (let i = 0; i < f.weeksLost && !s.result && !s.offer; i++) tickWeek(s, 'wait', log);
    if (s.cash <= 0 && !s.result) cashRunsOut(s, log);
  }
  s.river = null;
  s.stop = null;
  return true;
}

// ------------------------------------------------------------------ forts

const FORT_STOP: Record<FortOption, string> = {
  'accelerator-deal': 'fort-accelerator',
  mentors: 'fort-accelerator',
  practice: 'fort-accelerator',
  'cheap-desk': 'fort-coworking',
  'talent-board': 'fort-coworking',
  chat: 'fort-coworking',
  booth: 'fort-conference',
  introductions: 'fort-conference',
  'crowd-hire': 'fort-conference',
};

/** Fort options available at the current stop, not yet used. */
export function fortOptions(s: GameState): FortOption[] {
  if (!s.stop) return [];
  const l = LANDMARK_BY_ID[s.stop.landmarkId];
  const used = s.stop.used;
  return (Object.keys(FORT_STOP) as FortOption[]).filter(
    (o) => FORT_STOP[o] === l.kind && !used.includes(o) && !(o === 'accelerator-deal' && s.flags.includes('accelerator-done')),
  );
}

/** Use a fort option. Returns false if not allowed. */
export function fortAction(s: GameState, option: FortOption, log: Log): boolean {
  if (!fortOptions(s).includes(option)) return false;
  const stop = s.stop!;
  switch (option) {
    case 'accelerator-deal':
      s.cash += T.acceleratorCash;
      dilute(s, T.acceleratorEquity);
      s.capTable.investors += T.acceleratorEquity;
      s.reputation = clamp(s.reputation + T.acceleratorReputation, 0, 100);
      s.modifiers.push({ key: 'traction', amount: T.acceleratorTractionDrag, until: s.week + T.acceleratorWeeks });
      s.flags.push('accelerator-done');
      break;
    case 'mentors':
      s.networkBoost = Math.min(3, s.networkBoost + T.mentorNetwork);
      break;
    case 'practice':
      s.modifiers.push({ key: 'fundraise', amount: T.practiceFundraise, until: s.week + T.practiceWeeks });
      tickWeek(s, 'activity', log);
      break;
    case 'cheap-desk':
      if (s.cash < T.cheapDeskCost) return false;
      s.cash -= T.cheapDeskCost;
      s.coworkDesk = true;
      break;
    case 'talent-board':
    case 'crowd-hire':
      break;
    case 'chat': {
      const lead = chance(s, T.chatLeadChance);
      if (lead) {
        if (s.flags.includes(T.revenueFlag)) s.customers += T.chatCustomers;
        s.reputation = clamp(s.reputation + 2, 0, 100);
      } else {
        const lines = ADVICE['fort-coworking'] ?? [];
        const i = Math.floor(nextFloat(s) * lines.length);
        log.push({ type: 'advice', fort: 'fort-coworking', index: i, text: lines[i] ?? '' });
      }
      log.push({ type: 'fort', option, success: lead });
      stop.used.push(option);
      return true;
    }
    case 'booth': {
      const cost = T.boothCost;
      const fromMarketing = Math.min(s.supplies.marketing, cost);
      if (s.cash + fromMarketing < cost) return false;
      s.supplies.marketing -= fromMarketing;
      s.cash -= cost - fromMarketing;
      if (s.flags.includes(T.revenueFlag)) s.customers += T.boothCustomers * founderMods(s).customerGrowth;
      s.reputation = clamp(s.reputation + T.boothReputation, 0, 100);
      tickWeek(s, 'activity', log);
      break;
    }
    case 'introductions':
      if (s.cash < T.introCost) return false;
      s.cash -= T.introCost;
      s.networkBoost = Math.min(3, s.networkBoost + T.introNetwork);
      s.modifiers.push({ key: 'fundraise', amount: T.introFundraise, until: s.week + T.introWeeks });
      break;
  }
  stop.used.push(option);
  log.push({ type: 'fort', option, success: true });
  return true;
}

/** A line of mentor advice for the current stop (once per stop). */
export function adviceAction(s: GameState, log: Log): boolean {
  if (!s.stop || s.stop.advised) return false;
  const l = LANDMARK_BY_ID[s.stop.landmarkId];
  const pool = ADVICE[l.kind] ?? Object.values(ADVICE).flat();
  const i = Math.floor(nextFloat(s) * pool.length);
  s.stop.advised = true;
  log.push({ type: 'advice', fort: l.kind, index: i, text: pool[i] ?? '' });
  return true;
}

// ------------------------------------------------------------------ forks

/** Choose a route at a fork. Returns false if not allowed. */
export function chooseForkOption(s: GameState, id: string, log: Log): boolean {
  if (!s.stop) return false;
  const l = LANDMARK_BY_ID[s.stop.landmarkId];
  const o = l.fork?.find((x) => x.id === id);
  if (!o) return false;
  log.push({ type: 'fork', option: id });
  if (o.exit === 'acquisition') {
    s.offer = { kind: 'acquisition', amount: exitValue(s, 'acquisition'), preMoney: 0, dilution: 0, negotiated: false, forced: false };
    return true;
  }
  if (o.exit === 'ramen') {
    resolveRamen(s, log);
    return true;
  }
  if (o.route) s.route = o.route;
  applyEffects(s, o.effects, log);
  s.stop = null;
  return true;
}

