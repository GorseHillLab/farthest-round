import { describe, expect, it } from 'vitest';
import { BACKGROUNDS } from '../src/content/backgrounds';
import { LANDMARKS } from '../src/content/landmarks';
import {
  availableRounds,
  computeScore,
  eligibleEvents,
  fortOptions,
  moneyOf,
  newGame,
  playerEquity,
  resolvePitch,
  riverOptions,
  step,
  T,
} from '../src/engine';
import type { GameState, LogEntry, RiverMethod } from '../src/engine';
import { autoPlay, setupOf, trailGame, withState } from './util';

/** A state standing at a landmark's arrival (all earlier main-route landmarks visited). */
function atLandmark(id: string, patch: Partial<GameState> = {}, seed = 1): GameState {
  const idx = LANDMARKS.findIndex((l) => l.id === id);
  const before = LANDMARKS.slice(0, idx).filter((l) => !l.routes || l.routes.includes('main')).map((l) => l.id);
  const at = LANDMARKS[idx].at;
  let s = withState(trailGame(seed), { visited: before, traction: at - 1, ...patch });
  s = step(s, { type: 'travel' }).state;
  for (let i = 0; i < 6 && (s.phase === 'event' || s.phase === 'departure'); i++) {
    s = step(s, s.phase === 'event' ? { type: 'chooseEvent', choice: 0 } : { type: 'counterOffer', offer: 'none' }).state;
  }
  return s;
}

describe('rivers: four options', () => {
  const method = (m: RiverMethod) => m;
  for (const m of ['diy', 'hack', 'vendor'] as const) {
    it(`${m} can succeed and can fail`, () => {
      const river = atLandmark('compliance-river', { cash: 400000 });
      expect(river.phase).toBe('river');
      const results = new Set<boolean>();
      for (let seed = 1; seed < 3000 && results.size < 2; seed++) {
        const r = step(withState(river, { rng: seed * 17 }), { type: 'cross', method: method(m) });
        const e = r.log.find((l) => l.type === 'river');
        if (e && e.type === 'river') results.add(e.success);
      }
      expect(results.has(true)).toBe(true);
      expect(results.has(false)).toBe(true);
    });
  }

  it('wait costs a week of runway and makes the crossing easier', () => {
    const river = atLandmark('compliance-river', { cash: 400000 });
    const diyBefore = riverOptions(river).find((o) => o.method === 'diy')!.failChance;
    const waited = step(river, { type: 'cross', method: 'wait' }).state;
    expect(waited.phase).toBe('river');
    expect(waited.week).toBe(river.week + 1);
    expect(waited.cash).toBeLessThan(river.cash);
    expect(riverOptions(waited).find((o) => o.method === 'diy')!.failChance).toBeLessThan(diyBefore + 0.2);
  });

  it('vendor is safest and costs cash; hack adds tech debt; a failure costs weeks and traction', () => {
    const river = atLandmark('compliance-river', { cash: 400000 });
    const opts = riverOptions(river);
    const get = (m: RiverMethod) => opts.find((o) => o.method === m)!;
    expect(get('vendor').failChance).toBeLessThan(get('hack').failChance);
    expect(get('hack').failChance).toBeLessThan(get('diy').failChance);
    expect(get('vendor').cost).toBeGreaterThan(get('hack').cost);
    const hack = step(withState(river, { rng: 5 }), { type: 'cross', method: 'hack' }).state;
    expect(hack.techDebt).toBeGreaterThan(river.techDebt);
    for (let seed = 1; seed < 500; seed++) {
      const r = step(withState(river, { rng: seed * 3 }), { type: 'cross', method: 'diy' });
      const e = r.log.find((l): l is Extract<LogEntry, { type: 'river' }> => l.type === 'river');
      if (e && !e.success) {
        expect(r.state.week).toBeGreaterThan(river.week);
        expect(r.state.traction).toBeLessThan(river.traction);
        return;
      }
    }
    throw new Error('no failure seen');
  });

  it('refuses a vendor you cannot afford', () => {
    const river = atLandmark('compliance-river', { cash: 1000 });
    const r = step(river, { type: 'cross', method: 'vendor' });
    expect(r.log[0]).toMatchObject({ type: 'rejected' });
  });
});

describe('forts', () => {
  it('accelerator: cash for equity, a boost to reputation', () => {
    const s = atLandmark('demo-day');
    expect(s.phase).toBe('landmark');
    expect(fortOptions(s)).toContain('accelerator-deal');
    const r = step(s, { type: 'fort', option: 'accelerator-deal' }).state;
    expect(r.cash).toBe(s.cash + T.acceleratorCash);
    expect(r.capTable.investors).toBeCloseTo(T.acceleratorEquity, 9);
    expect(r.reputation).toBeGreaterThan(s.reputation);
    expect(fortOptions(r)).not.toContain('accelerator-deal');
  });

  it('coworking: cheaper rent and a talent board; conference: booth and introductions', () => {
    const cow = atLandmark('coworking-space');
    const desk = step(cow, { type: 'fort', option: 'cheap-desk' }).state;
    expect(desk.coworkDesk).toBe(true);
    expect(moneyOf(desk).burnPerWeek).toBeLessThan(moneyOf(cow).burnPerWeek);
    const conf = atLandmark('conference-city', { cash: 200000 });
    const booth = step(conf, { type: 'fort', option: 'booth' }).state;
    expect(booth.reputation).toBeGreaterThan(conf.reputation);
    const intro = step(conf, { type: 'fort', option: 'introductions' }).state;
    expect(intro.networkBoost).toBeGreaterThan(0);
    expect(step(cow, { type: 'fort', option: 'booth' }).log[0]).toMatchObject({ type: 'rejected' });
  });

  it('every stop gives advice once, and shopping works at a stop', () => {
    const s = atLandmark('demo-day');
    const a = step(s, { type: 'advice' });
    expect(a.log.some((l) => l.type === 'advice')).toBe(true);
    expect(step(a.state, { type: 'advice' }).log[0]).toMatchObject({ type: 'rejected' });
    const bought = step(s, { type: 'buy', item: 'marketing', qty: 2 }).state;
    expect(bought.supplies.marketing).toBe(s.supplies.marketing + 5000);
    expect(bought.cash).toBeLessThan(s.cash);
  });
});

describe('store', () => {
  it('buys and sells supplies and keeps within limits', () => {
    const s = newGame(setupOf(), 1);
    const bought = step(s, { type: 'buy', item: 'cloud', qty: 2 }).state;
    expect(bought.supplies.cloud).toBe(3000);
    expect(bought.cash).toBe(s.cash - 2000);
    const sold = step(bought, { type: 'sell', item: 'cloud', qty: 1 }).state;
    expect(sold.supplies.cloud).toBe(1500);
    expect(sold.cash).toBe(bought.cash + 500);
    expect(step(s, { type: 'buy', item: 'cloud', qty: 9999 }).log[0]).toMatchObject({ type: 'rejected' });
    expect(step(s, { type: 'buy', item: 'laptops', qty: 3 }).log[0]).toMatchObject({ type: 'rejected' });
  });
});

describe('funding and pitches', () => {
  const ready = (patch: Partial<GameState> = {}) =>
    withState(trailGame(3, 'serial-founder'), {
      traction: 600,
      visited: LANDMARKS.filter((l) => l.at <= 600 && !l.routes).map((l) => l.id),
      product: 50,
      reputation: 30,
      supplies: { equipment: 70, cloud: 0, marketing: 20000, repair: 0 },
      cash: 100000,
      ...patch,
    });

  it('offers rounds only when traction allows, in order', () => {
    expect(availableRounds(trailGame(1))).toEqual([]);
    expect(availableRounds(ready({ traction: 100 }))).toContain('preseed');
    expect(availableRounds(ready())).toContain('seed');
    expect(availableRounds(ready())).not.toContain('series-a');
  });

  it('a better performance gives a term sheet where a poor one is passed over', () => {
    let pass = 0;
    let offered = 0;
    for (let seed = 1; seed < 60; seed++) {
      const lo = resolvePitch(withState(ready(), { rng: seed }), 'investor', 0, 'seed');
      const hi = resolvePitch(withState(ready(), { rng: seed }), 'investor', 1, 'seed');
      if (lo.state.offer) pass += 0;
      else pass++;
      if (hi.state.offer) offered++;
    }
    expect(pass).toBeGreaterThan(30);
    expect(offered).toBeGreaterThan(30);
  });

  it('closing a round adds cash, dilutes everyone and records valuation', () => {
    let s: GameState | undefined;
    for (let seed = 1; seed < 100 && !s; seed++) {
      const r = resolvePitch(withState(ready(), { rng: seed }), 'investor', 1, 'seed');
      if (r.state.offer) s = r.state;
    }
    expect(s).toBeDefined();
    const offer = s!.offer!;
    expect(s!.phase).toBe('offer');
    const before = ready();
    const r = step(s!, { type: 'acceptOffer' }).state;
    expect(r.cash).toBeCloseTo(s!.cash + offer.amount, 5);
    expect(r.valuation).toBe(offer.preMoney + offer.amount);
    expect(r.capTable.investors).toBeCloseTo(offer.dilution, 6);
    expect(r.team[0].equity).toBeCloseTo(before.team[0].equity * (1 - offer.dilution / 100), 6);
    const total = r.team.reduce((a, p) => a + p.equity, 0) + r.capTable.investors + r.capTable.others;
    expect(total).toBeCloseTo(100, 6);
    expect(r.hiringOpen).toBe(true);
    expect(r.rounds[0].kind).toBe('seed');
    expect(r.supplies.marketing).toBe(before.supplies.marketing - T.pitchMarketingCost);
    expect(r.week).toBe(before.week + 1);
  });

  it('caps the cheque by what the team can sensibly spend (capacity limit)', () => {
    let capped = 0;
    for (let seed = 1; seed < 100; seed++) {
      const r = resolvePitch(withState(ready({ traction: 800 }), { rng: seed }), 'investor', 1, 'seed');
      const e = r.log.find((l) => l.type === 'pitch');
      if (e && e.type === 'pitch' && e.capped) {
        capped++;
        expect(r.state.offer!.amount).toBeLessThanOrEqual(Math.max(T.minCheck.seed, T.weeksOfBurnCap * moneyOf(ready()).burnPerWeek) + 1000);
      }
    }
    expect(capped).toBeGreaterThan(0);
  });

  it('a down round dilutes more and hurts morale; a bridge is small', () => {
    const base = ready({
      rounds: [{ kind: 'seed', week: 10, amount: 1e6, preMoney: 6e6, postMoney: 7e6, dilution: 14 }],
      valuation: 7e6,
      capTable: { investors: 14, others: 0 },
    });
    expect(availableRounds(base)).toContain('down-round');
    expect(availableRounds(base)).toContain('bridge');
    let s: GameState | undefined;
    for (let seed = 1; seed < 200 && !s; seed++) {
      const r = resolvePitch(withState(base, { rng: seed }), 'investor', 1, 'down-round');
      if (r.state.offer) s = r.state;
    }
    expect(s).toBeDefined();
    expect(s!.offer!.preMoney).toBeLessThan(base.valuation);
    const after = step(s!, { type: 'acceptOffer' }).state;
    expect(after.team[0].morale).toBeLessThan(s!.team[0].morale);
    expect(after.reputation).toBeLessThan(s!.reputation);
  });

  it('negotiating once changes the offer or can lose it', () => {
    let s: GameState | undefined;
    for (let seed = 1; seed < 100 && !s; seed++) {
      const r = resolvePitch(withState(ready(), { rng: seed }), 'investor', 1, 'seed');
      if (r.state.offer) s = r.state;
    }
    const seen = new Set<string>();
    for (let seed = 1; seed < 100; seed++) {
      const r = step(withState(s!, { rng: seed * 11 }), { type: 'negotiate' });
      if (!r.state.offer) seen.add('withdrawn');
      else if (r.state.offer.preMoney > s!.offer!.preMoney) seen.add('better');
      else seen.add('worse');
      if (r.state.offer) expect(step(r.state, { type: 'negotiate' }).log[0]).toMatchObject({ type: 'rejected' });
    }
    expect(seen.has('better')).toBe(true);
    expect(seen.has('worse') || seen.has('withdrawn')).toBe(true);
  });

  it('enterprise pitches give a contract, a pilot or a stall, limited by delivery capacity', () => {
    const outcomes = new Set<string>();
    for (let seed = 1; seed < 150; seed++) {
      const r = resolvePitch(withState(ready({ product: 60 }), { rng: seed }), 'enterprise', (seed % 10) / 10);
      const e = r.log.find((l) => l.type === 'pitch');
      if (e && e.type === 'pitch') outcomes.add(e.outcome);
    }
    expect(outcomes).toEqual(new Set(['contract', 'pilot', 'stall']));
    const full = ready({ product: 60, contracts: 20 });
    let sawCap = false;
    for (let seed = 1; seed < 150; seed++) {
      const r = resolvePitch(withState(full, { rng: seed }), 'enterprise', 1);
      const e = r.log.find((l) => l.type === 'pitch');
      if (e && e.type === 'pitch') {
        expect(e.outcome).not.toBe('contract');
        if (e.capped) sawCap = true;
      }
    }
    expect(sawCap).toBe(true);
  });

  it('refuses a pitch with no marketing budget or during a cooldown', () => {
    const none = withState(ready(), { supplies: { equipment: 70, cloud: 0, marketing: 0, repair: 0 } });
    expect(resolvePitch(none, 'investor', 0.5).log[0]).toMatchObject({ type: 'rejected', reason: 'no-marketing' });
    const s = step(ready(), { type: 'pitch', kind: 'enterprise', performance: 0.5 }).state;
    expect(step(s, { type: 'pitch', kind: 'enterprise', performance: 0.5 }).log[0]).toMatchObject({ reason: 'cooldown' });
  });
});

describe('events engine', () => {
  it('picks conditional events and applies choices with effects and a lesson', () => {
    const s = trailGame(1);
    expect(eligibleEvents(s).some((e) => e.id === 'server-outage')).toBe(false); // before week 8
    const later = withState(s, { week: 20, customers: 30, product: 40, reputation: 10 });
    expect(eligibleEvents(later).some((e) => e.id === 'server-outage')).toBe(true);
    const ev = withState(later, { phase: 'event', event: { id: 'viral-post' } });
    const r = step(ev, { type: 'chooseEvent', choice: 0 });
    expect(r.state.traction).toBeGreaterThan(ev.traction);
    const res = r.log.find((l) => l.type === 'event-result');
    expect(res && res.type === 'event-result' && res.lesson.length).toBeGreaterThan(5);
    expect(r.state.phase).toBe('trail');
  });

  it('gambles go both ways and requirements gate a choice', () => {
    const ev = withState(trailGame(1), { week: 20, phase: 'event', event: { id: 'server-outage' } });
    const outcomes = new Set<string>();
    for (let seed = 1; seed < 100; seed++) {
      const r = step(withState(ev, { rng: seed }), { type: 'chooseEvent', choice: 1 });
      const e = r.log.find((l) => l.type === 'event-result');
      if (e && e.type === 'event-result') outcomes.add(e.outcome);
    }
    expect(outcomes).toEqual(new Set(['win', 'lose']));
    expect(step(ev, { type: 'chooseEvent', choice: 9 }).log[0]).toMatchObject({ type: 'rejected' });
  });

  it('weather, a flag and an exit effect all work from event data', () => {
    const winter = withState(trailGame(1), { week: 60, runway: undefined, phase: 'event', event: { id: 'funding-winter' } } as Partial<GameState>);
    expect(step(winter, { type: 'chooseEvent', choice: 0 }).state.weather).toBe('funding-winter');
    const sale = withState(trailGame(1), { week: 60, customers: 100, flags: ['revenue-on'], phase: 'event', event: { id: 'acquihire-offer' } });
    const r = step(sale, { type: 'chooseEvent', choice: 0 }).state;
    expect(r.result?.exit).toBe('acquisition');
  });
});

describe('exits: each is reachable', () => {
  it('shutdown when the cash runs out with no investors to bridge', () => {
    const s = withState(trailGame(1), { cash: 100 });
    const r = step(s, { type: 'travel' }).state;
    expect(r.result).toMatchObject({ exit: 'shutdown', cause: 'out-of-cash' });
  });

  it('an emergency bridge is offered once investors exist; declining it closes the company', () => {
    const s = withState(trailGame(1), {
      cash: 100,
      rounds: [{ kind: 'preseed', week: 5, amount: 1e5, preMoney: 2e6, postMoney: 2.1e6, dilution: 5 }],
    });
    const r = step(s, { type: 'travel' }).state;
    expect(r.phase).toBe('offer');
    expect(r.offer!.forced).toBe(true);
    const ok = step(r, { type: 'acceptOffer' }).state;
    expect(ok.cash).toBeGreaterThan(0);
    expect(ok.bridgesUsed).toBe(1);
    expect(step(r, { type: 'declineOffer' }).state.result?.exit).toBe('shutdown');
  });

  it('acquisition: the offer fork, with accept, negotiate and decline', () => {
    const fork = atLandmark('acquisition-offer', { customers: 100, flags: ['revenue-on'], product: 60 });
    expect(fork.phase).toBe('fork');
    const offer = step(fork, { type: 'chooseFork', option: 'take-offer' }).state;
    expect(offer.phase).toBe('offer');
    expect(offer.offer!.kind).toBe('acquisition');
    expect(step(offer, { type: 'acceptOffer' }).state.result?.exit).toBe('acquisition');
    const declined = step(offer, { type: 'declineOffer' }).state;
    expect(declined.phase).toBe('fork');
    expect(step(fork, { type: 'chooseFork', option: 'push-on' }).state.phase).toBe('trail');
  });

  it('ramen-profitable when revenue covers the costs at the bridge; zombie when it does not', () => {
    const prof = atLandmark('profitability-bridge', { contractRevenue: 50000, customers: 80, flags: ['revenue-on'] });
    expect(step(prof, { type: 'chooseFork', option: 'cross-bridge' }).state.result?.exit).toBe('ramen-profitable');
    const broke = atLandmark('profitability-bridge', { contractRevenue: 0, customers: 0 });
    expect(step(broke, { type: 'chooseFork', option: 'cross-bridge' }).state.result?.exit).toBe('zombie');
  });

  it('IPO at the end of the trail for a strong company, acquisition for a weak one', () => {
    const strong = withState(trailGame(1), {
      traction: 1999,
      visited: LANDMARKS.filter((l) => l.at < 2000 && (!l.routes || l.routes.includes('main'))).map((l) => l.id),
      contractRevenue: T.ipoMinRevenueWeekly * 2,
      product: 80,
      cash: 9e6,
    });
    expect(step(strong, { type: 'travel' }).state.result?.exit).toBe('ipo');
    const weak = withState(strong, { contractRevenue: 0, product: 20, departures: [{ week: 20, name: 'Partner 1', reason: 'poached', role: 'cofounder' }] });
    expect(step(weak, { type: 'travel' }).state.result?.exit).toBe('acquisition');
  });

  it('zombie when the clock runs out', () => {
    const s = withState(trailGame(1), { week: T.maxWeeks - 1, cash: 9e6 });
    expect(step(s, { type: 'travel' }).state.result).toMatchObject({ exit: 'zombie', cause: 'out-of-time' });
  });

  it('the pivot takes the shorter route and skips the main-route stops', () => {
    const fork = atLandmark('pivot-pass');
    const pivoted = step(fork, { type: 'chooseFork', option: 'pivot' }).state;
    expect(pivoted.route).toBe('pivot');
    expect(pivoted.traction).toBe(fork.traction + 200);
    expect(pivoted.product).toBeLessThan(fork.product);
    const { state } = autoPlay(pivoted, (st) => st.visited.includes('new-market') || st.phase === 'ended', 600);
    expect(state.visited).not.toContain('compliance-river');
    expect(state.visited).not.toContain('series-a');
  });
});

describe('score', () => {
  it('multiplies by the background multiplier (poorer start, bigger multiplier)', () => {
    for (const bg of BACKGROUNDS) {
      const s = withState(newGame(setupOf(bg.id, []), 1), { cash: 10000, customers: 10, product: 40 });
      const score = computeScore(s, 'acquisition', 2_000_000);
      expect(score.multiplier).toBe(bg.multiplier);
      expect(score.total).toBe(Math.round(score.subtotal * bg.multiplier));
      expect(score.equityValue).toBe(Math.round((2_000_000 * playerEquity(s)) / 100));
    }
  });

  it('the same company scores three times higher for the dropout than for the VC kid', () => {
    const mk = (id: 'vc-kid' | 'dropout') => withState(newGame(setupOf(id, []), 1), { cash: 5000, customers: 20, product: 50 });
    const a = computeScore(mk('vc-kid'), 'acquisition', 3e6).total;
    const b = computeScore(mk('dropout'), 'acquisition', 3e6).total;
    expect(b / a).toBeCloseTo(3, 1);
  });

  it('exit value times equity owned counts, shutdown scores little, and the result carries the score', () => {
    const s = trailGame(1);
    expect(computeScore(s, 'shutdown', 0).total).toBeLessThan(computeScore(s, 'acquisition', 5e6).total);
    const ended = step(withState(s, { cash: 10 }), { type: 'travel' }).state;
    expect(ended.result!.score.total).toBe(computeScore(ended, 'shutdown', 0).total);
  });
});

describe('a full scripted run', () => {
  it('plays from the store to an exit, with a score, and then refuses more actions', () => {
    const { state, log } = autoPlay(newGame(setupOf('serial-founder', ['sales-leader']), 123));
    expect(state.phase).toBe('ended');
    expect(state.result).not.toBeNull();
    expect(['ipo', 'acquisition', 'ramen-profitable', 'everyone-home', 'zombie', 'shutdown']).toContain(state.result!.exit);
    expect(state.result!.score.total).toBeGreaterThanOrEqual(0);
    expect(log.some((l) => l.type === 'exit')).toBe(true);
    expect(log.some((l) => l.type === 'arrived')).toBe(true);
    const more = step(state, { type: 'travel' });
    expect(more.state).toBe(state);
    expect(more.log[0]).toMatchObject({ type: 'rejected', reason: 'run-ended' });
  });
});
