import type { PitchParams, PitchResult } from "./types";
import { clamp, makeRng } from "./rng";
import type { Rng } from "./rng";
import { ROLES, ROLE_FIRST_WANT } from "./pitchContent";
import type { Role } from "./pitchContent";

/** A person is "in favour" at this mood (0 to 100). */
export const FAVOUR = 65;
export const MAJORITY = 3;
export const TURN_PAUSE = 0.9;
const WRONG_DROP = 12;
const CONDITION_LOAD = { open: 0, steady: 0.05, heavy: 0.12, winter: 0.2 } as const;

/** Who only listens after another is won. */
export const GATE: Partial<Record<Role, Role>> = { buyer: "champion", procurement: "buyer", legal: "security" };

export function enterpriseDifficulty(p: PitchParams): number {
  return clamp(1 - (0.55 * p.skill + 0.3 * p.product + 0.15 * p.traction) + CONDITION_LOAD[p.conditions], 0, 1);
}

export interface Person {
  role: Role;
  mood: number;
  wants: 0 | 1 | 2;
  unlocked: boolean;
  everFavoured: boolean;
}

export type Reaction = { person: number; kind: "pleased" | "annoyed" | "locked"; until: number } | null;

export interface EnterpriseState {
  params: PitchParams;
  difficulty: number;
  rng: Rng;
  seconds: number;
  t: number;
  people: Person[];
  selected: number;
  response: 0 | 1 | 2;
  cooldown: number;
  reaction: Reaction;
  done: boolean;
  won: boolean;
  turns: number;
}

export function createEnterprise(p: PitchParams): EnterpriseState {
  const rng = makeRng(p.seed);
  const d = enterpriseDifficulty(p);
  const people: Person[] = ROLES.map((role) => ({
    role,
    mood: 22 + 12 * p.product + 8 * p.traction + rng.int(7),
    wants: (rng.chance(0.7) ? ROLE_FIRST_WANT[role] : rng.int(3)) as 0 | 1 | 2,
    unlocked: !GATE[role],
    everFavoured: false,
  }));
  return { params: p, difficulty: d, rng, seconds: p.seconds, t: 0, people, selected: 0, response: 0, cooldown: 0, reaction: null, done: false, won: false, turns: 0 };
}

export const gain = (s: EnterpriseState): number => 32 * (1 - 0.35 * s.difficulty);
export const decayRate = (s: EnterpriseState): number => 0.3 + 0.5 * s.difficulty;
/** Hints for every person's concern when the pitch is strong; otherwise only for the one you are looking at. */
export const hintsForAll = (s: EnterpriseState): boolean => s.difficulty < 0.5;

export const isFavoured = (s: EnterpriseState, i: number): boolean => s.people[i].mood >= FAVOUR;
export const favourCount = (s: EnterpriseState): number => s.people.filter((_, i) => isFavoured(s, i)).length;

export function select(s: EnterpriseState, i: number): void {
  s.selected = clamp(i, 0, s.people.length - 1);
}
export function selectResponse(s: EnterpriseState, r: number): void {
  s.response = clamp(r, 0, 2) as 0 | 1 | 2;
}

function checkWin(s: EnterpriseState): void {
  if (favourCount(s) >= MAJORITY) {
    s.done = true;
    s.won = true;
  }
}

/** Send a response to a person. Returns what happened. */
export function respond(s: EnterpriseState, i: number, r: number): "pleased" | "annoyed" | "locked" | "wait" {
  if (s.done || s.cooldown > 0) return "wait";
  s.turns++;
  s.cooldown = TURN_PAUSE;
  const person = s.people[i];
  if (!person.unlocked) {
    s.reaction = { person: i, kind: "locked", until: s.t + 1 };
    return "locked";
  }
  if (r === person.wants) {
    person.mood = Math.min(100, person.mood + gain(s));
    let next = s.rng.int(2);
    if (next >= person.wants) next++;
    person.wants = next as 0 | 1 | 2;
    s.reaction = { person: i, kind: "pleased", until: s.t + 1 };
    if (!person.everFavoured && person.mood >= FAVOUR) {
      person.everFavoured = true;
      for (const other of s.people) {
        if (GATE[other.role] === person.role) {
          other.unlocked = true;
          other.mood = Math.min(100, other.mood + 8);
        }
      }
    }
    checkWin(s);
    return "pleased";
  }
  person.mood = Math.max(0, person.mood - WRONG_DROP);
  s.reaction = { person: i, kind: "annoyed", until: s.t + 1 };
  return "annoyed";
}

export function stepEnterprise(s: EnterpriseState, dt: number): void {
  if (s.done) return;
  s.t += dt;
  s.cooldown = Math.max(0, s.cooldown - dt);
  for (const p of s.people) {
    if (p.mood < FAVOUR) p.mood = Math.max(5, p.mood - decayRate(s) * dt);
  }
  if (s.t >= s.seconds) {
    s.t = s.seconds;
    s.done = true;
  }
}

export function enterprisePerformance(s: EnterpriseState): number {
  const moods = s.people.map((p) => p.mood / 100).sort((a, b) => b - a);
  if (s.won) {
    const top = (moods[0] + moods[1] + moods[2]) / 3;
    const speed = clamp(1 - s.t / (s.seconds * 0.75), 0, 1);
    return clamp(0.5 + 0.3 * top + 0.2 * speed, 0, 1);
  }
  const avg = moods.reduce((a, b) => a + b, 0) / moods.length;
  return clamp(0.3 * avg + 0.1 * (favourCount(s) / MAJORITY), 0, 0.4);
}

export function enterpriseResult(s: EnterpriseState): PitchResult {
  const n = favourCount(s);
  const performance = enterprisePerformance(s);
  const summary = s.won
    ? `The committee agreed: ${n} of 5 in favour after ${Math.round(s.t)} seconds`
    : `No majority: ${n} of 5 in favour when time ran out`;
  return { performance, summary };
}
