/**
 * Pure text layout for the 40 x 24 character screen: wrapping, rows, pagination. No canvas, no DOM.
 * Screens describe a `View`; the renderer draws the `Page`s this module builds.
 */
import type { PALETTE } from './minigames/types';

export const COLS = 40;
export const ROWS = 24;
/** Rows taken by a picture at the top of the screen. */
export const ART_ROWS = 11;

export type Color = keyof typeof PALETTE;

/** A run of text in one colour. */
export interface Seg {
  t: string;
  c?: Color;
}

export type Line = string | Seg[] | { text: string; color?: Color; indent?: number; center?: boolean };

export interface ArtSpec {
  key: string;
  /** Rows the picture takes (default ART_ROWS, 8 pixels each). */
  rows?: number;
  /** For the voyage map: 0..1 along the route. */
  progress?: number;
  /** For the voyage map: landmark positions 0..1 and whether each is behind us. */
  marks?: { at: number; done: boolean }[];
}

export interface View {
  title?: string;
  art?: ArtSpec | string;
  body?: Line[];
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
}

export interface Page {
  /** Rows from the top of the text area. */
  rows: Row[];
  /** True on the last page (where the menu lives). */
  last: boolean;
}

export const artSpec = (a: View['art']): ArtSpec | undefined => (typeof a === 'string' ? { key: a } : a);

/** Rows of text area available above the prompt line. */
export function textRows(view: View): number {
  const art = artSpec(view.art);
  return ROWS - (art ? (art.rows ?? ART_ROWS) : 0) - 1;
}

/** Wrap a string to `width` columns; continuation lines are indented by `indent`. A word longer than a line is broken. */
export function wrap(text: string, width: number = COLS, indent = 0): string[] {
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
  return wrap(line.text, COLS, line.indent ?? 0).map((t) => ({ segs: [{ t, c: line.color }], center: line.center }));
}

export const rowText = (r: Row): string => r.segs.map((s) => s.t).join('');
export const rowLength = (r: Row): number => rowText(r).length;

/** Rows of one menu item: "3. Label" with a hanging indent. */
export function itemRows(n: number, item: MenuItem, index: number): Row[] {
  const prefix = `${n}. `;
  const pad = ' '.repeat(prefix.length);
  const color = item.disabled ? 'violet' : item.color;
  return wrap(item.label, COLS - prefix.length).map((t, i) => ({
    segs: [{ t: (i === 0 ? prefix : pad) + t, c: color }],
    item: index,
  }));
}

function bodyRows(view: View): Row[] {
  const rows: Row[] = [];
  if (view.title) {
    for (const t of wrap(view.title)) rows.push({ segs: [{ t, c: 'amber' }], center: true });
    if (!view.art) rows.push({ segs: [] });
  }
  for (const line of view.body ?? []) rows.push(...toRows(line));
  return rows;
}

function trimBlank(rows: Row[]): Row[] {
  let end = rows.length;
  while (end > 0 && rows[end - 1].segs.length === 0) end--;
  let start = 0;
  while (start < end && rows[start].segs.length === 0) start++;
  return rows.slice(start, end);
}

/**
 * Split a view into pages. All pages but the last are body text followed by "Press ENTER to continue".
 * The last page has the rest of the body and the numbered menu (if any). A menu longer than the screen is
 * kept whole here; `windowRows` scrolls it.
 */
export function paginate(view: View, items: MenuItem[] = []): Page[] {
  const avail = textRows(view);
  let body = bodyRows(view);
  const menu: Row[] = items.flatMap((it, i) => itemRows(i + 1, it, i));
  const sep = items.length > 0 && body.length > 0 ? 1 : 0;
  const pages: Page[] = [];
  while (body.length + sep + menu.length > avail && body.length > 0) {
    let take = Math.min(avail, body.length);
    if (take === avail && body.length > avail) {
      // prefer to break after a blank row near the end of the page
      for (let i = take - 1; i >= take - 6 && i > 0; i--) {
        if (body[i].segs.length === 0) {
          take = i;
          break;
        }
      }
    }
    pages.push({ rows: trimBlank(body.slice(0, take)), last: false });
    body = body.slice(take);
    while (body.length > 0 && body[0].segs.length === 0) body = body.slice(1);
  }
  const rows = [...body];
  if (sep && rows.length > 0) rows.push({ segs: [] });
  rows.push(...menu);
  pages.push({ rows: trimBlank(rows), last: true });
  return pages;
}

/**
 * If a page has more rows than fit, scroll it so the highlighted menu item stays visible.
 * Returns the rows to draw, in order, from the top of the text area.
 */
export function windowRows(page: Page, avail: number, highlight: number): Row[] {
  if (page.rows.length <= avail) return page.rows;
  const hi = page.rows.findIndex((r) => r.item === highlight);
  const at = hi < 0 ? 0 : hi;
  let start = Math.max(0, Math.min(at - Math.floor(avail / 2), page.rows.length - avail));
  start = Math.max(0, start);
  const out = page.rows.slice(start, start + avail);
  if (start > 0) out[0] = { segs: [{ t: '   ^ more', c: 'ice' }] };
  if (start + avail < page.rows.length) out[out.length - 1] = { segs: [{ t: '   v more', c: 'ice' }] };
  return out;
}

/** The plain text of a screen, for assistive tech and tests. */
export function plainText(view: View, items: MenuItem[] = []): string {
  const pages = paginate(view, items);
  return pages.map((p) => p.rows.map(rowText).join('\n')).join('\n');
}
