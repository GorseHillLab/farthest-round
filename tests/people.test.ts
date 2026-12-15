import { describe, expect, it } from 'vitest';
import { moneyOf, newGame, step, weeklyTick, T } from '../src/engine';
import type { DepartureReason, GameState, LogEntry } from '../src/engine';
import { departureRisks } from '../src/engine/people';
import { setupOf, trailGame, withState } from './util';

/** Tick a prepared state with many seeds until a log entry matching `want` shows up. */
function seen(state: GameState, want: (l: LogEntry) => boolean, tries = 4000): boolean {
  for (let seed = 1; seed <= tries; seed++) {
    const r = weeklyTick(withState(state, { rng: seed * 7919 }), 'rest');
    if (r.log.some(want)) return true;
  }
  return false;
}

const departure = (reason: DepartureReason) => (l: LogEntry) =>
  (l.type === 'departed' && l.reason === reason) || (l.type === 'departure-warning' && l.reason === reason);

describe('departures: each reason can occur', () => {
  const base = trailGame(1, 'mba', ['big-tech-engineer', 'sales-leader']);

  it('burnout when morale hits zero', () => {
    const s = withState(base, { team: base.team.map((p, i) => (i === 1 ? { ...p, morale: 1 } : p)) });
    const r = weeklyTick(s, 'travel');
    expect(r.log.some((l) => l.type === 'departed' && l.reason === 'burnout')).toBe(true);
    expect(r.state.team[1].active).toBe(false);
  });

  it('left for a big company (engineers, funding winters)', () => {
    const s = withState(base, { week: 30, weather: 'funding-winter', perkEffect: 0 });
    expect(seen(s, departure('big-company'))).toBe(true);
  });

  it('poached by another startup (weak equity and perks)', () => {
    const s = withState(base, {
      week: 30,
      perkEffect: 0,
      team: base.team.map((p) => (p.role === 'cofounder' ? { ...p, equity: 1, traits: ['star' as const] } : p)),
    });
    expect(seen(s, departure('poached'))).toBe(true);
  });

  it('nobody is lured away by a big company or a rival in the first weeks (the grace period)', () => {
    const early = withState(base, { week: 5, weather: 'funding-winter', perkEffect: 0 });
    expect(seen(early, departure('big-company'), 1500)).toBe(false);
    expect(seen(early, departure('poached'), 1500)).toBe(false);
    const later = withState(early, { week: T.departureGraceWeeks });
    expect(seen(later, departure('big-company'))).toBe(true);
  });

  it('founder breakup when friction is too high', () => {
    const s = withState(base, { team: base.team.map((p) => (p.role === 'cofounder' ? { ...p, friction: 95 } : p)) });
    expect(seen(s, departure('founder-breakup'))).toBe(true);
  });

  it('visa and personal events', () => {
    const s = withState(base, { team: base.team.map((p) => (p.role === 'cofounder' ? { ...p, traits: ['visa' as const] } : p)) });
    expect(seen(s, departure('visa-personal'), 6000)).toBe(true);
  });

  it('ends the run if the lead founder burns out', () => {
    const s = withState(base, { team: base.team.map((p, i) => (i === 0 ? { ...p, morale: 0 } : p)) });
    const r = weeklyTick(s, 'travel');
    expect(r.state.phase).toBe('ended');
    expect(r.state.result).toMatchObject({ exit: 'shutdown', cause: 'founder-burnout' });
  });

  it('offers a counter-offer when someone is thinking of leaving, and it can work or fail', () => {
    const s0 = withState(base, { week: 30, weather: 'funding-winter', perkEffect: 0 });
    let warned: GameState | undefined;
    for (let seed = 1; seed < 5000 && !warned; seed++) {
      const r = weeklyTick(withState(s0, { rng: seed * 104729 }), 'rest');
      if (r.state.phase === 'departure') warned = r.state;
    }
    expect(warned).toBeDefined();
    const w = warned!;
    expect(w.departure).not.toBeNull();
    // the player may refuse (the person leaves)
    const none = step(w, { type: 'counterOffer', offer: 'none' }).state;
    expect(none.team.find((p) => p.id === w.departure!.personId)!.active).toBe(false);
    // or pay: across seeds both outcomes occur and the cash is spent
    const outcomes = new Set<boolean>();
    for (let seed = 1; seed < 200; seed++) {
      const r = step(withState(w, { rng: seed * 31 }), { type: 'counterOffer', offer: 'cash' });
      const e = r.log.find((l) => l.type === 'counter-offer');
      if (e && e.type === 'counter-offer') {
        outcomes.add(e.success);
        expect(r.state.cash).toBe(w.cash - w.departure!.cashOffer);
      }
    }
    expect(outcomes.has(true)).toBe(true);
    expect(outcomes.has(false)).toBe(true);
  });

  it('moves a leaver\'s equity to the team and keeps a share outside', () => {
    const s0 = withState(base, { team: base.team.map((p, i) => (i === 1 ? { ...p, morale: 1 } : p)) });
    const before = s0.team[1].equity;
    const r = weeklyTick(s0, 'travel').state;
    const total = r.team.reduce((a, p) => a + p.equity, 0) + r.capTable.investors + r.capTable.others;
    expect(total).toBeCloseTo(100, 6);
    expect(r.capTable.others).toBeCloseTo(before * T.leaverKeeps, 6);
  });
});

const burnOf = (st: GameState): number => moneyOf(st).burnPerWeek;

describe('perks: the trade-off', () => {
  const s = trailGame(2);
  const perksOn = withState(s, { perks: ['health', 'flexible', 'learning'], perkEffect: 5.3 });
  const perksOff = withState(s, { perks: [], perkEffect: 0 });
  const p = (st: GameState) => st.team[1];

  it('too few perks raise poaching and big-company risk', () => {
    expect(departureRisks(perksOff, p(perksOff))['poached']).toBeGreaterThan(departureRisks(perksOn, p(perksOn))['poached']);
    expect(departureRisks(perksOff, p(perksOff))['big-company']).toBeGreaterThan(departureRisks(perksOn, p(perksOn))['big-company']);
  });

  it('too few perks wear morale down over time', () => {
    let a = perksOn;
    let b = perksOff;
    for (let i = 0; i < 20; i++) {
      a = weeklyTick(a, 'activity').state;
      b = weeklyTick(b, 'activity').state;
    }
    const avg = (st: GameState) => st.team.reduce((x, q) => x + q.morale, 0) / st.team.length;
    expect(avg(b)).toBeLessThan(avg(a));
  });

  it('too many perks raise the burn rate', () => {
    const all = withState(s, { perks: ['health', 'flexible', 'lunch', 'learning', 'retirement', 'offsites', 'office', 'refreshers'] });
    expect(burnOf(all)).toBeGreaterThan(burnOf(perksOn));
    expect(burnOf(perksOn)).toBeGreaterThan(burnOf(perksOff));
  });

  it('responds to a perk change with a delay', () => {
    const changed = step(perksOff, { type: 'setPerks', perks: ['health', 'flexible', 'learning'] }).state;
    expect(changed.perkEffect).toBe(0);
    const later = weeklyTick(changed, 'activity').state;
    expect(later.perkEffect).toBeGreaterThan(0);
    expect(later.perkEffect).toBeLessThan(5.3);
  });
});

describe('hiring and equity', () => {
  it('allows only cofounders until the seed round', () => {
    const s = trailGame(4);
    expect(s.hiringOpen).toBe(false);
    const r = step(s, { type: 'hire', kind: 'engineer' });
    expect(r.state).toBe(s);
    expect(r.log[0]).toMatchObject({ type: 'rejected', reason: 'hiring-closed' });
    expect(s.team.every((q) => q.role !== 'hire')).toBe(true);
  });

  it('opens hiring at the Seed Round landmark and then hires (a fee, a grant, dilution)', () => {
    let s = trailGame(11);
    s = withState(s, {
      traction: 519,
      visited: ['kitchen-table', 'incorporation', 'coworking-space', 'prototype-ridge', 'first-real-user', 'demo-day', 'launch-day', 'preseed-river', 'first-paying-customer'],
      cash: 500000,
    });
    s = step(s, { type: 'travel' }).state;
    while (s.phase === 'event' || s.phase === 'departure') s = step(s, s.phase === 'event' ? { type: 'chooseEvent', choice: 0 } : { type: 'counterOffer', offer: 'none' }).state;
    expect(s.visited).toContain('seed-round');
    expect(s.hiringOpen).toBe(true);
    s = step(s, { type: 'continue' }).state;
    let hired: GameState | undefined;
    for (let seed = 1; seed < 40 && !hired; seed++) {
      const r = step(withState(s, { rng: seed * 13 }), { type: 'hire', kind: 'engineer' });
      if (r.log.some((l) => l.type === 'hired')) hired = r.state;
    }
    expect(hired).toBeDefined();
    const h = hired!;
    expect(h.team.some((q) => q.role === 'hire')).toBe(true);
    const total = h.team.reduce((a, q) => a + (q.active ? q.equity : 0), 0) + h.capTable.investors + h.capTable.others;
    expect(total).toBeCloseTo(100, 6);
    expect(h.cash).toBeLessThan(s.cash);
  });

  it('splits equity evenly by default and by the setup when given', () => {
    const even = newGame(setupOf(), 1);
    expect(even.team.map((p) => p.equity).every((e) => Math.abs(e - 100 / 3) < 1e-9)).toBe(true);
    const custom = newGame({ ...setupOf(), equitySplit: [50, 30, 20] }, 1);
    expect(custom.team.map((p) => p.equity)).toEqual([50, 30, 20]);
  });

  it('dilutes everyone proportionally when a round closes', () => {
    const s = newGame({ ...setupOf(), equitySplit: [50, 30, 20] }, 1);
    const raised = step(s, { type: 'raiseFriendsFamily' }).state;
    const f = 1 - T.friendsFamilyDilution / 100;
    expect(raised.team[0].equity).toBeCloseTo(50 * f, 9);
    expect(raised.team[1].equity).toBeCloseTo(30 * f, 9);
    expect(raised.team[2].equity).toBeCloseTo(20 * f, 9);
    expect(raised.capTable.investors).toBeCloseTo(T.friendsFamilyDilution, 9);
    expect(raised.cash).toBe(s.cash + T.friendsFamilyAmount);
    // a second raise is refused
    expect(step(raised, { type: 'raiseFriendsFamily' }).state).toBe(raised);
  });
});
