/**
 * Puts the composed screen on the canvas. The screen is a 280 x 192 indexed framebuffer (see `compose.ts`); the
 * canvas backing store is a whole multiple of that and the copy is done without smoothing, so every pixel stays a
 * crisp square at any size. It also runs the clock: the typewriter reveal, the blinking cursor, the picture wipe and
 * the gentle loops in the pictures (all still when the player asked for reduced motion).
 */
import { Pixels } from './art/gfx';
import { STILL, compose, revealLength, wipe } from './compose';
import type { Frame } from './compose';
import { CHAR_W, SCREEN_H, SCREEN_W, TEXT_COLS, artSpec } from './layout';
import type { Geometry, Row } from './layout';

export type { Frame };

/** Typewriter speed in characters a second; a long page is sped up to finish within REVEAL_MAX_S. */
export const REVEAL_CPS = 90;
export const REVEAL_MAX_S = 1.2;
/** The picture wipe: 8 steps over this many milliseconds. */
export const WIPE_MS = 260;
const FPS = 15;

/** Characters shown `elapsed` seconds into a reveal of `total` characters. */
export function revealAt(elapsed: number, total: number): number {
  const rate = Math.max(REVEAL_CPS, total / REVEAL_MAX_S);
  return Math.floor(elapsed * rate);
}

export class Renderer {
  readonly ctx: CanvasRenderingContext2D;
  private scale = 1;
  private readonly px = new Pixels(SCREEN_W, SCREEN_H);
  private readonly before = new Pixels(SCREEN_W, SCREEN_H);
  private readonly mixed = new Pixels(SCREEN_W, SCREEN_H);
  private readonly off: HTMLCanvasElement;
  private readonly offCtx: CanvasRenderingContext2D;
  private readonly img: ImageData;
  private frame: Frame | null = null;
  private geo: Geometry | null = null;
  private revealStart = 0;
  private revealTotal = 0;
  private wipeStart = -1;
  private artKey = '';
  private suspended = false;
  private lastTick = 0;
  private readonly t0 = performance.now();

  constructor(
    readonly canvas: HTMLCanvasElement,
    readonly reducedMotion: boolean,
  ) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas is not available');
    this.ctx = ctx;
    this.off = document.createElement('canvas');
    this.off.width = SCREEN_W;
    this.off.height = SCREEN_H;
    const oc = this.off.getContext('2d');
    if (!oc) throw new Error('Canvas is not available');
    this.offCtx = oc;
    this.img = oc.createImageData(SCREEN_W, SCREEN_H);
    this.setBacking(2);
    const loop = (now: number) => {
      this.tick(now);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  /** Choose the backing resolution for a displayed width in CSS pixels. */
  fit(cssWidth: number, dpr: number): void {
    const s = Math.max(1, Math.min(12, Math.ceil((cssWidth * dpr) / SCREEN_W - 0.01)));
    if (s !== this.scale) {
      this.setBacking(s);
      this.paint();
    }
  }

  private setBacking(s: number): void {
    this.scale = s;
    this.canvas.width = SCREEN_W * s;
    this.canvas.height = SCREEN_H * s;
  }

  /** The context for the mini-games: logical coordinates, no smoothing. The screens stop drawing until the next `show`. */
  logicalContext(): CanvasRenderingContext2D {
    this.suspended = true;
    const c = this.ctx;
    c.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    c.imageSmoothingEnabled = false;
    return c;
  }

  /** Show a frame. `fresh` starts the typewriter (a new page); otherwise only the highlight or prompt changed. */
  show(frame: Frame, fresh: boolean): void {
    const now = performance.now();
    const key = artSpec(frame.view.art)?.key ?? '';
    const changed = key !== this.artKey || this.suspended;
    this.suspended = false;
    if (fresh) {
      this.revealStart = now;
      this.revealTotal = this.reducedMotion ? 0 : revealLength(frame.rows);
    }
    if (changed && !this.reducedMotion && this.frame) {
      this.before.data.set(this.px.data);
      this.wipeStart = now;
    }
    this.artKey = key;
    this.frame = frame;
    this.paint(now);
  }

  /** True while the typewriter is still running. */
  revealing(now = performance.now()): boolean {
    return this.revealTotal > 0 && revealAt((now - this.revealStart) / 1000, this.revealTotal) < this.revealTotal;
  }

  /** Show the whole page at once (ENTER or a tap during the reveal). */
  finishReveal(): void {
    this.revealTotal = 0;
    this.wipeStart = -1;
    this.paint();
  }

  /** The menu item under a logical point, if any. */
  itemAt(x: number, y: number): number | undefined {
    if (!this.geo || !this.frame) return undefined;
    const i = Math.floor((y - this.geo.textY + 1) / this.geo.lineH);
    const row: Row | undefined = this.frame.rows[i];
    if (!row || i >= this.geo.rows - 1) return undefined;
    const col = Math.floor((x - CHAR_W) / CHAR_W);
    if (row.item2 !== undefined && col >= (row.split ?? TEXT_COLS)) return row.item2;
    return row.item;
  }

  private tick(now: number): void {
    if (this.suspended || !this.frame) return;
    const busy = this.revealing(now) || this.wipeStart >= 0;
    if (this.reducedMotion && !busy) return;
    if (now - this.lastTick < 1000 / FPS && !busy) return;
    this.paint(now);
  }

  private paint(now = performance.now()): void {
    if (!this.frame || this.suspended) return;
    this.lastTick = now;
    // requestAnimationFrame timestamps can be a hair older than t0: the clock never runs backwards (a negative time broke the two-frame animations)
    const t = this.reducedMotion ? 0 : Math.max(0, (now - this.t0) / 1000);
    const reveal = this.revealTotal > 0 ? revealAt((now - this.revealStart) / 1000, this.revealTotal) : Infinity;
    const look = this.reducedMotion ? STILL : { t, reveal, cursorOn: Math.floor(t * 2.5) % 2 === 0 };
    this.geo = compose(this.px, this.frame, look);
    let shown = this.px;
    if (this.wipeStart >= 0) {
      const step = Math.floor(((now - this.wipeStart) / WIPE_MS) * 8) + 1;
      if (step >= 8) this.wipeStart = -1;
      else {
        wipe(this.before, this.px, this.mixed, step);
        shown = this.mixed;
      }
    }
    shown.toRGBA(this.img.data);
    this.offCtx.putImageData(this.img, 0, 0);
    const c = this.ctx;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.imageSmoothingEnabled = false;
    c.drawImage(this.off, 0, 0, this.canvas.width, this.canvas.height);
    this.canvas.dataset.settled = this.revealing(now) || this.wipeStart >= 0 ? 'no' : 'yes';
  }
}
