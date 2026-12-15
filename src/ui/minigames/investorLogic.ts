import type { PitchParams, PitchResult } from "./types";
import { LOGICAL_WIDTH } from "./types";
import { clamp, lerp, makeRng } from "./rng";
import { CHATTER, NUMBER_WORDS, QUESTIONS, TOPICS, TOPIC_ANSWER } from "./pitchContent";
import type { Topic } from "./pitchContent";

export const WRONG_COST = 0.25;
export const MISS_COST = 0.25;
const CONDITION_LOAD = { open: 0, steady: 0.05, heavy: 0.12, winter: 0.2 } as const;

/** 0 (easy) to 1 (hard): weak skill and product, thin traction and bad weather all raise it. */
export function investorDifficulty(p: PitchParams): number {
  return clamp(1 - (0.5 * p.skill + 0.35 * p.product + 0.15 * p.traction) + CONDITION_LOAD[p.conditions], 0, 1);
}

export interface Question {
  id: number;
  topic: Topic;
  answer: 0 | 1 | 2 | 3;
  subtle: boolean;
  text: string;
  width: number;
  lane: number;
  spawn: number; // seconds
  speed: number; // pixels per second
}

export interface Chatter {
  id: number;
  text: string;
  width: number;
  y: number;
  spawn: number;
  speed: number;
  x: number;
}

export interface Banner {
  q: Question;
  x: number;
}

export type Feedback = { kind: "right" | "wrong" | "missed" | "none"; text: string; until: number };

export interface InvestorState {
  params: PitchParams;
  difficulty: number;
  seconds: number;
  t: number;
  upcoming: Question[];
  banners: Banner[];
  upcomingChatter: Chatter[];
  chatter: Chatter[];
  marker: 0 | 1 | 2 | 3;
  total: number;
  right: number;
  wrong: number;
  missed: number;
  feedback: Feedback;
  done: boolean;
}

export const bannerWidth = (text: string): number => Math.min(160, Math.round(14 + text.length * 5.4));

/** The whole round's questions, fixed by the params and seed. */
export function generateQuestions(p: PitchParams): Question[] {
  const rng = makeRng(p.seed);
  const d = investorDifficulty(p);
  const baseSpeed = lerp(48, 86, d) * (p.reducedMotion ? 0.8 : 1);
  const interval = lerp(3.0, 2.2, d);
  const subtleChance = lerp(0.1, 0.65, d);
  const out: Question[] = [];
  let t = 1;
  for (let id = 0; ; id++) {
    const topic = rng.pick(TOPICS);
    const subtle = rng.chance(subtleChance);
    const text = rng.pick(subtle ? QUESTIONS[topic].subtle : QUESTIONS[topic].plain);
    const width = bannerWidth(text);
    const speed = baseSpeed * (0.92 + 0.16 * rng.next());
    const travel = (LOGICAL_WIDTH + width) / speed;
    if (t + travel > p.seconds - 0.5) break;
    out.push({ id, topic, answer: TOPIC_ANSWER[topic], subtle, text, width, lane: id % 3, spawn: t, speed });
    t += interval * (0.85 + 0.3 * rng.next());
  }
  return out;
}

/** Background murmurs that drift behind the questions in heavy and winter markets. They never count. */
export function generateChatter(p: PitchParams): Chatter[] {
  const count = p.conditions === "winter" ? 9 : p.conditions === "heavy" ? 5 : 0;
  const rng = makeRng((p.seed ^ 0x5bd1e995) >>> 0);
  const out: Chatter[] = [];
  for (let i = 0; i < count; i++) {
    const text = rng.pick(CHATTER);
    out.push({
      id: i,
      text,
      width: bannerWidth(text),
      y: 22 + rng.int(76),
      spawn: 0.5 + ((i + rng.next()) * (p.seconds - 6)) / count,
      speed: (p.reducedMotion ? 22 : 34) + rng.int(12),
      x: LOGICAL_WIDTH,
    });
  }
  return out;
}

export function createInvestor(p: PitchParams): InvestorState {
  const upcoming = generateQuestions(p);
  return {
    params: p,
    difficulty: investorDifficulty(p),
    seconds: p.seconds,
    t: 0,
    upcoming: [...upcoming],
    banners: [],
    upcomingChatter: generateChatter(p),
    chatter: [],
    marker: 0,
    total: upcoming.length,
    right: 0,
    wrong: 0,
    missed: 0,
    feedback: { kind: "none", text: "", until: 0 },
    done: false,
  };
}

export function moveMarker(s: InvestorState, to: number): void {
  s.marker = clamp(Math.round(to), 0, 3) as 0 | 1 | 2 | 3;
}

/** The banner an answer would go to: the one nearest to leaving that has fully appeared. */
export function target(s: InvestorState): Banner | undefined {
  let best: Banner | undefined;
  for (const b of s.banners) {
    if (b.x + b.q.width <= LOGICAL_WIDTH && (!best || b.x < best.x)) best = b;
  }
  return best;
}

export function answer(s: InvestorState): "right" | "wrong" | "nothing" {
  if (s.done) return "nothing";
  const b = target(s);
  if (!b) {
    s.feedback = { kind: "none", text: "No question yet", until: s.t + 0.8 };
    return "nothing";
  }
  s.banners.splice(s.banners.indexOf(b), 1);
  if (b.q.answer === s.marker) {
    s.right++;
    s.feedback = { kind: "right", text: "Good answer!", until: s.t + 0.8 };
    return "right";
  }
  s.wrong++;
  s.feedback = { kind: "wrong", text: "Not what they asked", until: s.t + 0.8 };
  return "wrong";
}

export function stepInvestor(s: InvestorState, dt: number): void {
  if (s.done) return;
  s.t += dt;
  while (s.upcoming.length && s.upcoming[0].spawn <= s.t) {
    const q = s.upcoming.shift()!;
    s.banners.push({ q, x: LOGICAL_WIDTH - (s.t - q.spawn) * q.speed });
  }
  for (const b of s.banners) b.x -= b.q.speed * dt;
  for (const b of [...s.banners]) {
    if (b.x + b.q.width < 0) {
      s.banners.splice(s.banners.indexOf(b), 1);
      s.missed++;
      s.feedback = { kind: "missed", text: "A question went unanswered", until: s.t + 0.8 };
    }
  }
  while (s.upcomingChatter.length && s.upcomingChatter[0].spawn <= s.t) s.chatter.push(s.upcomingChatter.shift()!);
  for (const c of s.chatter) c.x -= c.speed * dt;
  s.chatter = s.chatter.filter((c) => c.x + c.width > 0);
  if (s.t >= s.seconds || (!s.upcoming.length && !s.banners.length)) {
    s.missed += s.banners.length + s.upcoming.length;
    s.banners = [];
    s.upcoming = [];
    s.done = true;
  }
}

export function investorPerformance(s: InvestorState): number {
  if (s.total === 0) return 0;
  return clamp((s.right - WRONG_COST * s.wrong - MISS_COST * s.missed) / s.total, 0, 1);
}

export function investorResult(s: InvestorState): PitchResult {
  const word = NUMBER_WORDS[s.right] ?? String(s.right);
  const of = NUMBER_WORDS[s.total]?.toLowerCase() ?? String(s.total);
  return { performance: investorPerformance(s), summary: `${word} of ${of} questions answered well` };
}
