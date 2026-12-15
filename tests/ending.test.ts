import { describe, expect, it } from 'vitest';
import { LANDMARKS } from '../src/content/landmarks';
import { computeScore, everyoneHome, isCrewEnding, isSuccess, newGame, step, T } from '../src/engine';
import { departureRisks } from '../src/engine/people';
import type { GameState } from '../src/engine';
import { playRun, STRATEGIES } from '../sim/bots';
import type { RunOutcome } from '../sim/bots';
import { setupOf, trailGame, withState } from './util';

/** A run one step from the far shore, with the whole crew aboard and fair spirits, but a weak company. */
function nearTheEnd(patch: Partial<GameState> = {}): GameState {
  return withState(trailGame(3), {
    traction: 1999,
    week: 90,
    visited: LANDMARKS.filter((l) => l.at < 2000 && (!l.routes || l.routes.includes('main'))).map((l) => l.id),
    contractRevenue: 0,
    product: 30,
    cash: 50_000,
    ...patch,
  });
}

function withMorale(s: GameState, morale: number): GameState {
  const c = structuredClone(s);
  for (const p of c.team) p.morale = morale;
  return c;
}

describe('Everyone comes home', () => {
  it('ends at the far shore when nobody has left and spirits are fair', () => {
    const s = withMorale(nearTheEnd(), 70);
    expect(everyoneHome(s)).toBe(true);
    const done = step(s, { type: 'travel' }).state;
    expect(done.result).toMatchObject({ exit: 'everyone-home', cause: 'whole-crew-home' });
    expect(isCrewEnding('everyone-home')).toBe(true);
    expect(isSuccess('everyone-home')).toBe(false);
  });

  it('does not happen when someone has left, spirits are poor, or the founder is alone', () => {
    const left = withMorale(nearTheEnd({ departures: [{ week: 30, name: 'Partner 1', reason: 'poached', role: 'cofounder' }] }), 70);
    expect(step(left, { type: 'travel' }).state.result?.exit).toBe('acquisition');
    const gloomy = withMorale(nearTheEnd(), T.crewMinMorale - 5);
    expect(step(gloomy, { type: 'travel' }).state.result?.exit).toBe('acquisition');
    const alone = withMorale(withState(newGame(setupOf('mba', []), 3), {}), 70);
    expect(everyoneHome(alone)).toBe(false);
  });

  it('a strong company still plants the flag (IPO) even with the whole crew aboard', () => {
    const s = withMorale(nearTheEnd({ contractRevenue: T.ipoMinRevenueWeekly * 2, product: 80, cash: 9e6 }), 80);
    expect(step(s, { type: 'travel' }).state.result?.exit).toBe('ipo');
  });

  it('scores for the crew, not the valuation, with the background multiplier applied', () => {
    const s = withMorale(nearTheEnd(), 70);
    const score = computeScore(s, 'everyone-home', 0);
    expect(score.exitValue).toBe(0);
    expect(score.equityValue).toBe(0);
    expect(score.crew).toBe(s.team.length * T.crewSurvivorPoints + s.week * T.crewWeekPoints);
    expect(score.health).toBe(Math.round(70 * T.crewMoralePoints));
    expect(score.total).toBe(Math.round(score.subtotal * score.multiplier));
  });

  it('scores more with more survivors, higher morale, a longer time together and more cash', () => {
    const base = withMorale(nearTheEnd(), 60);
    const total = (s: GameState) => computeScore(s, 'everyone-home', 0).subtotal;
    expect(total(withMorale(base, 90))).toBeGreaterThan(total(base));
    expect(total(withState(base, { week: base.week + 20 }))).toBeGreaterThan(total(base));
    expect(total(withState(base, { cash: base.cash + 100_000 }))).toBeGreaterThan(total(base));
    const bigger = structuredClone(base);
    bigger.staff.engineer += 2;
    expect(total(bigger)).toBeGreaterThan(total(base));
  });

  it('a settled crew (good spirits, enough perks) is far less likely to be lured away', () => {
    const sum = (s: GameState) => Object.values(departureRisks(s, s.team[1])).reduce((a, b) => a + b, 0);
    const base = withState(trailGame(3), { perkEffect: T.perkNeed + 1 });
    const settled = withMorale(base, T.contentMorale + 10);
    const gloomy = withMorale(base, T.contentMorale - 10);
    expect(sum(settled)).toBeLessThan(sum(gloomy) * 0.5);
    const unlooked = withMorale(withState(base, { perkEffect: 0 }), 90);
    expect(sum(unlooked)).toBeGreaterThan(sum(settled) * 2);
  });

  it('is not the easiest road to a high score: a great IPO beats it by a wide margin', () => {
    const crew = withMorale(nearTheEnd({ cash: 200_000, product: 60, customers: 60 }), 85);
    const crewScore = computeScore(crew, 'everyone-home', 0).total;
    const great = withMorale(nearTheEnd({ contractRevenue: 60_000, product: 85, customers: 300, cash: 3e6 }), 85);
    const ipo = step(great, { type: 'travel' }).state;
    expect(ipo.result?.exit).toBe('ipo');
    expect(ipo.result!.score.total).toBeGreaterThan(crewScore * 2);
  });

  it('a crew-first bot reaches it in a full run (deterministic seeds)', () => {
    const strat = STRATEGIES.find((s) => s.name === 'crew-first')!;
    const outcomes: RunOutcome[] = [];
    for (let seed = 1; seed <= 150 && !outcomes.some((o) => o.exit === 'everyone-home'); seed++) {
      outcomes.push(playRun('serial-founder', 5, seed, strat));
    }
    const home = outcomes.find((o) => o.exit === 'everyone-home');
    expect(home).toBeDefined();
    expect(home!.departures).toEqual([]);
    expect(home!.cause).toBe('whole-crew-home');
  });
});
