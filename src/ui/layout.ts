/**
 * Pure screen layout: wrapping, rows, pagination and where each band of the screen goes. No canvas, no DOM.
 * Screens describe a `View`; this module turns it into `Page`s and a `Geometry` that `compose.ts` draws.
 *
 * The screen is 280 x 192 pixels, 40 columns of 7 pixels by 24 rows of 8. Text lives in boxes with a thick white
 * border, which leaves 38 columns inside. Four layouts, as in the 1985 classic:
 *  - scene:  a 120-row picture with a caption box over its lower part (landmarks, the store, events, endings);
 *  - strip:  a 48-row slice of the picture on top and a tall box under it (the menu or the rest of the text that
 *            followed a scene);
 *  - travel: a 48-row travel strip, a dialog box, and a solid white status panel at the bottom (the weekly screen);
 *  - text:   one box over the whole screen (menus, lists, the score).
 * The view's title sits on a coloured name plate on the top border of the box.
 */
import type { PALETTE } from './minigames/types';

export const COLS = 40;
export const ROWS = 24;
/** Columns of text inside a bordered box. */
export const TEXT_COLS = 38;
export const CHAR_W = 7;
export const LINE_H = 8;
export const SCREEN_W = 280;
export const SCREEN_H = 192;
/** Height of a full picture, and of the travel strip / cropped picture. */
export const PICTURE_H = 120;
export const STRIP_H = 48;
/** Longest title that fits on the name plate. */
export const PLATE_MAX = 34;
/** Rows inside the caption box of a scene (the prompt included). */
export const SCENE_ROWS_MIN = 4;
export const SCENE_ROWS_MAX = 10;
/** Pixels between the top of a box and its first row of text (the border and a little air). */
export const BOX_PAD = 6;

export type Color = keyof typeof PALETTE;

/** A run of text in one colour. */
export interface Seg {
  t: string;
  c?: Color;
}

export type Line = string | Seg[] | { text: string; color?: Color; indent?: number; center?: boolean };

export interface ArtSpec {
  key: string;
  /** Legacy hint: 6 rows or fewer marks a travel strip. */
  rows?: number;
  /** For the voyage map: 0..1 along the route. */
  progress?: number;
  /** For the voyage map: landmark positions 0..1 and whether each is behind us. */
  marks?: { at: number; done: boolean }[];
}

/** One line of the white status panel: "Next stop: Discovery Hut", the label right-aligned to the colon. */
export interface StatusLine {
  label: string;
  value: string;
  /** Shown inverted, as a warning. */
  warn?: boolean;
}

export interface View {
  title?: string;
  art?: ArtSpec | string;
  body?: Line[];
  /** The white status panel of the travel screen. */
  status?: StatusLine[];
  /** Lay a menu of short labels out in two columns. */
  columns?: 1 | 2;
  /** The picture already shows the title (the title screen): no name plate. */
  hideTitle?: boolean;
  /** Force a layout: 'strip' keeps a slice of the picture over a long choice list. */
  mode?: Mode;
}

export interface MenuItem {
  label: string;
  color?: Color;
  disabled?: boolean;
}

export interface Row {
  segs: Seg[];
  center?: boolean;
  /** Menu item index when this row belongs to a numbered choice. */
  item?: number;
  /** In a two-column menu: the item in the right column and the column where it starts. */
  item2?: number;
  split?: number;
}

export type Mode = 'scene' | 'strip' | 'travel' | 'text';

export interface Page {
  /** Rows inside the box, from the top. */
  rows: Row[];
  /** True on the last page (where the menu lives). */
  last: boolean;
  mode: Mode;
}

export const artSpec = (a: View['art']): ArtSpec | undefined => (typeof a === 'string' ? { key: a } : a);

/** True if the title goes on the name plate (otherwise it is wrapped into the first rows of the box). */
export const titleOnPlate = (view: View): boolean => !!view.title && (!!view.hideTitle || view.title.length <= PLATE_MAX);

/** The layout a view starts in. */
export function primaryMode(view: View): Mode {
  if (view.mode) return view.mode;
  const art = artSpec(view.art);
  if (view.status || (art && art.rows !== undefined && art.rows <= 6)) return 'travel';
  if (art) return 'scene';
  return 'text';
}

/** Rows of a status panel once its values are wrapped. */
export const STATUS_LABEL_COLS = 8;
export function statusRows(lines: StatusLine[]): Row[] {
  const rows: Row[] = [];
  const room = TEXT_COLS - STATUS_LABEL_COLS - 1;
  for (const l of lines) {
    const label = `${l.label}:`.padStart(STATUS_LABEL_COLS);
    wrap(l.value, room).forEach((v, i) => {
      rows.push({ segs: [{ t: i === 0 ? label : ' '.repeat(STATUS_LABEL_COLS), c: 'black' }, { t: ' ' + v, c: l.warn ? 'orange' : 'black' }] });
    });
  }
  return rows;
}

export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** Where everything goes on one page. */
export interface Geometry {
  mode: Mode;
  /** The picture: drawn at screen row `y`, `h` rows tall, starting `srcY` rows into the picture. */
  art?: { spec: ArtSpec; y: number; h: number; srcY: number };
  box: Box;
  plate: boolean;
  /** Screen y of the first text row, and the rows inside the box (the prompt is the last). */
  textY: number;
  rows: number;
  /** Pixels from one row of text to the next (8, more when a page has room to breathe), and the prompt's row. */
  lineH: number;
  promptY: number;
  status?: { y: number; rows: Row[] };
}

const interior = (y0: number, y1: number): number => Math.floor((y1 - y0 - 2 * BOX_PAD) / LINE_H);

/** Where the crop of a scene starts when only a 48-row slice is shown (keeps the subject in view). */
export const STRIP_FOCUS: Record<string, number> = {};
const DEFAULT_FOCUS = 44;

/**
 * The geometry of a page holding `rowsUsed` rows of text. The prompt sits on the bottom row of the box; a page with
 * room to spare spaces its rows out a little (up to 10 pixels), a full page keeps them 8 apart.
 */
export function geometry(view: View, mode: Mode, rowsUsed = 0): Geometry {
  const geo = baseGeometry(view, mode, rowsUsed);
  const promptY = geo.box.y1 - BOX_PAD - LINE_H;
  let lineH = LINE_H;
  if (rowsUsed > 0 && rowsUsed < geo.rows) lineH = Math.max(LINE_H, Math.min(10, Math.floor((promptY - geo.textY) / (rowsUsed + 1))));
  return { ...geo, lineH, promptY };
}

function baseGeometry(view: View, mode: Mode, rowsUsed: number): Omit<Geometry, 'lineH' | 'promptY'> {
  const art = artSpec(view.art);
  const plate = titleOnPlate(view);
  const top = plate ? BOX_PAD : 0;
  switch (mode) {
    case 'scene': {
      // a blank row between the text and the prompt when there is room
      const n = Math.max(SCENE_ROWS_MIN, Math.min(SCENE_ROWS_MAX, rowsUsed + 2));
      // a short caption gets 9-pixel lines when they still fit the tallest caption box
      const roomy = rowsUsed > 0 && (rowsUsed + 2) * 9 <= SCENE_ROWS_MAX * LINE_H;
      const inner = roomy ? Math.max(SCENE_ROWS_MIN * LINE_H, (rowsUsed + 2) * 9) : n * LINE_H;
      // the box always reaches up over the foot of the picture, so no black gap opens between them
      const y0 = Math.min(PICTURE_H - 8, SCREEN_H - (inner + 2 * BOX_PAD));
      return { mode, art: art && { spec: art, y: 0, h: PICTURE_H, srcY: 0 }, box: { x0: 0, y0, x1: SCREEN_W, y1: SCREEN_H }, plate, textY: y0 + BOX_PAD, rows: n };
    }
    case 'strip': {
      const y0 = STRIP_H + 2;
      const focus = art ? (STRIP_FOCUS[art.key] ?? DEFAULT_FOCUS) : 0;
      return {
        mode,
        art: art && { spec: art, y: 0, h: STRIP_H, srcY: Math.max(0, Math.min(PICTURE_H - STRIP_H, focus)) },
        box: { x0: 0, y0, x1: SCREEN_W, y1: SCREEN_H },
        plate,
        textY: y0 + BOX_PAD,
        rows: interior(y0, SCREEN_H),
      };
    }
    case 'travel': {
      const st = statusRows(view.status ?? []);
      const sy = SCREEN_H - (st.length * LINE_H + 6);
      const y0 = STRIP_H + 2;
      return {
        mode,
        art: art && { spec: { ...art, rows: 6 }, y: 0, h: STRIP_H, srcY: 0 },
        box: { x0: 0, y0, x1: SCREEN_W, y1: sy - 1 },
        plate,
        textY: y0 + BOX_PAD,
        rows: interior(y0, sy - 1),
        status: { y: sy, rows: st },
      };
    }
    case 'text':
      return { mode, box: { x0: 0, y0: top, x1: SCREEN_W, y1: SCREEN_H }, plate, textY: top + BOX_PAD, rows: interior(top, SCREEN_H) };
  }
}

/** Rows of text a page of this mode can hold above the prompt line. */
export function capacity(view: View, mode: Mode): number {
  return geometry(view, mode, SCENE_ROWS_MAX).rows - 1;
}

/** Rows of text on the view's first page (above the prompt). */
export function textRows(view: View): number {
  return capacity(view, primaryMode(view));
}

/** Wrap a string to `width` columns; continuation lines are indented by `indent`. A word longer than a line is broken. */
export function wrap(text: string, width: number = TEXT_COLS, indent = 0): string[] {
  const out: string[] = [];
  for (const para of text.split('\n')) {
    let lead = '';
    let cur = '';
    const flush = () => {
      out.push(lead + cur);
      lead = ' '.repeat(indent);
      cur = '';
    };
    for (let w of para.split(' ')) {
      while (w.length > width - lead.length) {
        if (cur) flush();
        const room = width - lead.length;
        out.push(lead + w.slice(0, room));
        lead = ' '.repeat(indent);
        w = w.slice(room);
      }
      if (cur === '') cur = w;
      else if (lead.length + cur.length + 1 + w.length <= width) cur += ' ' + w;
      else {
        flush();
        cur = w;
      }
    }
    out.push(lead + cur);
  }
  return out;
}

/** Turn one authored line into rows. */
export function toRows(line: Line): Row[] {
  if (typeof line === 'string') return wrap(line).map((t) => ({ segs: [{ t }] }));
  if (Array.isArray(line)) return [{ segs: line }];
  return wrap(line.text, TEXT_COLS, line.indent ?? 0).map((t) => ({ segs: [{ t, c: line.color }], center: line.center }));
}

export const rowText = (r: Row): string => r.segs.map((s) => s.t).join('');
export const rowLength = (r: Row): number => rowText(r).length;

const itemColor = (item: MenuItem): Color | undefined => (item.disabled ? 'violet' : item.color);

/** Rows of one menu item: "3. Label" with a hanging indent. */
export function itemRows(n: number, item: MenuItem, index: number, width = TEXT_COLS): Row[] {
  const prefix = `${n}. `;
  const pad = ' '.repeat(prefix.length);
  return wrap(item.label, width - prefix.length).map((t, i) => ({
    segs: [{ t: (i === 0 ? prefix : pad) + t, c: itemColor(item) }],
    item: index,
  }));
}

/** Width of one column of a two-column menu. */
export const HALF_COLS = TEXT_COLS / 2;

/** True if every label fits a column of a two-column menu. */
export const fitsTwoColumns = (items: MenuItem[]): boolean => items.every((it, i) => `${i + 1}. ${it.label}`.length <= HALF_COLS - 1);

/** The numbered menu as rows: one column, or two (numbered down the left column, then the right). */
export function menuRows(items: MenuItem[], columns: 1 | 2 = 1): Row[] {
  if (columns === 2 && items.length > 1 && fitsTwoColumns(items)) {
    const h = Math.ceil(items.length / 2);
    const rows: Row[] = [];
    for (let i = 0; i < h; i++) {
      const left = items[i];
      const right = items[i + h];
      const segs: Seg[] = [{ t: `${i + 1}. ${left.label}`.padEnd(HALF_COLS), c: itemColor(left) }];
      if (right) segs.push({ t: `${i + h + 1}. ${right.label}`, c: itemColor(right) });
      rows.push({ segs, item: i, ...(right ? { item2: i + h, split: HALF_COLS } : {}) });
    }
    return rows;
  }
  return items.flatMap((it, i) => itemRows(i + 1, it, i));
}

function bodyRows(view: View): Row[] {
  const rows: Row[] = [];
  if (view.title && !titleOnPlate(view)) {
    for (const t of wrap(view.title)) rows.push({ segs: [{ t, c: 'amber' }], center: true });
    rows.push({ segs: [] });
  }
  for (const line of view.body ?? []) rows.push(...toRows(line));
  return rows;
}

/** A row with nothing to show (an authored '' line wraps to one empty segment). */
const blank = (r: Row | undefined): boolean => !!r && r.item === undefined && rowText(r).trim() === '';

function trimBlank(rows: Row[]): Row[] {
  let end = rows.length;
  while (end > 0 && blank(rows[end - 1])) end--;
  let start = 0;
  while (start < end && blank(rows[start])) start++;
  return rows.slice(start, end);
}

/**
 * Split a view into pages. All pages but the last are body text followed by "Press ENTER to continue".
 * The last page has the rest of the body and the numbered menu (if any). A page breaks at the last blank row that
 * fits, so a paragraph (or a lesson card) is not cut in two when it can be kept whole.
 * A scene shows its picture and caption first; what does not fit the caption follows under a slice of the picture.
 * A menu longer than its box is kept whole here; `windowRows` scrolls it.
 */
export function paginate(view: View, items: MenuItem[] = []): Page[] {
  const first = primaryMode(view);
  const modeFor = (n: number): Mode => (first === 'scene' && n > 0 ? 'strip' : first);
  let body = trimBlank(bodyRows(view));
  const menu = menuRows(items, view.columns ?? 1);
  const pages: Page[] = [];
  for (;;) {
    const mode = modeFor(pages.length);
    const cap = capacity(view, mode);
    // a blank row between the text and the menu, unless the text ends with a lead-in such as "You may:"
    // (and when dropping it is what lets the page fit)
    const tight = body.length + menu.length === cap;
    const sep = menu.length > 0 && body.length > 0 && !tight && !rowText(body[body.length - 1]).trimEnd().endsWith(':') ? 1 : 0;
    if (body.length + sep + menu.length <= cap || body.length === 0) {
      const rows = [...body];
      if (sep) rows.push({ segs: [] });
      rows.push(...menu);
      // a menu too long for a scene caption moves under a slice of the picture
      const fits = rows.length <= cap;
      pages.push({ rows: trimBlank(rows), last: true, mode: fits || mode !== 'scene' ? mode : 'strip' });
      return pages;
    }
    let take = Math.min(cap, body.length);
    if (body.length > take) {
      for (let i = take; i >= Math.max(1, Math.floor(cap / 3)); i--) {
        if (blank(body[i])) {
          take = i;
          break;
        }
      }
    }
    pages.push({ rows: trimBlank(body.slice(0, take)), last: false, mode });
    body = trimBlank(body.slice(take));
  }
}

/** Rows a page can show above its prompt. */
export const pageCapacity = (view: View, page: Page): number => capacity(view, page.mode);

/**
 * If a page has more rows than fit, scroll it so the highlighted menu item stays visible.
 * Returns the rows to draw, in order, from the top of the box.
 */
export function windowRows(page: Page, avail: number, highlight: number): Row[] {
  if (page.rows.length <= avail) return page.rows;
  const hi = page.rows.findIndex((r) => r.item === highlight || r.item2 === highlight);
  const at = hi < 0 ? 0 : hi;
  const start = Math.max(0, Math.min(at - Math.floor(avail / 2), page.rows.length - avail));
  const out = page.rows.slice(start, start + avail);
  if (start > 0) out[0] = { segs: [{ t: '   ↑ more', c: 'ice' }] };
  if (start + avail < page.rows.length) out[out.length - 1] = { segs: [{ t: '   ↓ more', c: 'ice' }] };
  return out;
}

/** The plain text of a screen, for assistive tech and tests: the title first, then the text, the status panel and the choices one per line. */
export function plainText(view: View, items: MenuItem[] = []): string {
  const lines: string[] = [];
  if (view.title) lines.push(view.title);
  for (const r of trimBlank(bodyRows(view)).slice(view.title && !titleOnPlate(view) ? wrap(view.title).length + 1 : 0)) lines.push(rowText(r));
  for (const s of view.status ?? []) lines.push(`${s.label}: ${s.value}`);
  items.forEach((it, i) => lines.push(`${i + 1}. ${it.label}`));
  return lines.join('\n');
}

/** What a screen reader hears when the selected choice changes: "2 of 5: Buy supplies" (a disabled one says so). */
export function choiceAnnouncement(items: MenuItem[], index: number): string {
  const it = items[index];
  if (!it) return '';
  return `${index + 1} of ${items.length}: ${it.label}${it.disabled ? ' (not available)' : ''}`;
}
