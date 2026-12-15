/**
 * The text grid and the picture area on one canvas. The canvas is 280 x 192 logical pixels; its backing store is
 * a whole multiple of that so text stays crisp, and the page scales it by CSS with pixelated rendering.
 * Characters sit on a 40 x 24 grid (7 x 8 logical pixels each), drawn in VT323.
 */
import { drawArt } from './art';
import { ART_ROWS, COLS, ROWS, artSpec } from './layout';
import type { ArtSpec, Row, Seg } from './layout';
import { LOGICAL_HEIGHT, LOGICAL_WIDTH, PALETTE } from './minigames/types';

export const CELL_W = LOGICAL_WIDTH / COLS; // 7
export const CELL_H = LOGICAL_HEIGHT / ROWS; // 8

export interface Frame {
  art?: ArtSpec | string;
  /** Text rows from the top of the text area. */
  rows: Row[];
  /** Highlighted menu item (drawn as inverse video). */
  highlight?: number;
  /** The prompt line at the bottom. */
  prompt: Seg[];
  /** Draw a block cursor after the prompt. */
  cursor?: boolean;
}

export class Renderer {
  readonly ctx: CanvasRenderingContext2D;
  private scale = 1;
  private fontSize = 16;
  private squash = 1;
  private ascent = 6;
  private last: Frame | null = null;

  constructor(readonly canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas is not available');
    this.ctx = ctx;
    this.setBacking(2);
  }

  /** Choose the backing resolution for a displayed width in CSS pixels. */
  fit(cssWidth: number, dpr: number): void {
    const s = Math.max(2, Math.min(8, Math.ceil((cssWidth * dpr) / LOGICAL_WIDTH)));
    if (s !== this.scale) {
      this.setBacking(s);
      if (this.last) this.draw(this.last);
    }
  }

  private setBacking(s: number): void {
    this.scale = s;
    this.canvas.width = LOGICAL_WIDTH * s;
    this.canvas.height = LOGICAL_HEIGHT * s;
    this.calibrate();
  }

  /** Work out the font size and vertical squash so VT323 fills a 7 x 8 cell. */
  calibrate(): void {
    const c = this.ctx;
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.font = '100px VT323, monospace';
    const adv = c.measureText('M').width / 100;
    const h = c.measureText('H');
    const g = c.measureText('g');
    const asc = h.actualBoundingBoxAscent / 100;
    const desc = g.actualBoundingBoxDescent / 100;
    c.restore();
    this.fontSize = adv > 0 ? CELL_W / adv : 17;
    const glyphH = (asc + desc) * this.fontSize || 14;
    this.squash = Math.min(1, (CELL_H - 0.5) / glyphH);
    this.ascent = asc * this.fontSize * this.squash;
  }

  /** The context set up for mini-games: logical coordinates, no smoothing. */
  logicalContext(): CanvasRenderingContext2D {
    const c = this.ctx;
    c.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    c.imageSmoothingEnabled = false;
    return c;
  }

  /** Which text row a logical y coordinate falls on. */
  rowAt(y: number): number {
    return Math.floor(y / CELL_H);
  }

  draw(frame: Frame): void {
    this.last = frame;
    const c = this.logicalContext();
    c.fillStyle = PALETTE.black;
    c.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    const art = artSpec(frame.art);
    const top = art ? (art.rows ?? ART_ROWS) : 0;
    if (art) drawArt(c, art);
    c.font = `${this.fontSize}px VT323, monospace`;
    c.textBaseline = 'alphabetic';
    c.textAlign = 'left'; // the mini-games leave their own alignment on the shared context
    frame.rows.forEach((row, i) => this.drawRow(row, top + i, row.item !== undefined && row.item === frame.highlight));
    this.drawRow({ segs: frame.prompt }, ROWS - 1, false);
    if (frame.cursor) {
      const len = frame.prompt.reduce((n, s) => n + s.t.length, 0);
      c.fillStyle = PALETTE.white;
      c.fillRect(Math.min(len, COLS - 1) * CELL_W, (ROWS - 1) * CELL_H + 1, CELL_W - 1, CELL_H - 2);
    }
  }

  private drawRow(row: Row, r: number, inverse: boolean): void {
    const c = this.ctx;
    const y = r * CELL_H;
    const len = row.segs.reduce((n, s) => n + s.t.length, 0);
    if (inverse) {
      c.fillStyle = PALETTE.ice;
      c.fillRect(0, y, LOGICAL_WIDTH, CELL_H);
    }
    let col = row.center ? Math.max(0, Math.floor((COLS - len) / 2)) : 0;
    for (const seg of row.segs) {
      c.fillStyle = inverse ? PALETTE.black : PALETTE[seg.c ?? 'white'];
      for (const ch of seg.t) {
        if (ch !== ' ') {
          c.save();
          c.translate(col * CELL_W, y + this.ascent + 0.5);
          c.scale(1, this.squash);
          c.fillText(ch, 0, 0);
          c.restore();
        }
        col++;
      }
    }
  }
}
