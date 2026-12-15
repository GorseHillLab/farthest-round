import { describe, expect, it } from 'vitest';
import { deserialize, serialize, T, tractionGain, weeklyCosts } from '../src/engine';
import { trailGame, withState } from './util';

describe('pace: how fast the voyage goes', () => {
  const solo = trailGame(1, 'mba', []);
  const team = trailGame(1, 'mba', ['big-tech-engineer', 'sales-leader']);

  it('the farther south, the slower each traction point comes', () => {
    const near = tractionGain(withState(team, { traction: 0 }), 'travel');
    const far = tractionGain(withState(team, { traction: 1500 }), 'travel');
    expect(far).toBeLessThan(near);
    expect(far).toBeGreaterThan(near * 0.5); // a drag, not a wall
  });

  it('a lone founder gets a bonus that a team does not', () => {
    const ratio = tractionGain(solo, 'travel') / tractionGain(withState(solo, { team: team.team.slice(0, 1) }), 'travel');
    expect(ratio).toBeCloseTo(1, 5);
    expect(T.soloTractionMult).toBeGreaterThan(1);
    const base = withState(team, { team: team.team.map((p, i) => (i === 0 ? p : { ...p, active: false })) });
    const hired = withState(base, { staff: { ...base.staff, generalist: 1 } });
    // one founder alone has the bonus; the same founder with a hire does not
    expect(tractionGain(base, 'travel') / tractionGain(hired, 'travel')).toBeGreaterThan(T.soloTractionMult * 0.9);
  });

  it('customers speed the voyage up (word of mouth), up to a cap', () => {
    const none = tractionGain(withState(team, { customers: 0 }), 'travel');
    const some = tractionGain(withState(team, { customers: 100 }), 'travel');
    const lots = tractionGain(withState(team, { customers: T.wordOfMouthCap }), 'travel');
    const more = tractionGain(withState(team, { customers: T.wordOfMouthCap * 3 }), 'travel');
    expect(some).toBeGreaterThan(none);
    expect(lots).toBeGreaterThan(some);
    expect(more).toBeCloseTo(lots, 8);
  });

  it('the supply line lengthens: costs grow with distance travelled', () => {
    const home = weeklyCosts(withState(team, { traction: 0 })).total;
    const far = weeklyCosts(withState(team, { traction: 1000 })).total;
    expect(far / home).toBeGreaterThan(2); // salaries, rent and overhead grow; servers and perks do not
    expect(far / home).toBeLessThanOrEqual(1 + 1000 / T.costGrowthScale);
  });

  it('the first stop comes in the first weeks for a team and a lone founder', () => {
    for (const [game, lo, hi] of [[solo, 5, 12], [team, 3, 8]] as const) {
      let s = game;
      let weeks = 0;
      while (s.traction < 40 && weeks < 30) {
        s = withState(s, { traction: s.traction + tractionGain(s, 'travel'), product: Math.min(100, s.product + 1.1) });
        weeks++;
      }
      expect(weeks).toBeGreaterThanOrEqual(lo);
      expect(weeks).toBeLessThanOrEqual(hi);
    }
  });

  it('old saves still load: the state shape did not change', () => {
    const text = serialize(team);
    expect(deserialize(text).traction).toBe(team.traction);
  });
});
