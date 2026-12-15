import { describe, expect, it } from 'vitest';
import { BACKGROUNDS } from '../src/content/backgrounds';
import { ADVICE } from '../src/content/advice';
import { EPITAPHS } from '../src/content/epitaphs';
import { EVENTS } from '../src/content/events';
import { LANDMARKS } from '../src/content/landmarks';
import { PERKS } from '../src/content/perks';
import { STORE_ITEMS } from '../src/content/store';
import { deserialize, moneyOf, serialize, step, weeklyCosts, T } from '../src/engine';
import type { Action, GameState } from '../src/engine';
import { autoAction, autoPlay, trailGame, withState } from './util';

describe('content', () => {
  it('has the fourteen backgrounds with skills 0..5 and kind data', () => {
    expect(BACKGROUNDS).toHaveLength(14);
    for (const b of BACKGROUNDS) {
      for (const v of Object.values(b.skills)) {
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThanOrEqual(5);
      }
      expect(b.startingCash).toBeGreaterThan(0);
      expect(b.multiplier).toBeGreaterThanOrEqual(1);
    }
  });

  it('trades starting cash against the multiplier (poorer start, bigger multiplier)', () => {
    const byCash = [...BACKGROUNDS].sort((a, b) => b.startingCash - a.startingCash);
    expect(byCash[0].multiplier).toBe(1);
    expect(byCash[byCash.length - 1].multiplier).toBe(3);
  });

  it('has eight perks, at least three advice lines per fort type and epitaphs for every exit', () => {
    expect(PERKS).toHaveLength(8);
    for (const kind of ['fort-accelerator', 'fort-coworking', 'fort-conference'] as const) expect(ADVICE[kind]!.length).toBeGreaterThanOrEqual(3);
    expect(EPITAPHS.map((e) => e.exit).sort()).toEqual(['acquisition', 'everyone-home', 'ipo', 'ramen-profitable', 'shutdown', 'zombie']);
    expect(STORE_ITEMS.length).toBeGreaterThanOrEqual(4);
  });

  it('lists landmarks in order with the four forks and four rivers', () => {
    const main = LANDMARKS.filter((l) => !l.routes || l.routes.includes('main'));
    for (let i = 1; i < LANDMARKS.length; i++) expect(LANDMARKS[i].at).toBeGreaterThanOrEqual(LANDMARKS[i - 1].at);
    expect(main).toHaveLength(28);
    expect(LANDMARKS.filter((l) => l.kind === 'fork')).toHaveLength(4);
    expect(main.filter((l) => l.kind === 'river')).toHaveLength(4);
    expect(new Set(LANDMARKS.map((l) => l.id)).size).toBe(LANDMARKS.length);
  });

  it('writes events the engine can run: unique ids, two or three choices, a lesson', () => {
    expect(EVENTS.length).toBeGreaterThanOrEqual(12);
    expect(new Set(EVENTS.map((e) => e.id)).size).toBe(EVENTS.length);
    for (const e of EVENTS) {
      expect(e.choices.length).toBeGreaterThanOrEqual(2);
      expect(e.choices.length).toBeLessThanOrEqual(3);
      expect(e.lesson.length).toBeGreaterThan(10);
    }
    for (const l of LANDMARKS) if (l.forceEvent) expect(EVENTS.some((e) => e.id === l.forceEvent)).toBe(true);
  });
});

describe('determinism and saving', () => {
  const actions = (n: number, s0: GameState): Action[] => {
    const out: Action[] = [];
    let s = s0;
    for (let i = 0; i < n && s.phase !== 'ended'; i++) {
      const a = autoAction(s);
      out.push(a);
      s = step(s, a).state;
    }
    return out;
  };

  it('same seed and same actions give the same result', () => {
    const a = trailGame(42);
    const b = trailGame(42);
    const acts = actions(120, a);
    let sa = a;
    let sb = b;
    for (const act of acts) {
      sa = step(sa, act).state;
      sb = step(sb, act).state;
    }
    expect(sb).toEqual(sa);
    expect(trailGame(43).rng).not.toBe(a.rng);
  });

  it('does not change the state it is given', () => {
    const s = trailGame(5);
    const before = JSON.stringify(s);
    step(s, { type: 'travel' });
    expect(JSON.stringify(s)).toBe(before);
  });

  it('saving and resuming equals carrying on', () => {
    let s = trailGame(7);
    const acts = actions(80, s);
    const half = Math.floor(acts.length / 2);
    for (const a of acts.slice(0, half)) s = step(s, a).state;
    const resumed = deserialize(serialize(s));
    expect(resumed).toEqual(s);
    let c = s;
    let r = resumed;
    for (const a of acts.slice(half)) {
      c = step(c, a).state;
      r = step(r, a).state;
    }
    expect(r).toEqual(c);
  });

  it('state is plain JSON', () => {
    const { state } = autoPlay(trailGame(9), () => false, 60);
    expect(JSON.parse(JSON.stringify(state))).toEqual(state);
  });

  it('rejects illegal actions without changing the state', () => {
    const s = trailGame(3);
    const r = step(s, { type: 'cross', method: 'diy' });
    expect(r.state).toBe(s);
    expect(r.log[0]).toMatchObject({ type: 'rejected' });
  });
});

describe('money', () => {
  it('computes burn from salaries, fixed costs, overhead, servers and the burn rate', () => {
    const s = trailGame(1);
    const people = 3;
    const base = (people * T.founderSalary + T.fixedWeekly + people * T.overheadPerPerson) * T.bootstrapMult;
    const c = weeklyCosts(s);
    expect(c.total).toBeCloseTo(base + T.serverBase, 5);
    const lean = weeklyCosts(withState(s, { burn: 'lean' })).total;
    const lavish = weeklyCosts(withState(s, { burn: 'lavish' })).total;
    expect(lean).toBeLessThan(c.total);
    expect(lavish).toBeGreaterThan(c.total);
  });

  it('computes runway as cash over net burn, and treats profit as endless runway', () => {
    const s = trailGame(1);
    const m = moneyOf(s);
    expect(m.runwayWeeks).toBeCloseTo(s.cash / m.netBurnPerWeek, 5);
    const rich = withState(s, { contractRevenue: 100000 });
    expect(moneyOf(rich).runwayWeeks).toBe(T.runwayCap);
    expect(moneyOf(rich).netBurnPerWeek).toBeLessThan(0);
  });

  it('cloud credits cover the server bill while they last', () => {
    const s = trailGame(1);
    const covered = withState(s, { supplies: { ...s.supplies, cloud: 10000 } });
    expect(weeklyCosts(covered).total).toBeCloseTo(weeklyCosts(s).total - T.serverBase, 5);
    const after = step(covered, { type: 'travel' }).state;
    expect(after.supplies.cloud).toBeLessThan(10000);
  });

  it('a week of travel pays the costs', () => {
    const s = trailGame(1);
    const costs = weeklyCosts(s).total;
    const r = step(s, { type: 'travel' }).state;
    expect(r.week).toBe(1);
    expect(r.cash).toBeCloseTo(s.cash - costs, 5);
  });
});
