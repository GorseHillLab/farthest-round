import { describe, expect, it } from 'vitest';
import type { PitchParams } from '../src/ui/minigames/types';
import { makeRng } from '../src/ui/minigames/rng';
import { answer, createInvestor, generateChatter, generateQuestions, investorDifficulty, investorPerformance, investorResult, moveMarker, stepInvestor, target } from '../src/ui/minigames/investorLogic';
import type { InvestorState } from '../src/ui/minigames/investorLogic';
import { FAVOUR, GATE, createEnterprise, enterpriseDifficulty, enterprisePerformance, enterpriseResult, favourCount, respond, select, stepEnterprise } from '../src/ui/minigames/enterpriseLogic';
import type { EnterpriseState } from '../src/ui/minigames/enterpriseLogic';
import { launchPitch } from '../src/ui/minigames';

const base: PitchParams = { kind: 'investor', skill: 0.5, product: 0.5, traction: 0.5, conditions: 'steady', seconds: 40, seed: 7, reducedMotion: false };
const P = (over: Partial<PitchParams> = {}): PitchParams => ({ ...base, ...over });

const DT = 1 / 30;

function playInvestor(p: PitchParams, policy: (s: InvestorState, rng: ReturnType<typeof makeRng>) => void): InvestorState {
  const s = createInvestor(p);
  const rng = makeRng(p.seed + 99);
  while (!s.done) {
    policy(s, rng);
    stepInvestor(s, DT);
  }
  return s;
}

const perfectInvestor = (s: InvestorState): void => {
  const t = target(s);
  if (t) {
    moveMarker(s, t.q.answer);
    answer(s);
  }
};

describe('seeded generator', () => {
  it('repeats for a seed and differs between seeds', () => {
    const a = makeRng(5), b = makeRng(5), c = makeRng(6);
    const xs = [a.next(), a.next(), a.next()];
    expect([b.next(), b.next(), b.next()]).toEqual(xs);
    expect([c.next(), c.next(), c.next()]).not.toEqual(xs);
  });
});

describe('investor pitch logic', () => {
  it('generates the same questions for a seed', () => {
    expect(generateQuestions(P())).toEqual(generateQuestions(P()));
    expect(generateQuestions(P({ seed: 8 }))).not.toEqual(generateQuestions(P()));
  });

  it('fits a sensible number of questions that all leave before time is up', () => {
    for (const seconds of [30, 40, 45]) {
      for (const reducedMotion of [false, true]) {
        const qs = generateQuestions(P({ seconds, reducedMotion, skill: 0, product: 0 }));
        expect(qs.length).toBeGreaterThanOrEqual(5);
        for (const q of qs) expect(q.spawn + (280 + q.width) / q.speed).toBeLessThan(seconds);
      }
    }
  });

  it('maps topics to answer slots', () => {
    for (const q of generateQuestions(P())) {
      expect(q.answer).toBe({ traction: 0, economics: 0, market: 1, team: 2, moat: 3 }[q.topic]);
    }
  });

  it('is harder with weaker skill and product and worse weather', () => {
    const strong = P({ skill: 0.9, product: 0.9, traction: 0.9, conditions: 'open' });
    const weak = P({ skill: 0.1, product: 0.1, traction: 0.1, conditions: 'open' });
    expect(investorDifficulty(weak)).toBeGreaterThan(investorDifficulty(strong));
    expect(investorDifficulty(P({ conditions: 'winter' }))).toBeGreaterThan(investorDifficulty(P({ conditions: 'open' })));
    const speed = (p: PitchParams) => generateQuestions(p).reduce((a, q) => a + q.speed, 0) / generateQuestions(p).length;
    expect(speed(weak)).toBeGreaterThan(speed(strong));
    const subtle = (p: PitchParams) => {
      let n = 0, m = 0;
      for (let seed = 1; seed <= 30; seed++) for (const q of generateQuestions({ ...p, seed })) { m++; if (q.subtle) n++; }
      return n / m;
    };
    expect(subtle(weak)).toBeGreaterThan(subtle(strong) + 0.2);
  });

  it('adds readable chatter only in heavy and winter markets, and slower when reduced', () => {
    expect(generateChatter(P({ conditions: 'open' }))).toHaveLength(0);
    expect(generateChatter(P({ conditions: 'heavy' })).length).toBeGreaterThan(0);
    expect(generateChatter(P({ conditions: 'winter' })).length).toBeGreaterThan(generateChatter(P({ conditions: 'heavy' })).length);
    const normal = generateChatter(P({ conditions: 'winter', seed: 3 }));
    const calm = generateChatter(P({ conditions: 'winter', seed: 3, reducedMotion: true }));
    expect(Math.max(...calm.map((c) => c.speed))).toBeLessThan(Math.min(...normal.map((c) => c.speed)) + 12);
    expect(calm[0].speed).toBeLessThan(normal[0].speed);
  });

  it('slows the drift when motion is reduced', () => {
    const avg = (p: PitchParams) => generateQuestions(p).reduce((a, q) => a + q.speed, 0) / generateQuestions(p).length;
    expect(avg(P({ reducedMotion: true }))).toBeLessThan(avg(P()));
  });

  it('scores right answers, charges a little for wrong and missed ones', () => {
    const s = createInvestor(P());
    s.total = 10;
    s.right = 10;
    expect(investorPerformance(s)).toBe(1);
    s.right = 8; s.wrong = 1; s.missed = 1;
    expect(investorPerformance(s)).toBeCloseTo((8 - 0.5) / 10);
    s.right = 0; s.wrong = 10; s.missed = 0;
    expect(investorPerformance(s)).toBe(0);
  });

  it('answers the banner nearest to leaving, and only once it has appeared', () => {
    const s = createInvestor(P());
    expect(answer(s)).toBe('nothing');
    while (!target(s)) stepInvestor(s, DT);
    const t = target(s)!;
    moveMarker(s, (t.q.answer + 1) % 4);
    expect(answer(s)).toBe('wrong');
    expect(s.wrong).toBe(1);
    expect(s.banners).not.toContain(t);
  });

  it('is deterministic for a seed', () => {
    const run = () => investorPerformance(playInvestor(P({ seed: 21 }), (s, r) => { if (r.chance(0.1)) { moveMarker(s, r.int(4)); answer(s); } }));
    expect(run()).toBe(run());
  });

  it('a perfect player reaches 1, even on a hard round', () => {
    for (const p of [P(), P({ skill: 0, product: 0, traction: 0, conditions: 'winter', seconds: 45 }), P({ reducedMotion: true, seconds: 30 })]) {
      const s = playInvestor(p, perfectInvestor);
      expect(s.wrong + s.missed).toBe(0);
      expect(investorPerformance(s)).toBe(1);
      expect(investorResult(s).summary).toMatch(/answered well/);
    }
  });

  it('a random player reaches low and a sleeper reaches zero', () => {
    let total = 0;
    for (let seed = 1; seed <= 20; seed++) {
      total += investorPerformance(playInvestor(P({ seed }), (s, r) => { if (r.chance(0.04)) { moveMarker(s, r.int(4)); answer(s); } }));
    }
    expect(total / 20).toBeLessThan(0.3);
    expect(investorPerformance(playInvestor(P(), () => {}))).toBe(0);
  });
});

const enterprise = (over: Partial<PitchParams> = {}): PitchParams => P({ kind: 'enterprise', ...over });

function playEnterprise(p: PitchParams, policy: (s: EnterpriseState, rng: ReturnType<typeof makeRng>) => void): EnterpriseState {
  const s = createEnterprise(p);
  const rng = makeRng(p.seed + 5);
  while (!s.done) {
    policy(s, rng);
    stepEnterprise(s, DT);
  }
  return s;
}

const perfectEnterprise = (s: EnterpriseState): void => {
  const i = s.people.findIndex((p, k) => p.unlocked && p.mood < FAVOUR && k >= 0);
  if (i >= 0) respond(s, i, s.people[i].wants);
};

describe('enterprise call logic', () => {
  it('seeds the committee the same way each time', () => {
    expect(createEnterprise(enterprise()).people).toEqual(createEnterprise(enterprise()).people);
    expect(createEnterprise(enterprise({ seed: 9 })).people).not.toEqual(createEnterprise(enterprise()).people);
  });

  it('has gated listeners: the buyer waits for the champion', () => {
    const s = createEnterprise(enterprise());
    expect(GATE.buyer).toBe('champion');
    const buyer = s.people.findIndex((p) => p.role === 'buyer');
    const before = s.people[buyer].mood;
    expect(respond(s, buyer, s.people[buyer].wants)).toBe('locked');
    expect(s.people[buyer].mood).toBe(before);
    stepEnterprise(s, 1);
    const champ = 0;
    s.people[champ].mood = FAVOUR - 1;
    expect(respond(s, champ, s.people[champ].wants)).toBe('pleased');
    expect(s.people[buyer].unlocked).toBe(true);
  });

  it('raises mood for the right reply, lowers it for a bad one, and pauses between turns', () => {
    const s = createEnterprise(enterprise());
    const m0 = s.people[0].mood;
    expect(respond(s, 0, s.people[0].wants)).toBe('pleased');
    expect(s.people[0].mood).toBeGreaterThan(m0);
    expect(respond(s, 0, 0)).toBe('wait');
    stepEnterprise(s, 1);
    const m1 = s.people[0].mood;
    expect(respond(s, 0, (s.people[0].wants + 1) % 3)).toBe('annoyed');
    expect(s.people[0].mood).toBeLessThan(m1);
  });

  it('changes what a person wants after a good reply', () => {
    const s = createEnterprise(enterprise());
    const w = s.people[2].wants;
    respond(s, 2, w);
    expect(s.people[2].wants).not.toBe(w);
  });

  it('is harder with weaker skills and worse weather', () => {
    expect(enterpriseDifficulty(enterprise({ skill: 0.1, product: 0.1, traction: 0.1 }))).toBeGreaterThan(enterpriseDifficulty(enterprise({ skill: 0.9, product: 0.9, traction: 0.9 })));
    expect(enterpriseDifficulty(enterprise({ conditions: 'winter' }))).toBeGreaterThan(enterpriseDifficulty(enterprise({ conditions: 'open' })));
    const gainOf = (p: PitchParams) => { const s = createEnterprise(p); const m = s.people[0].mood; respond(s, 0, s.people[0].wants); return s.people[0].mood - m; };
    expect(gainOf(enterprise({ skill: 0.9, product: 0.9, traction: 0.9, seed: 4 }))).toBeGreaterThan(gainOf(enterprise({ skill: 0.1, product: 0.1, traction: 0.1, seed: 4 })));
  });

  it('a perfect player wins fast and reaches near 1', () => {
    for (const p of [enterprise({ skill: 0.9, product: 0.9, traction: 0.9 }), enterprise({ skill: 0.2, product: 0.2, traction: 0.2, conditions: 'winter' })]) {
      const s = playEnterprise(p, perfectEnterprise);
      expect(s.won).toBe(true);
      expect(favourCount(s)).toBeGreaterThanOrEqual(3);
      expect(enterprisePerformance(s)).toBeGreaterThan(0.8);
      expect(enterpriseResult(s).summary).toMatch(/agreed/);
    }
  });

  it('a random player reaches low, an idle player reaches very low', () => {
    let total = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const s = playEnterprise(enterprise({ seed }), (st, r) => { if (r.chance(0.05)) { select(st, r.int(5)); respond(st, st.selected, r.int(3)); } });
      total += enterprisePerformance(s);
    }
    expect(total / 20).toBeLessThan(0.35);
    const idle = playEnterprise(enterprise(), () => {});
    expect(idle.won).toBe(false);
    expect(enterprisePerformance(idle)).toBeLessThan(0.15);
    expect(enterpriseResult(idle).summary).toMatch(/No majority/);
  });

  it('is deterministic for a seed', () => {
    const run = () => enterprisePerformance(playEnterprise(enterprise({ seed: 12 }), perfectEnterprise));
    expect(run()).toBe(run());
  });
});

describe('launchPitch', () => {
  it('draws only palette colours, subscribes and unsubscribes, and resolves after the result card', async () => {
    const colors = new Set<string>();
    let fill = '';
    const ctx = new Proxy({} as Record<string, unknown>, {
      get: (t, k) => (k === 'fillText' || k === 'fillRect' ? () => { colors.add(fill); } : k in t ? t[k as string] : () => {}),
      set: (t, k, v) => { if (k === 'fillStyle') fill = String(v); t[k as string] = v; return true; },
    }) as unknown as CanvasRenderingContext2D;
    const raf = globalThis as unknown as { requestAnimationFrame: (cb: (n: number) => void) => number; cancelAnimationFrame: (n: number) => void };
    let now = 0;
    raf.requestAnimationFrame = (cb) => { now += 1000; return setTimeout(() => cb(now), 0) as unknown as number; };
    raf.cancelAnimationFrame = (n) => clearTimeout(n);
    let listener: ((e: { type: 'key'; key: 'action' }) => void) | null = null;
    let subs = 0, unsubs = 0;
    const input = { subscribe: (l: typeof listener) => { listener = l; subs++; return () => { unsubs++; listener = null; }; } };
    const pending = launchPitch(ctx, input as never, P({ kind: 'investor', seconds: 30 }));
    await new Promise((r) => setTimeout(r, 5));
    listener!({ type: 'key', key: 'action' }); // start
    await new Promise((r) => setTimeout(r, 1500)); // frames jump 0.1 s each, so the round ends
    listener!({ type: 'key', key: 'action' }); // dismiss result
    const result = await pending;
    expect(result.performance).toBeGreaterThanOrEqual(0);
    expect(result.performance).toBeLessThanOrEqual(1);
    expect(subs).toBe(1);
    expect(unsubs).toBe(1);
    const palette = new Set(['#000000', '#ffffff', '#9fe3ff', '#1d3fbf', '#2fd23f', '#b04cff', '#ff8a1f', '#ffc93c']);
    for (const c of colors) expect(palette.has(c)).toBe(true);
  });
});
