/** Effects and the events engine: how content effects change the state, and how events are picked and resolved. */
import { EVENTS } from '../content/events';
import { endRun, exitValue } from './exits';
import { activePeople, bestSkill, check, clamp, founderMods } from './helpers';
import { dilute, pickLeaver, removePerson } from './people';
import { chance, nextFloat, pick, weightedIndex } from './rng';
import { tickWeek } from './trail';
import { T } from './tuning';
import type { Effect, GameEvent, GameState, LogEntry, Person, Resolution } from './types';

type Log = LogEntry[];

/** Morale change on one person; negative changes are softened by the lead's resilience. */
function bumpMorale(s: GameState, p: Person, amount: number): void {
  const a = amount < 0 ? amount * founderMods(s).moraleResilience : amount;
  p.morale = clamp(p.morale + a, 0, 100);
}

/** Apply one effect to the draft state. */
export function applyEffect(s: GameState, e: Effect, log: Log): void {
  if (s.result) return;
  switch (e.type) {
    case 'cash':
      s.cash += e.amount;
      break;
    case 'cost': {
      const fromRepair = Math.min(s.supplies.repair, e.amount);
      s.supplies.repair -= fromRepair;
      s.cash -= e.amount - fromRepair;
      break;
    }
    case 'morale': {
      const who = e.who ?? 'all';
      const people = activePeople(s);
      if (who === 'all') for (const p of people) bumpMorale(s, p, e.amount);
      else if (who === 'founder') bumpMorale(s, people[0], e.amount);
      else if (people.length > 0) bumpMorale(s, pick(s, people), e.amount);
      break;
    }
    case 'friction':
      for (const p of activePeople(s)) p.friction = clamp(p.friction + e.amount, 0, 100);
      break;
    case 'traction':
      s.traction = Math.max(0, s.traction + e.amount);
      break;
    case 'product':
      s.product = clamp(s.product + e.amount, 0, 100);
      break;
    case 'techDebt':
      s.techDebt = clamp(s.techDebt + e.amount, 0, 100);
      break;
    case 'customers':
      s.customers = Math.max(0, s.customers + e.amount);
      break;
    case 'reputation':
      s.reputation = clamp(s.reputation + e.amount, 0, 100);
      break;
    case 'marketing':
      s.supplies.marketing = Math.max(0, s.supplies.marketing + e.amount);
      break;
    case 'weather':
      if (s.weather !== e.to) {
        log.push({ type: 'weather', from: s.weather, to: e.to });
        s.weather = e.to;
      }
      break;
    case 'flag': {
      const has = s.flags.includes(e.flag);
      if (e.set === false) s.flags = s.flags.filter((f) => f !== e.flag);
      else if (!has) s.flags.push(e.flag);
      break;
    }
    case 'weeks':
      for (let i = 0; i < e.amount && !s.result && !s.offer; i++) tickWeek(s, 'wait', log);
      break;
    case 'departure': {
      const p = pickLeaver(s, e.reason);
      if (p) removePerson(s, p, e.reason, log);
      break;
    }
    case 'dilute':
      dilute(s, e.percent);
      s.capTable.others += e.percent;
      break;
    case 'modifier':
      s.modifiers.push({ key: e.key, amount: e.amount, until: s.week + e.weeks });
      break;
    case 'openHiring':
      s.hiringOpen = true;
      break;
    case 'exit':
      endRun(s, 'acquisition', 'event-sale', log, exitValue(s, 'acquisition', e.valueMultiple));
      break;
  }
}

export function applyEffects(s: GameState, effects: readonly Effect[] | undefined, log: Log): void {
  if (!effects) return;
  for (const e of effects) applyEffect(s, e, log);
}

function eventWeight(s: GameState, ev: GameEvent): number {
  let w = ev.weight;
  for (const m of ev.weightMods ?? []) if (check(s, m.when)) w *= m.mult;
  return w;
}

/** Events that may fire now: conditions hold and the cooldown has passed. */
export function eligibleEvents(s: GameState): GameEvent[] {
  return EVENTS.filter((ev) => {
    const seen = s.eventHistory.filter((h) => h.id === ev.id);
    if (seen.length > 0) {
      if (ev.cooldownWeeks === undefined) return false;
      if (s.week - seen[seen.length - 1].week < ev.cooldownWeeks) return false;
    }
    return check(s, ev.conditions);
  });
}

/** Roll for a random event this week; queues it if one fires. */
export function rollEvent(s: GameState): void {
  if (s.week < T.eventFreeWeeks) return;
  if (!chance(s, T.eventChance)) return;
  const list = eligibleEvents(s);
  if (list.length === 0) return;
  const i = weightedIndex(s, list.map((e) => eventWeight(s, e)));
  if (i < 0) return;
  s.queue.push({ type: 'event', id: list[i].id });
}

/** Put a specific event in front of the player (landmarks force some). */
export function queueEvent(s: GameState, id: string): void {
  s.queue.push({ type: 'event', id });
}

export function eventById(id: string): GameEvent | undefined {
  return EVENTS.find((e) => e.id === id);
}

/** Resolve the open event with the player's choice. Returns false if the choice is not allowed. */
export function resolveEvent(s: GameState, choice: number, log: Log): boolean {
  if (!s.event) return false;
  const ev = eventById(s.event.id);
  if (!ev) return false;
  const c = ev.choices[choice];
  if (!c || !check(s, c.requires)) return false;
  s.event = null;
  s.eventHistory.push({ id: ev.id, week: s.week });
  let outcome: 'plain' | 'win' | 'lose' = 'plain';
  let text = c.text;
  applyEffects(s, c.effects, log);
  if (c.gamble) {
    const g = c.gamble;
    const p = clamp(
      g.chance + (g.skill ? bestSkill(s, g.skill) * (g.skillStep ?? 0) : 0) + founderMods(s).gambleBonus,
      T.gambleMin,
      T.gambleMax,
    );
    const win = nextFloat(s) < p;
    const r: Resolution = win ? g.win : g.lose;
    outcome = win ? 'win' : 'lose';
    text = r.text;
    applyEffects(s, r.effects, log);
  }
  log.push({ type: 'event-result', eventId: ev.id, choice, outcome, text, lesson: ev.lesson });
  return true;
}
