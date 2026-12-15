/** Read-only selectors over GameState: the screens and bots call these to show and decide. No state is changed here. */
import { BACKGROUND_BY_ID } from '../content/backgrounds';
import { LANDMARKS } from '../content/landmarks';
import { PERK_BY_ID } from '../content/perks';
import { HIRE_TEMPLATES } from '../content/store';
import { T } from './tuning';
import type {
  BackgroundMods,
  Condition,
  GameState,
  HealthWord,
  HireKind,
  Landmark,
  Money,
  ModifierKey,
  Person,
  PerkId,
  PitchKind,
  RoundKind,
  SkillId,
  Skills,
  StatKey,
} from './types';
import { SKILL_IDS } from './types';

export const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

/** People still on the team. */
export function activePeople(s: GameState): Person[] {
  return s.team.filter((p) => p.active);
}

/** The player's own character (founder #1). */
export function lead(s: GameState): Person {
  return s.team[0];
}

/** Total people: named plus abstract headcount. */
export function headcount(s: GameState): number {
  return activePeople(s).length + staffCount(s);
}

export function staffCount(s: GameState): number {
  return s.staff.engineer + s.staff.designer + s.staff.salesperson + s.staff.generalist;
}

const STAFF_SKILL: Record<HireKind, SkillId> = {
  engineer: 'engineering',
  designer: 'designCraft',
  salesperson: 'sales',
  generalist: 'financeOps',
};

/** The team's best value in a skill, lifted a little by abstract staff, capped at 5. */
export function bestSkill(s: GameState, skill: SkillId): number {
  let best = 0;
  for (const p of s.team) if (p.active) best = Math.max(best, p.skills[skill]);
  for (const k of Object.keys(STAFF_SKILL) as HireKind[]) {
    if (STAFF_SKILL[k] === skill) best += T.staffCoverage * s.staff[k];
  }
  return Math.min(5, best);
}

/** Best of each skill across the team: the skill grid the screens show. */
export function teamSkills(s: GameState): Skills {
  const out = {} as Skills;
  for (const id of SKILL_IDS) out[id] = bestSkill(s, id);
  return out;
}

/** 0..1: how much of the 5x5 skill grid the team covers. */
export function coverage(s: GameState): number {
  let sum = 0;
  for (const id of SKILL_IDS) sum += bestSkill(s, id);
  return sum / (SKILL_IDS.length * 5);
}

export function avgMorale(s: GameState): number {
  const a = activePeople(s);
  if (a.length === 0) return 0;
  return a.reduce((x, p) => x + p.morale, 0) / a.length;
}

export function maxFriction(s: GameState): number {
  return activePeople(s).reduce((m, p) => Math.max(m, p.friction), 0);
}

/** Words for a morale number. */
export function healthWord(morale: number): HealthWord {
  if (morale >= 70) return 'good';
  if (morale >= 45) return 'fair';
  if (morale >= 20) return 'poor';
  return 'very poor';
}

/** The sum of a perk set's morale values (the "perk score"). */
export function perkScore(perks: readonly PerkId[]): number {
  return perks.reduce((a, id) => a + PERK_BY_ID[id].morale, 0);
}

/** Dollars per person per month for a perk set. */
export function perkMonthlyCost(perks: readonly PerkId[]): number {
  return perks.reduce((a, id) => a + PERK_BY_ID[id].monthlyCostPerPerson, 0);
}

/** The multiplier of a temporary modifier key (1 = none). */
export function modifier(s: GameState, key: ModifierKey): number {
  let m = 0;
  for (const x of s.modifiers) if (x.key === key && x.until >= s.week) m += x.amount;
  return Math.max(0.1, 1 + m);
}

/** The additive total of morale modifiers (points per week). */
export function moraleModifier(s: GameState): number {
  let m = 0;
  for (const x of s.modifiers) if (x.key === 'morale' && x.until >= s.week) m += x.amount;
  return m;
}

/** The lead founder's background mods (the quirk). */
export function founderMods(s: GameState): BackgroundMods {
  return BACKGROUND_BY_ID[s.founderBackground].mods;
}

/** Best network rating on the team plus boosts, capped at 5. */
export function network(s: GameState): number {
  let n = 0;
  for (const p of s.team) {
    if (p.active && p.background) n = Math.max(n, BACKGROUND_BY_ID[p.background].network);
  }
  return Math.min(5, n + s.networkBoost);
}

export function salaryOfStaff(kind: HireKind): number {
  return HIRE_TEMPLATES.find((t) => t.kind === kind)!.salary;
}

export interface Costs {
  salaries: number;
  perks: number;
  fixed: number;
  servers: number;
  /** Part of the server bill paid by cloud credits this week. */
  serversCovered: number;
  /** Cash out per week. */
  total: number;
}

/** Weekly costs from salaries, burn rate, perks, fixed costs and servers. */
export function weeklyCosts(s: GameState): Costs {
  let salaries = 0;
  for (const p of s.team) if (p.active) salaries += p.salary;
  for (const k of Object.keys(s.staff) as HireKind[]) salaries += s.staff[k] * salaryOfStaff(k);
  const fixed = Math.max(0, T.fixedWeekly - (s.coworkDesk ? T.coworkRentSaving : 0));
  const growth = T.costGrowthScale > 0 ? 1 + s.traction / T.costGrowthScale : 1;
  const scale = T.burnMult[s.burn] * founderMods(s).burn * modifier(s, 'burn') * (s.rounds.length === 0 ? T.bootstrapMult : 1) * growth;
  const people = headcount(s);
  const perks = (perkMonthlyCost(s.perks) * people) / T.weeksPerMonth;
  const servers = T.serverBase + T.serverPerCustomer * s.customers;
  const serversCovered = Math.min(servers, s.supplies.cloud);
  const total = (salaries + fixed + headcount(s) * T.overheadPerPerson) * scale + perks + (servers - serversCovered);
  return { salaries: salaries * scale, perks, fixed: fixed * scale, servers, serversCovered, total };
}

/** Weekly revenue from customers (after the first paying customer) and enterprise contracts. */
export function weeklyRevenue(s: GameState): number {
  const paying = s.flags.includes(T.revenueFlag) ? s.customers * T.weeklyRevenuePerCustomer * founderMods(s).pricing : 0;
  return paying + s.contractRevenue;
}

/** Cash, burn, revenue and runway at a glance. */
export function moneyOf(s: GameState): Money {
  const burn = weeklyCosts(s).total;
  const revenue = weeklyRevenue(s);
  const net = burn - revenue;
  return {
    cash: s.cash,
    burnPerWeek: burn,
    revenuePerWeek: revenue,
    netBurnPerWeek: net,
    runwayWeeks: net <= 0 ? T.runwayCap : Math.min(T.runwayCap, Math.max(0, s.cash) / net),
  };
}

/** Year (1-based), quarter (1..4) and week of the quarter (1..13). */
export function calendar(week: number): { year: number; quarter: number; weekOfQuarter: number } {
  const q = Math.floor(week / T.weeksPerQuarter);
  return { year: Math.floor(q / 4) + 1, quarter: (q % 4) + 1, weekOfQuarter: (week % T.weeksPerQuarter) + 1 };
}

/** The player's own equity percent. */
export function playerEquity(s: GameState): number {
  return lead(s).equity;
}

/** Contracts the team can deliver at once. */
export function deliveryCapacity(s: GameState): number {
  return T.baseDeliveryCapacity + headcount(s) / T.deliveryPerPerson;
}

/** The next landmark on the current route, or undefined at the end. */
export function nextLandmark(s: GameState): Landmark | undefined {
  return LANDMARKS.find((l) => !s.visited.includes(l.id) && (l.routes ?? ['main']).includes(s.route));
}

/** Traction points to the next landmark (0 if there is none). */
export function distanceToNext(s: GameState): number {
  const n = nextLandmark(s);
  return n ? Math.max(0, n.at - s.traction) : 0;
}

/** The number behind a StatKey. */
export function statValue(s: GameState, stat: StatKey): number {
  switch (stat) {
    case 'week': return s.week;
    case 'traction': return s.traction;
    case 'cash': return s.cash;
    case 'runwayWeeks': return moneyOf(s).runwayWeeks;
    case 'netBurn': return moneyOf(s).netBurnPerWeek;
    case 'teamSize': return headcount(s);
    case 'avgMorale': return avgMorale(s);
    case 'maxFriction': return maxFriction(s);
    case 'product': return s.product;
    case 'techDebt': return s.techDebt;
    case 'customers': return s.customers;
    case 'perkCount': return s.perks.length;
    case 'reputation': return s.reputation;
    case 'hiringOpen': return s.hiringOpen ? 1 : 0;
    case 'valuation': return s.valuation;
    case 'rounds': return s.rounds.length;
    case 'cloud': return s.supplies.cloud;
    case 'repair': return s.supplies.repair;
    case 'marketing': return s.supplies.marketing;
    case 'engineers': return bestSkill(s, 'engineering');
    case 'sales': return bestSkill(s, 'sales');
  }
}

/** True if every condition holds. */
export function check(s: GameState, conditions: readonly Condition[] | undefined): boolean {
  if (!conditions) return true;
  return conditions.every((c) => {
    if ('stat' in c) {
      const v = statValue(s, c.stat);
      switch (c.op) {
        case '>=': return v >= c.value;
        case '<=': return v <= c.value;
        case '>': return v > c.value;
        case '<': return v < c.value;
      }
    }
    if ('weather' in c) return c.weather.includes(s.weather);
    if ('flag' in c) return s.flags.includes(c.flag) === c.set;
    return s.route === c.route;
  });
}

/** Investor rounds the player may pitch for right now. */
export function availableRounds(s: GameState): RoundKind[] {
  const out: RoundKind[] = [];
  const has = (k: RoundKind) => s.rounds.some((r) => r.kind === k);
  if (!has('preseed') && !has('seed') && s.traction >= T.roundMinTraction.preseed) out.push('preseed');
  if (!has('seed') && s.traction >= T.roundMinTraction.seed) out.push('seed');
  if (has('seed') && !has('series-a') && s.traction >= T.roundMinTraction['series-a']) out.push('series-a');
  if (s.rounds.length > 0 && s.bridgesUsed < T.maxBridges) out.push('bridge');
  if (s.rounds.some((r) => r.kind === 'seed' || r.kind === 'series-a')) out.push('down-round');
  return out;
}

/** Can the player start this pitch now? */
export function canPitch(s: GameState, kind: PitchKind, round?: RoundKind): { ok: boolean; reason?: string } {
  if (s.phase !== 'trail' && s.phase !== 'landmark') return { ok: false, reason: 'phase' };
  if (s.supplies.marketing < T.pitchMarketingCost) return { ok: false, reason: 'no-marketing' };
  const cool = kind === 'investor' ? T.investorCooldown : T.enterpriseCooldown;
  if (s.week - s.lastPitch[kind] < cool) return { ok: false, reason: 'cooldown' };
  if (kind === 'investor') {
    const rounds = availableRounds(s);
    if (round ? !rounds.includes(round) : rounds.length === 0) return { ok: false, reason: 'no-round' };
  } else if (s.product < 25) return { ok: false, reason: 'product-too-early' };
  return { ok: true };
}

/** Dollars it costs to start hiring one person of this kind (the recruiting fee). */
export function hireFee(s: GameState, kind: HireKind, source: 'open' | 'board' | 'crowd' = 'open'): number {
  const t = HIRE_TEMPLATES.find((x) => x.kind === kind)!;
  const share = source === 'board' ? T.boardFeeShare : 1;
  return Math.round(t.salary * T.hireFeeWeeks * T.hireWeatherCost[s.weather] * modifier(s, 'hireCost') * share);
}

/** Chance a hire accepts (lean burn and weak perks lower it). */
export function hireChance(s: GameState, source: 'open' | 'board' | 'crowd' = 'open'): number {
  const bonus = source === 'board' ? T.boardChanceBonus : source === 'crowd' ? T.crowdChanceBonus : 0;
  return clamp(
    T.hireBaseChance + T.hireBurnChance[s.burn] + T.hireWeatherChance[s.weather] + s.perkEffect * T.hirePerkChance + bonus + s.reputation / 600,
    0.15,
    0.95,
  );
}

/** Pretty helper for tests and screens: the player's total of exit-relevant revenue per year. */
export function annualRevenue(s: GameState): number {
  return weeklyRevenue(s) * 52;
}

/** Background name lookup used by logs. */
export function backgroundName(p: Person): string {
  return p.background ? BACKGROUND_BY_ID[p.background].name : p.title;
}
