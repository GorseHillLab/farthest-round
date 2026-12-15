import { describe, expect, it } from 'vitest';
import { ADVICE } from '../src/content/advice';
import {
  BURN_DISPLAY,
  DEPARTURE_DISPLAY,
  EXIT_DISPLAY,
  FORT_OPTION_DISPLAY,
  HEALTH_DISPLAY,
  HIRE_KIND_DISPLAY,
  PACE_DISPLAY,
  PITCH_DISPLAY,
  rationLine,
  RIVER_METHOD_DISPLAY,
  ROUND_DISPLAY,
  SKILL_DISPLAY,
  STOP_KIND_DISPLAY,
  SUPPLY_DISPLAY,
  WEATHER_DISPLAY,
} from '../src/content/display';
import { EVENTS } from '../src/content/events';
import { HISTORY, LESSONS, lessonsFor, WANTED_AD, formatFact } from '../src/content/lessons';
import { LANDMARKS } from '../src/content/landmarks';
import { PERKS } from '../src/content/perks';
import { STORE_ITEMS } from '../src/content/store';
import { deserialize, runFacts, serialize, step } from '../src/engine';
import type { RunFacts } from '../src/engine';
import { autoPlay, trailGame } from './util';

const every = (rec: Record<string, { name: string; plain: string }>) => {
  for (const v of Object.values(rec)) {
    expect(v.name.length).toBeGreaterThan(2);
    expect(v.plain.length).toBeGreaterThan(3);
  }
};

describe('display text', () => {
  it('has an expedition name and a plain startup meaning for every player-visible id', () => {
    for (const rec of [PACE_DISPLAY, BURN_DISPLAY, WEATHER_DISPLAY, HEALTH_DISPLAY, DEPARTURE_DISPLAY, EXIT_DISPLAY, SKILL_DISPLAY, SUPPLY_DISPLAY, STOP_KIND_DISPLAY, RIVER_METHOD_DISPLAY, PITCH_DISPLAY, ROUND_DISPLAY, FORT_OPTION_DISPLAY, HIRE_KIND_DISPLAY]) every(rec);
    expect(Object.keys(PACE_DISPLAY).sort()).toEqual(['crunch', 'death-march', 'sustainable']);
    expect(Object.keys(EXIT_DISPLAY)).toContain('everyone-home');
  });

  it('uses the ration, pace and sea words from the design', () => {
    expect(BURN_DISPLAY.lavish.name).toBe('Full rations');
    expect(BURN_DISPLAY.normal.name).toBe('Half rations');
    expect(BURN_DISPLAY.lean.name).toBe('Quarter rations');
    expect(PACE_DISPLAY['death-march'].name).toBe('Death march');
    expect(WEATHER_DISPLAY['funding-winter'].name).toBe('Polar winter');
    expect(rationLine('normal', 6400)).toBe('Half rations: burn $6,400 a week');
  });

  it('departures say who left, nobody dies, and every line names the person', () => {
    for (const d of Object.values(DEPARTURE_DISPLAY)) {
      expect(d.line).toContain('{name}');
      expect(d.line!.toLowerCase()).not.toMatch(/\bdied\b|\bdeath\b|\bdead\b|\bkilled\b/);
    }
  });

  it('every landmark, perk and store item carries its plain startup meaning', () => {
    for (const l of LANDMARKS) expect(l.plain && l.plain.length > 4, l.id).toBe(true);
    for (const p of PERKS) expect(p.plain && p.plain.length > 4, p.id).toBe(true);
    for (const i of STORE_ITEMS) expect(i.plain && i.plain.length > 4, i.id).toBe(true);
  });

  it('every stop kind with advice has at least five lines', () => {
    for (const lines of Object.values(ADVICE)) expect(lines!.length).toBeGreaterThanOrEqual(5);
  });
});

describe('the voyage', () => {
  it('has the expedition landmarks in order', () => {
    const names = LANDMARKS.filter((l) => !l.routes || l.routes.includes('main')).map((l) => l.name);
    for (const n of ['Home Port', 'The Pre-seed Ice', 'The Compliance Strait', 'Beset in the Pack', 'The Ship Is Crushed', 'The Boat Journey', 'Elephant Island', 'The Rescue']) expect(names).toContain(n);
    expect(names.indexOf('The Ship Is Crushed')).toBeLessThan(names.indexOf('The Boat Journey'));
    expect(names.indexOf('Elephant Island')).toBeLessThan(names.indexOf('The Rescue'));
  });

  it('both routes reach the far shore', () => {
    for (const route of ['main', 'pivot'] as const) {
      const on = LANDMARKS.filter((l) => (l.routes ?? ['main']).includes(route));
      expect(on[on.length - 1].kind).toBe('end');
    }
  });

  it('the boat journey adds a bridge of cash for equity, and staying together costs a week', () => {
    const l = LANDMARKS.find((x) => x.id === 'boat-journey')!;
    const send = l.fork!.find((o) => o.id === 'send-boat')!;
    expect(send.effects).toEqual(expect.arrayContaining([{ type: 'cash', amount: 100000 }]));
    const stay = l.fork!.find((o) => o.id === 'stay-together')!;
    expect(stay.effects).toEqual(expect.arrayContaining([{ type: 'weeks', amount: 1 }]));
  });
});

describe('events', () => {
  it('has about fifty more events than the first twelve', () => {
    expect(EVENTS.length).toBeGreaterThanOrEqual(62);
  });

  it('keeps ids unique, forced-only events out of the random pool, and gamble chances sane', () => {
    expect(new Set(EVENTS.map((e) => e.id)).size).toBe(EVENTS.length);
    const forced = EVENTS.find((e) => e.id === 'ship-crushed')!;
    expect(forced.conditions).toEqual([{ flag: 'forced-only', set: true }]);
    expect(LANDMARKS.some((l) => l.forceEvent === 'ship-crushed')).toBe(true);
    for (const e of EVENTS) for (const c of e.choices) if (c.gamble) expect(c.gamble.chance).toBeGreaterThan(0.1), expect(c.gamble.chance).toBeLessThan(0.9);
  });

  it('every choice leads somewhere: effects or a gamble with both branches described', () => {
    for (const e of EVENTS) for (const c of e.choices) expect(c.effects !== undefined || c.gamble !== undefined, `${e.id}: ${c.label}`).toBe(true);
  });

  it('has setbacks, windfalls and dilemmas, tied to weather, perks, hiring and the voyage', () => {
    const uses = (f: (e: (typeof EVENTS)[number]) => boolean) => EVENTS.filter(f).length;
    expect(uses((e) => JSON.stringify(e.conditions ?? []).includes('weather'))).toBeGreaterThanOrEqual(4);
    expect(uses((e) => JSON.stringify(e.conditions ?? []).includes('perkCount'))).toBeGreaterThanOrEqual(5);
    expect(uses((e) => JSON.stringify(e.conditions ?? []).includes('hiringOpen'))).toBeGreaterThanOrEqual(4);
    expect(uses((e) => JSON.stringify(e.conditions ?? []).includes('teamSize'))).toBeGreaterThanOrEqual(5);
    expect(uses((e) => JSON.stringify(e.conditions ?? []).includes('traction'))).toBeGreaterThanOrEqual(3);
  });
});

describe('lessons', () => {
  const quiet: RunFacts = {
    runwayWeeks: 30, burnMultiple: 4, dilutionPct: 40, founderEquity: 20, departures: 2, leftBigCompany: 0, leftPoached: 0, leftBurnout: 0, leftBreakup: 0, leftPersonal: 2,
    crewAboard: 4, perkSpend: 50000, perkCount: 3, crunchWeeks: 15, deathMarchWeeks: 0, product: 50, techDebt: 20, customers: 40, morale: 60, weeksTogether: 40, weeks: 100,
  };

  it('has unique cards, each tied to a real fact', () => {
    expect(LESSONS.length).toBeGreaterThanOrEqual(12);
    expect(new Set(LESSONS.map((l) => l.id)).size).toBe(LESSONS.length);
    for (const l of LESSONS) {
      expect(Object.keys(quiet)).toContain(l.fact);
      expect(l.tiers.length).toBeGreaterThan(0);
      for (const t of l.tiers) expect(t.explain.length).toBeGreaterThan(40);
    }
  });

  it('covers every fact the design names: runway, burn multiple, dilution, departures and why, perks, crunch, product', () => {
    const facts = new Set(LESSONS.map((l) => l.fact));
    for (const f of ['runwayWeeks', 'burnMultiple', 'dilutionPct', 'departures', 'leftBigCompany', 'leftPoached', 'leftBurnout', 'leftBreakup', 'perkSpend', 'crunchWeeks', 'product']) expect(facts.has(f as never), f).toBe(true);
  });

  it('picks cards for a run by its own numbers, worst first, with the value filled in', () => {
    const rough = lessonsFor({ ...quiet, runwayWeeks: 4, crunchWeeks: 40, leftBurnout: 2, morale: 30 }, 20);
    expect(rough.map((l) => l.id)).toEqual(expect.arrayContaining(['runway', 'crunch', 'burnout', 'morale']));
    expect(rough.find((l) => l.id === 'runway')!.headline).toBe('You finished with only 4 weeks of runway.');
    expect(rough[0].verdict).toBe('bad');
    const calm = lessonsFor({ ...quiet, departures: 0, leftPersonal: 0, crunchWeeks: 2, morale: 90, runwayWeeks: 70, weeksTogether: 120 }, 20);
    expect(calm.map((l) => l.id)).toEqual(expect.arrayContaining(['people-left', 'crunch', 'morale', 'runway', 'together']));
    expect(calm.every((l) => l.verdict !== 'bad')).toBe(true);
  });

  it('skips a burn multiple when there is no revenue and caps the list, keeping some good news', () => {
    const none = lessonsFor({ ...quiet, burnMultiple: null }, 20);
    expect(none.some((l) => l.id === 'burn-multiple')).toBe(false);
    const capped = lessonsFor({ ...quiet, runwayWeeks: 3, burnMultiple: 12, dilutionPct: 70, departures: 5, leftBurnout: 1, leftBreakup: 1, crunchWeeks: 50, product: 20, morale: 20, techDebt: 70, customers: 120 }, 4);
    expect(capped).toHaveLength(4);
    expect(capped.some((l) => l.verdict === 'good')).toBe(true);
  });

  it('formats facts for the screens', () => {
    expect(formatFact(14, 'weeks')).toBe('14 weeks');
    expect(formatFact(1, 'weeks')).toBe('1 week');
    expect(formatFact(32000, 'money')).toBe('$32,000');
    expect(formatFact(38.46, 'percent')).toBe('38.5%');
    expect(formatFact(999, 'weeks')).toContain('profitable');
  });

  it('measures facts from a real run (and survives saving)', () => {
    const { state } = autoPlay(trailGame(5), (s) => s.week >= 30, 400);
    const f = runFacts(state);
    expect(f.weeks).toBe(state.week);
    expect(f.crewAboard).toBeGreaterThan(0);
    expect(f.dilutionPct).toBeGreaterThanOrEqual(0);
    expect(f.perkSpend).toBeGreaterThanOrEqual(0);
    expect(runFacts(deserialize(serialize(state)))).toEqual(f);
    const old = JSON.parse(serialize(state));
    delete old.stats;
    expect(deserialize(JSON.stringify(old)).stats).toEqual({ crunchWeeks: 0, deathMarchWeeks: 0, perkSpend: 0, burned: 0 });
  });

  it('counts crunch weeks and perk spending as they happen', () => {
    const s0 = trailGame(5);
    const crunched = step(step(s0, { type: 'setPace', pace: 'death-march' }).state, { type: 'travel' }).state;
    expect(crunched.stats.crunchWeeks).toBe(1);
    expect(crunched.stats.deathMarchWeeks).toBe(1);
    const steady = step(s0, { type: 'travel' }).state;
    expect(steady.stats.crunchWeeks).toBe(0);
    expect(steady.stats.burned).toBeGreaterThan(0);
  });
});

describe('history and the recruitment text', () => {
  it('tells the Endurance story briefly and factually', () => {
    const all = HISTORY.pages.flatMap((p) => p.text).join(' ');
    for (const fact of ['1914', '1915', '1916', 'Endurance', '28 men', 'Elephant Island', 'South Georgia', 'Yelcho']) expect(all).toContain(fact);
    expect(all.length).toBeLessThan(4500);
    expect(HISTORY.leadership).toHaveLength(4);
  });

  it('invents no quotation marks of speech for any real person', () => {
    const all = [...HISTORY.pages.flatMap((p) => [p.title, ...p.text]), ...HISTORY.leadership.map((l) => l.text)].join(' ');
    // The only quoted words are the names of things ("Farthest South", "round", "Everyone comes home").
    const quoted = [...all.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
    for (const q of quoted) expect(['Farthest South', 'round', 'Everyone comes home']).toContain(q);
  });

  it('has our own recruitment text for the title screen', () => {
    expect(WANTED_AD.headline).toMatch(/^WANTED: FOUNDERS/);
    expect(WANTED_AD.lines.length).toBeGreaterThanOrEqual(5);
    expect(WANTED_AD.lines.join(' ')).not.toMatch(/safe return doubtful|honour and recognition in case of success/i);
  });
});
