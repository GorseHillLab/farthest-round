import { describe, expect, it } from 'vitest';
import { arrange, fitScale } from '../src/ui/app';
import { SCENES, drawArt } from '../src/ui/art';
import { COLORS, Gfx, Pixels } from '../src/ui/art/gfx';
import { compose, revealLength } from '../src/ui/compose';
import { FONT_CHARS, GLYPH_H, GLYPH_W, glyph, glyphSource, hasGlyph } from '../src/ui/font';
import { HALF_COLS, SCREEN_H, SCREEN_W, TEXT_COLS, geometry, menuRows, paginate, plainText, rowLength } from '../src/ui/layout';
import type { MenuItem, View } from '../src/ui/layout';
import { REVEAL_MAX_S, revealAt } from '../src/ui/renderer';

describe('the pixel font', () => {
  it('has a 7 x 8 glyph for every printable ASCII character', () => {
    for (let c = 32; c <= 126; c++) {
      const ch = String.fromCharCode(c);
      expect(hasGlyph(ch), `missing ${JSON.stringify(ch)}`).toBe(true);
      const rows = glyphSource(ch)!;
      expect(rows.length, ch).toBe(GLYPH_H);
      // six pixels of ink, the seventh column is the gap between letters
      for (const r of rows) expect(r.length, ch).toBe(GLYPH_W - 1);
    }
  });

  it('draws every glyph within its cell and gives letters and digits ink', () => {
    for (const ch of FONT_CHARS) {
      const g = glyph(ch);
      expect(g.length).toBe(GLYPH_H);
      for (const bits of g) expect(bits & 1, `${ch} spills into the gap column`).toBe(0);
      if (/[A-Za-z0-9]/.test(ch)) expect(g.some((b) => b !== 0)).toBe(true);
    }
  });

  it('keeps letters apart: no two letters or digits share a bitmap', () => {
    const seen = new Map<string, string>();
    for (const ch of FONT_CHARS.filter((c) => /[A-Za-z0-9]/.test(c))) {
      const key = Array.from(glyph(ch)).join(',');
      expect(seen.get(key), `${ch} looks like ${seen.get(key)}`).toBeUndefined();
      seen.set(key, ch);
    }
  });

  it('leaves row 0 empty in every glyph, so a descender on row 7 never touches the next line', () => {
    for (const ch of FONT_CHARS) {
      expect(glyph(ch)[0], `${JSON.stringify(ch)} has ink on row 0`).toBe(0);
      expect(glyphSource(ch)!.length, `${JSON.stringify(ch)} is taller than ${GLYPH_H}`).toBeLessThanOrEqual(GLYPH_H);
    }
  });

  it('keeps capitals, digits and ascenders on rows 1 to 6 and lowercase letters on rows 3 to 6, descenders reaching row 7', () => {
    const lastInk = (ch: string) => Array.from(glyph(ch)).reduce((n, b, r) => (b ? r : n), -1);
    const firstInk = (ch: string) => Array.from(glyph(ch)).findIndex((b) => b !== 0);
    for (const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789bdfhklt') expect(lastInk(ch), ch).toBeLessThanOrEqual(6);
    for (const ch of 'acemnorsuvwxz') {
      expect(firstInk(ch), ch).toBeGreaterThanOrEqual(3);
      expect(lastInk(ch), ch).toBe(6);
    }
    for (const ch of 'gjpqy') expect(lastInk(ch), ch).toBe(7);
  });

  it('draws two stacked lines without the first line\'s descenders touching the second line', () => {
    const px = new Pixels(SCREEN_W, SCREEN_H);
    const g = new Gfx(px);
    g.text(0, 0, 'Roaring', 'white');
    g.text(0, GLYPH_H, 'Discovery Hut', 'white');
    const ink = (y: number, x0: number, x1: number) => {
      for (let x = x0; x < x1; x++) if (px.data[y * SCREEN_W + x] !== 0) return true;
      return false;
    };
    const w = 'Roaring'.length * GLYPH_W;
    // the descender of the g reaches row 7 of the first line...
    expect(ink(GLYPH_H - 1, 0, w)).toBe(true);
    // ...and the second line starts on row 1 of its own cell: row 8 (its row 0) is empty under every letter
    expect(ink(GLYPH_H, 0, w)).toBe(false);
    // no pixel of line one is directly above a pixel of line two
    for (let x = 0; x < w; x++) {
      for (let y = 0; y < GLYPH_H * 2 - 1; y++) {
        const a = px.data[y * SCREEN_W + x] !== 0;
        const b = px.data[(y + 1) * SCREEN_W + x] !== 0;
        if (y < GLYPH_H && y + 1 >= GLYPH_H) expect(a && b, `ink touches across the lines at x=${x}`).toBe(false);
      }
    }
  });

  it('makes forty columns exactly fill the screen', () => {
    expect(40 * GLYPH_W).toBe(SCREEN_W);
  });
});

describe('the scaler', () => {
  it('picks the largest whole scale that fits', () => {
    expect(fitScale(1260, 780)).toBe(4);
    expect(fitScale(1920 - 20, 1080 - 20)).toBe(5);
    expect(fitScale(1024, 768)).toBe(3);
    expect(fitScale(600, 400)).toBe(2);
  });

  it('uses a fraction only below 2x, so a narrow phone is still filled', () => {
    const s = fitScale(348, 500);
    expect(s).toBeGreaterThan(1.2);
    expect(s).toBeLessThan(1.25);
    expect(Math.floor(280 * s)).toBeLessThanOrEqual(348);
  });

  it('gives a desktop window the whole height and a phone its buttons', () => {
    expect(arrange(1280, 800, false)).toEqual({ scale: 4, place: 'compact' });
    // a very wide desktop window, where the buttons would fit beside the screen, still shows no buttons
    expect(arrange(2560, 900, false).place).toBe('compact');
    const portrait = arrange(360, 740, true);
    expect(portrait.place).toBe('bottom');
    expect(280 * portrait.scale).toBeGreaterThan(330);
    const landscape = arrange(740, 360, true);
    expect(landscape.place).toBe('side');
    expect(192 * landscape.scale).toBeLessThanOrEqual(360);
  });
});

describe('the typewriter', () => {
  it('reveals text over time and finishes long pages quickly', () => {
    expect(revealAt(0, 100)).toBe(0);
    expect(revealAt(0.5, 100)).toBeGreaterThan(30);
    expect(revealAt(0.5, 100)).toBeLessThan(100);
    expect(revealAt(REVEAL_MAX_S, 760)).toBeGreaterThanOrEqual(760);
  });

  it('draws only what has been revealed, and the prompt once it is done', () => {
    const view: View = { title: 'A test', body: ['Hello there, sailor.'] };
    const page = paginate(view)[0];
    const prompt = [{ t: 'Press ENTER to continue' }];
    const ink = (reveal: number) => {
      const px = new Pixels(SCREEN_W, SCREEN_H);
      compose(px, { view, page, rows: page.rows, prompt }, { t: 0, reveal, cursorOn: false });
      return px.data.reduce((n, v) => n + (v === 1 ? 1 : 0), 0);
    };
    const total = revealLength(page.rows);
    expect(ink(0)).toBeLessThan(ink(5));
    expect(ink(5)).toBeLessThan(ink(total - 1));
    expect(ink(total - 1)).toBeLessThan(ink(Infinity));
  });
});

describe('the screen layouts', () => {
  it('lays out a scene as a picture with a caption box below', () => {
    const geo = geometry({ art: 'ship-sail', body: ['x'] }, 'scene', 3);
    expect(geo.art?.h).toBe(120);
    expect(geo.box.y1).toBe(SCREEN_H);
    expect(geo.box.y0).toBeGreaterThan(90);
  });

  it('lays out the travel screen in three bands', () => {
    const geo = geometry({ art: { key: 'strip-open', rows: 6 }, status: [{ label: 'Sea', value: 'Open water' }, { label: 'Cash', value: '$1' }] }, 'travel');
    expect(geo.art?.h).toBe(48);
    expect(geo.status!.y).toBeGreaterThan(geo.box.y1);
    expect(geo.status!.rows.length).toBe(2);
  });

  it('puts short choices in two columns, numbered down the left first', () => {
    const items: MenuItem[] = Array.from({ length: 11 }, (_, i) => ({ label: `Choice ${i + 1}` }));
    const rows = menuRows(items, 2);
    expect(rows.length).toBe(6);
    expect(rows[0].item).toBe(0);
    expect(rows[0].item2).toBe(6);
    for (const r of rows) expect(rowLength(r)).toBeLessThanOrEqual(TEXT_COLS);
    expect(rows[0].split).toBe(HALF_COLS);
    // a long label keeps the menu in one column
    expect(menuRows([{ label: 'A label far too long for half the box' }, { label: 'b' }], 2).every((r) => r.item2 === undefined)).toBe(true);
    // the screen-reader text still lists one choice per line
    expect(plainText({ columns: 2 }, items).split('\n')).toContain('7. Choice 7');
  });

  it('keeps a paragraph (a lesson card) whole across pages', () => {
    const card = (n: number) => [`Lesson ${n}: went well`, 'line two of it', 'line three of it', 'line four of it', 'line five of it', ''];
    const body = Array.from({ length: 6 }, (_, i) => card(i)).flat();
    const pages = paginate({ title: 'Lessons', body });
    for (const p of pages) {
      const first = p.rows[0].segs.map((s) => s.t).join('');
      expect(first, 'a page starts in the middle of a card').toMatch(/^Lesson \d/);
    }
  });
});

describe('the pictures', () => {
  it('draws every picture with several colours and no gaps, still and in motion', () => {
    for (const [key, scene] of Object.entries(SCENES)) {
      for (const t of [0, 2.5, -0.016, -0.3]) {
        const strip = key.startsWith('strip-');
        const px = new Pixels(280, strip ? 48 : 120);
        px.data.fill(255);
        drawArt(new Gfx(px, 0, 0, 280, px.h, t), { key, rows: strip ? 6 : undefined, progress: 0.5, marks: [{ at: 0.2, done: true }] });
        expect(px.data.every((v) => v < COLORS.length), `${key} leaves pixels undrawn`).toBe(true);
        expect(new Set(px.data).size, `${key} is too plain`).toBeGreaterThanOrEqual(4); // t may be a hair negative: rAF stamps can predate the clock's start
      }
      expect(scene).toBeTypeOf('function');
    }
  });

  it('is the same picture every time it is drawn (no hidden randomness)', () => {
    const draw = () => {
      const px = new Pixels(280, 120);
      drawArt(new Gfx(px, 0, 0, 280, 120, 1.7), { key: 'pack-ice' });
      return Array.from(px.data).join('');
    };
    expect(draw()).toBe(draw());
  });
});
