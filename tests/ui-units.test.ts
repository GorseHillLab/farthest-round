/** Pure UI logic: text layout, menus, formatting, saves, input mapping, pictures, the stand-in pitch. */
import { describe, expect, it } from 'vitest';
import { BACKGROUNDS, EXIT_DISPLAY, LANDMARKS } from '../src/content';
import { T } from '../src/engine';
import { shipLogScreen } from '../src/ui/screens/end';
import { COMPARE_HEAD, backgroundDetail, compareRow } from '../src/ui/screens/setup';
import { learnScreen, titleMenu } from '../src/ui/screens/title';
import { artKeyFor, SCENES } from '../src/ui/art';
import { exitName } from '../src/ui/display';
import { dateWords, fill, kv, money, moneyShort, num, weeks } from '../src/ui/format';
import { cmdToEvent, keyToCmd, tapToLogical } from '../src/ui/input';
import { COLS, TEXT_COLS, choiceAnnouncement, paginate, plainText, rowLength, textRows, windowRows, wrap } from '../src/ui/layout';
import type { MenuItem } from '../src/ui/layout';
import { MenuModel } from '../src/ui/menu';
import { LOG_KEY, MemoryStorage, SAVE_KEY, SaveStore } from '../src/ui/save';
import { togglePerk } from '../src/ui/screens/store';
import { TXT, humanize } from '../src/ui/text';
import { trailGame } from './util';
import { chartAt, mapView, storesView, trailView } from '../src/ui/screens/trail';
import { stopMenu } from '../src/ui/screens/stops';
import { FakeUI, checkScreen } from './fake-ui';

describe('choice announcement for screen readers', () => {
  it('says the place in the list and flags choices that are not available', () => {
    const items: MenuItem[] = [{ label: 'Buy supplies' }, { label: 'Pitch', disabled: true }];
    expect(choiceAnnouncement(items, 0)).toBe('1 of 2: Buy supplies');
    expect(choiceAnnouncement(items, 1)).toBe('2 of 2: Pitch (not available)');
    expect(choiceAnnouncement(items, 5)).toBe('');
  });
});

describe('layout', () => {
  it('wraps to 40 columns with a hanging indent and breaks very long words', () => {
    const lines = wrap('the quick brown fox jumps over the lazy dog and keeps running far past the end of the line', COLS, 3);
    for (const l of lines) expect(l.length).toBeLessThanOrEqual(COLS);
    expect(lines[1].startsWith('   ')).toBe(true);
    expect(wrap('x'.repeat(95)).every((l) => l.length <= COLS)).toBe(true);
    expect(wrap('a\nb')).toEqual(['a', 'b']);
  });

  it('paginates long text, keeping the menu on the last page', () => {
    const body = Array.from({ length: 60 }, (_, i) => `line ${i}`);
    const items: MenuItem[] = [{ label: 'one' }, { label: 'two' }];
    const pages = paginate({ body }, items);
    expect(pages.length).toBeGreaterThan(2);
    expect(pages.slice(0, -1).every((p) => !p.last && p.rows.length <= textRows({}))).toBe(true);
    const last = pages[pages.length - 1];
    expect(last.last).toBe(true);
    expect(last.rows.filter((r) => r.item !== undefined).length).toBe(2);
    const all = plainText({ body }, items);
    for (let i = 0; i < 60; i++) expect(all).toContain(`line ${i}`);
  });

  it('gives a screen with a picture fewer rows', () => {
    // a scene: the caption box under the picture holds 9 rows and the prompt
    expect(textRows({ art: 'ship-sail' })).toBe(9);
    // the travel screen: strip, dialog box, white status panel
    expect(textRows({ art: { key: 'x', rows: 6 }, status: [{ label: 'Next', value: 'somewhere' }] })).toBeLessThan(textRows({ art: { key: 'x', rows: 6 }, status: [] }));
    // a text screen: one box over the whole screen; a title on the name plate costs a few pixels
    expect(textRows({})).toBe(21);
    expect(textRows({ title: 'A title' })).toBe(20);
  });

  it('wraps a long title instead of overflowing', () => {
    const pages = paginate({ title: 'A title that is much longer than forty columns can hold' });
    expect(pages[0].rows.every((r) => rowLength(r) <= TEXT_COLS)).toBe(true);
  });

  it('scrolls a menu longer than the screen around the highlight', () => {
    const items: MenuItem[] = Array.from({ length: 40 }, (_, i) => ({ label: `item ${i}` }));
    const page = paginate({}, items)[0];
    const rows = windowRows(page, 22, 30);
    expect(rows.length).toBe(22);
    expect(rows.some((r) => r.item === 30)).toBe(true);
  });
});

describe('menu model', () => {
  it('chooses a single digit at once in a short menu', () => {
    const m = new MenuModel(5);
    expect(m.digit(3)).toEqual({ type: 'choose', index: 2 });
    expect(m.digit(9)).toEqual({ type: 'none' });
  });

  it('waits for a second digit in a long menu, unless the number is unambiguous', () => {
    const m = new MenuModel(14);
    expect(m.digit(1)).toEqual({ type: 'none' });
    expect(m.digit(2)).toEqual({ type: 'choose', index: 11 });
    expect(m.digit(5)).toEqual({ type: 'choose', index: 4 });
    expect(m.digit(1)).toEqual({ type: 'none' });
    expect(m.enter()).toEqual({ type: 'choose', index: 0 });
  });

  it('moves with wrap-around, skipping disabled items', () => {
    const m = new MenuModel(4, [false, true, false, false]);
    m.move(1);
    expect(m.index).toBe(2);
    m.move(-1);
    expect(m.index).toBe(0);
    m.move(-1);
    expect(m.index).toBe(3);
    expect(m.tap(1)).toEqual({ type: 'none' });
    expect(m.tap(2)).toEqual({ type: 'choose', index: 2 });
  });

  it('never chooses a disabled item by number or ENTER', () => {
    const m = new MenuModel(3, [true, false, false]);
    expect(m.index).toBe(1);
    expect(m.digit(1)).toEqual({ type: 'none' });
  });
});

describe('formatting', () => {
  it('formats money, numbers and weeks', () => {
    expect(money(1234567)).toBe('$1,234,567');
    expect(money(-500)).toBe('-$500');
    expect(moneyShort(2_500_000)).toBe('$2.5M');
    expect(moneyShort(85_000)).toBe('$85K');
    expect(num(1234.6)).toBe('1,235');
    expect(weeks(1)).toBe('1 week');
    expect(weeks(999)).toBe('no limit');
  });

  it('aligns label and value to the 38 columns inside a box', () => {
    const segs = kv('Cash', '$1,200');
    expect(segs.map((s) => s.t).join('').length).toBe(TEXT_COLS);
  });

  it('fills templates and writes dates with the season', () => {
    expect(fill('{a} and {b}', { a: 'x', b: 2 })).toBe('x and 2');
    expect(dateWords(0, 1, 13)).toContain('quarter 2');
    expect(dateWords(13 * 3, 1, 13)).toContain('Year 2');
  });
});

describe('saving', () => {
  it('round-trips a voyage and ignores damaged data', () => {
    const storage = new MemoryStorage();
    const saves = new SaveStore(storage);
    expect(saves.load()).toBeNull();
    const state = trailGame(4);
    saves.write({ state, meta: { startQuarter: 2, founderName: 'Pat' } });
    const back = saves.load()!;
    expect(back.state.rng).toBe(state.rng);
    expect(back.meta.startQuarter).toBe(2);
    storage.setItem(SAVE_KEY, '{not json');
    expect(saves.load()).toBeNull();
    expect(saves.hasSave()).toBe(true);
    saves.clear();
    expect(saves.hasSave()).toBe(false);
  });

  it('keeps the ship log, newest first, and can erase it', () => {
    const storage = new MemoryStorage();
    const saves = new SaveStore(storage);
    const rec = { company: 'A', founder: 'F', background: 'mba', exit: 'shutdown', cause: 'out-of-cash', week: 5, score: 10, epitaph: 'e' };
    saves.addLog(rec);
    saves.addLog({ ...rec, company: 'B' });
    expect(saves.log().map((r) => r.company)).toEqual(['B', 'A']);
    storage.setItem(LOG_KEY, 'garbage');
    expect(saves.log()).toEqual([]);
    saves.addLog(rec);
    saves.clearLog();
    expect(saves.log()).toEqual([]);
  });
});

describe('input', () => {
  it('maps keys to commands and commands to the mini-game contract', () => {
    expect(keyToCmd('ArrowUp')).toEqual({ type: 'up' });
    expect(keyToCmd('Enter')).toEqual({ type: 'enter' });
    expect(keyToCmd(' ')).toEqual({ type: 'space' });
    expect(keyToCmd('Escape')).toEqual({ type: 'back' });
    expect(keyToCmd('7')).toEqual({ type: 'digit', n: 7 });
    expect(keyToCmd('q')).toBeNull();
    expect(cmdToEvent({ type: 'space' })).toEqual({ type: 'key', key: 'action' });
    expect(cmdToEvent({ type: 'digit', n: 3 })).toEqual({ type: 'key', key: '3' });
    expect(cmdToEvent({ type: 'digit', n: 8 })).toBeNull();
    expect(cmdToEvent({ type: 'tap', x: 1, y: 2 })).toEqual({ type: 'tap', x: 1, y: 2 });
  });
});

describe('pictures', () => {
  it('has at least fourteen distinct scenes and a scene for every landmark', () => {
    const named = Object.keys(SCENES).filter((k) => k !== 'map' && !k.startsWith('strip-'));
    expect(named.length).toBeGreaterThanOrEqual(14);
    for (const l of LANDMARKS) expect(SCENES[artKeyFor(l.picture, l.kind)], l.id).toBeDefined();
    expect(SCENES[artKeyFor('unheard-of', 'milestone')]).toBeDefined();
    expect(SCENES[artKeyFor(undefined, 'river')]).toBeDefined();
  });
});

describe('words', () => {
  it('humanizes unknown ids and names every ending from the content', () => {
    expect(humanize('everyone-comes-home')).toBe('Everyone comes home');
    expect(exitName('ipo')).toBe(EXIT_DISPLAY.ipo.name);
    expect(exitName('everyone-home')).toBe('Everyone comes home');
  });
});

describe('the weekly screens (pure views)', () => {
  const g = { state: trailGame(2), meta: { startQuarter: 0, founderName: 'P' }, news: ['Last week: +4 points.'] };

  it('fit the grid', () => {
    const t = trailView(g);
    checkScreen(t.view, t.items);
    expect(t.ids[0]).toBe('travel');
    checkScreen(storesView(g));
    checkScreen(mapView(g.state));
    const stop = { ...g.state, phase: 'landmark' as const, stop: { landmarkId: 'coworking-space', used: [], advised: false } };
    const m = stopMenu({ state: stop });
    checkScreen({ title: m.title, body: m.body }, m.items);
  });

  it('move the ship visibly on the map in the first months, with the stops on the same scale', () => {
    // a solo founder covers about 15 to 35 points in eleven weeks: the ship must be clearly off the home port (route is 230 px)
    expect(chartAt(15) * 230).toBeGreaterThan(15);
    expect(chartAt(0)).toBe(0);
    expect(chartAt(T.trailLength)).toBe(1);
    expect(chartAt(5000)).toBe(1);
    const at = [0, 10, 40, 90, 400, 1000, 2000].map(chartAt);
    for (let i = 1; i < at.length; i++) expect(at[i]).toBeGreaterThan(at[i - 1]);
    const s = { ...g.state, traction: 60 };
    const art = mapView(s).art as { progress: number; marks: { at: number }[] };
    const before = art.marks.filter((m) => m.at <= art.progress).length;
    const passed = LANDMARKS.filter((l) => (l.routes ?? ['main']).includes(s.route) && l.at <= 60).length;
    expect(before).toBe(passed);
  });

  it('show the hire option only once hiring is open', () => {
    expect(trailView(g).ids).not.toContain('hire');
    expect(trailView({ ...g, state: { ...g.state, hiringOpen: true } }).ids).toContain('hire');
  });

  it('toggle perks', () => {
    expect(togglePerk(['health'], 'lunch')).toEqual(['health', 'lunch']);
    expect(togglePerk(['health', 'lunch'], 'health')).toEqual(['lunch']);
  });
});

describe('other screens fit the grid', () => {
  it('shows every background and the comparison table', () => {
    for (const bg of BACKGROUNDS) {
      checkScreen({ title: bg.name, body: backgroundDetail(bg) }, [{ label: TXT.setup.beThis(bg.name) }, { label: TXT.setup.seeList }]);
      expect(compareRow(bg).length).toBeLessThanOrEqual(TEXT_COLS);
    }
    expect(COMPARE_HEAD.length).toBeLessThanOrEqual(TEXT_COLS);
  });

  it('shows the ship log (empty and full), the learn screen and the title menu', async () => {
    const saves = new SaveStore(new MemoryStorage());
    const ui = new FakeUI(() => 0);
    await shipLogScreen({ ui, saves });
    for (let i = 0; i < 30; i++) {
      saves.addLog({ company: `Ship number ${i} with a long name`, founder: 'Founder', background: 'mba', exit: i % 2 ? 'zombie' : 'someday-new-ending', cause: 'x', week: i, score: i * 1000, epitaph: 'It sailed on, and the crew remembered it kindly for a long time afterwards.' });
    }
    let opened = 0;
    const ui2 = new FakeUI((shown) => (shown.items.length > 20 && opened++ < 3 ? opened : shown.items.length - 1));
    await shipLogScreen({ ui: ui2, saves });
    await learnScreen(ui);
    await expect(titleMenu(ui)).resolves.toBe('begin');
  });
});

describe('taps', () => {
  it('converts CSS pixels to logical canvas coordinates', () => {
    const r = { left: 10, top: 20, width: 840, height: 576 };
    expect(tapToLogical(10, 20, r)).toEqual({ x: 0, y: 0 });
    expect(tapToLogical(10 + 420, 20 + 288, r)).toEqual({ x: 140, y: 96 });
    expect(tapToLogical(850, 596, r)).toEqual({ x: 280, y: 192 });
    expect(tapToLogical(5, 5, { left: 0, top: 0, width: 0, height: 0 })).toBeNull();
  });
});
