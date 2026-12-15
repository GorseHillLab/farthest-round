/**
 * Draws one whole screen into the framebuffer: the picture, the bordered box with its name plate, the rows of text
 * (with the typewriter reveal and the inverted menu choice), the prompt with its blinking cursor, and the white
 * status panel. Pure: same frame and clock in, same pixels out.
 */
import { drawArt } from './art';
import { Gfx, Pixels } from './art/gfx';
import { CHAR_W, LINE_H, SCREEN_H, SCREEN_W, TEXT_COLS, geometry, rowLength } from './layout';
import type { Box, Geometry, Mode, Page, Row, Seg, View } from './layout';

export interface Frame {
  view: View;
  page: Page;
  /** The rows to draw (the page's rows, scrolled if needed). */
  rows: Row[];
  /** Highlighted menu item (drawn inverted). */
  highlight?: number;
  /** The prompt line at the bottom of the box. */
  prompt: Seg[];
  /** Draw a block cursor after the prompt. */
  cursor?: boolean;
}

export interface Look {
  /** Animation clock in seconds (0 keeps every picture still). */
  t: number;
  /** Characters of the rows shown so far (the typewriter); Infinity shows everything. */
  reveal: number;
  /** The blinking cursor is lit. */
  cursorOn: boolean;
}

export const STILL: Look = { t: 0, reveal: Infinity, cursorOn: true };

/** Left edge of text column 0 inside a box. */
export const TEXT_X = CHAR_W;

/** Total characters a typewriter has to show on a page. */
export const revealLength = (rows: Row[]): number => rows.reduce((n, r) => n + rowLength(r), 0);

/** The box: a black margin, a thick white border with rounded corners, a black inside. */
export function drawBox(g: Gfx, b: Box, border: 'white' | 'ice' = 'white'): void {
  const w = b.x1 - b.x0;
  const h = b.y1 - b.y0;
  rounded(g, b.x0, b.y0, w, h, 4, 'black');
  rounded(g, b.x0 + 1, b.y0 + 1, w - 2, h - 2, 4, border);
  rounded(g, b.x0 + 4, b.y0 + 4, w - 8, h - 8, 2, 'black');
}

function rounded(g: Gfx, x: number, y: number, w: number, h: number, r: number, c: 'white' | 'black' | 'ice'): void {
  for (let j = 0; j < h; j++) {
    const d = j < r ? r - j : j >= h - r ? j - (h - r - 1) : 0;
    const cut = d > 0 ? Math.round(r - Math.sqrt(Math.max(0, r * r - d * d))) : 0;
    g.rect(x + cut, y + j, w - 2 * cut, 1, c);
  }
}

/** The name plate on the top border of a box. */
export function drawPlate(g: Gfx, box: Box, title: string): void {
  const w = title.length * CHAR_W + 12;
  const x = Math.round((SCREEN_W - w) / 2);
  const y = box.y0 - 5;
  g.rect(x - 1, y - 1, w + 2, 13, 'black');
  g.rect(x, y, w, 11, 'white');
  g.rect(x + 2, y + 2, w - 4, 7, 'deepBlue');
  g.rect(x + 2, y + 1, w - 4, 1, 'ice');
  g.rect(x + 1, y + 2, 1, 7, 'deepBlue');
  g.rect(x + w - 2, y + 2, 1, 7, 'deepBlue');
  g.text(x + 6, y + 1, title, 'white'); // capitals on the plate's rows 2 to 7, descenders on its last row
}

function drawRow(g: Gfx, row: Row, y: number, highlight: number | undefined, limit: number, lineH = LINE_H): void {
  const len = rowLength(row);
  let col = row.center ? Math.max(0, Math.floor((TEXT_COLS - len) / 2)) : 0;
  const invL = row.item !== undefined && row.item === highlight;
  const invR = row.item2 !== undefined && row.item2 === highlight;
  const split = row.split ?? TEXT_COLS;
  // The bar spans the whole line pitch, ending on the cell's last row (row 7, where descenders reach), so the bars of a wrapped
  // choice join up on roomy pages; row 0 of the cell is empty ink, so nothing of this line's text is cut off by the bar.
  const barY = y + LINE_H - lineH;
  if (invL) g.rect(TEXT_X - 2, barY, row.split ? split * CHAR_W : TEXT_COLS * CHAR_W + 3, lineH, 'white');
  if (invR) g.rect(TEXT_X + split * CHAR_W - 4, barY, (TEXT_COLS - split) * CHAR_W + 5, lineH, 'white');
  let shown = 0;
  for (const seg of row.segs) {
    for (const ch of seg.t) {
      if (shown >= limit) return;
      shown++;
      const inv = col < split ? invL : invR;
      if (ch !== ' ') g.text(TEXT_X + col * CHAR_W, y, ch, inv ? 'black' : (seg.c ?? 'white'));
      col++;
    }
  }
}

/** The white status panel: black text, labels right-aligned to the colon; a warning is shown inverted. */
function drawStatus(g: Gfx, y: number, rows: Row[]): void {
  g.rect(0, y, SCREEN_W, SCREEN_H - y, 'white');
  g.rect(0, y + 1, SCREEN_W, 1, 'ice');
  rows.forEach((r, i) => {
    let col = 0;
    const ty = y + 4 + i * LINE_H;
    for (const seg of r.segs) {
      const warn = seg.c === 'orange';
      if (warn) g.rect(TEXT_X + (col + 1) * CHAR_W - 2, ty, (seg.t.length - 1) * CHAR_W + 3, LINE_H, 'black');
      g.text(TEXT_X + col * CHAR_W, ty, seg.t, warn ? 'orange' : 'black');
      col += seg.t.length;
    }
  });
}

/** Draw the picture of a page, cropped to its band. */
export function drawPicture(px: Pixels, geo: Geometry, t: number): void {
  const a = geo.art;
  if (!a) return;
  if (geo.mode === 'travel') {
    drawArt(new Gfx(px, 0, a.y, SCREEN_W, a.h, t), a.spec);
    return;
  }
  const full = geo.mode === 'strip' ? 120 : a.h;
  drawArt(new Gfx(px, 0, a.y - a.srcY, SCREEN_W, full, t, a.srcY, a.srcY + a.h), a.spec);
  if (geo.mode === 'strip') new Gfx(px).rect(0, a.y + a.h, SCREEN_W, 1, 'black');
}

/** Draw a whole screen. Returns where things went (for tapping). */
export function compose(px: Pixels, f: Frame, look: Look = STILL): Geometry {
  const geo = geometry(f.view, f.page.mode as Mode, f.rows.length);
  const g = new Gfx(px);
  g.rect(0, 0, SCREEN_W, SCREEN_H, 'black');
  drawPicture(px, geo, look.t);
  drawBox(g, geo.box);
  if (geo.plate && f.view.title && !f.view.hideTitle) drawPlate(g, geo.box, f.view.title);
  let left = look.reveal;
  f.rows.forEach((row, i) => {
    if (i >= geo.rows - 1) return;
    drawRow(g, row, geo.textY + i * geo.lineH, f.highlight, left, geo.lineH);
    left -= rowLength(row);
  });
  const done = left >= 0;
  if (done) {
    const py = geo.promptY;
    drawRow(g, { segs: f.prompt }, py, undefined, Infinity);
    if (f.cursor && look.cursorOn) {
      const len = f.prompt.reduce((n, s) => n + s.t.length, 0);
      g.rect(TEXT_X + Math.min(len, TEXT_COLS - 1) * CHAR_W, py + 1, CHAR_W - 1, 6, 'white'); // capital height: rows 1 to 6
    }
  }
  if (geo.status) drawStatus(g, geo.status.y, geo.status.rows);
  return geo;
}

/** The picture wipe: show `next` over `prev` along a diagonal, step 0..8. */
export function wipe(prev: Pixels, next: Pixels, out: Pixels, step: number): void {
  const span = prev.w + prev.h;
  const edge = (step / 8) * span;
  for (let y = 0; y < out.h; y++) {
    for (let x = 0; x < out.w; x++) {
      const i = y * out.w + x;
      out.data[i] = x + y < edge ? next.data[i] : prev.data[i];
    }
  }
}
