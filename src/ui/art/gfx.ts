/**
 * The drawing toolkit for everything on the main screen: an indexed framebuffer (one byte per pixel, the 8-colour
 * palette), and a `Gfx` window onto it with rectangles, lines, filled polygons, discs, pixel maps, ordered (Bayer)
 * dithering and the pixel font. Pure: no canvas, no DOM, so pictures and screens can be drawn and checked in tests.
 */
import { GLYPH_H, GLYPH_W, glyph } from '../font';
import type { Color } from '../layout';
import { PALETTE } from '../minigames/types';

export const COLORS: readonly Color[] = ['black', 'white', 'ice', 'deepBlue', 'green', 'violet', 'orange', 'amber'];
export const IDX = Object.fromEntries(COLORS.map((c, i) => [c, i])) as Record<Color, number>;

/** One screen of palette indices. */
export class Pixels {
  readonly data: Uint8Array;
  constructor(
    readonly w: number,
    readonly h: number,
  ) {
    this.data = new Uint8Array(w * h);
  }
  get(x: number, y: number): Color {
    return COLORS[this.data[y * this.w + x]];
  }
  /** RGBA bytes for an ImageData of the same size. */
  toRGBA(out: Uint8ClampedArray): void {
    const lut = COLORS.map((c) => {
      const hex = PALETTE[c];
      return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
    });
    for (let i = 0; i < this.data.length; i++) {
      const [r, g, b] = lut[this.data[i]];
      out[i * 4] = r;
      out[i * 4 + 1] = g;
      out[i * 4 + 2] = b;
      out[i * 4 + 3] = 255;
    }
  }
}

/** The 4 x 4 ordered-dither matrix (0..15). */
const BAYER = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];
export const bayer = (x: number, y: number): number => BAYER[y & 3][x & 3];

/** A colour, or two colours mixed by ordered dithering: `level` 0 is all `a`, 16 is all `b`. */
export type Ink = Color | { a: Color; b: Color; level: number };
export const mix = (a: Color, b: Color, level: number): Ink => ({ a, b, level });

/** A small deterministic hash (0..1) for scattering stars, snow and ice. */
export function hash(n: number): number {
  let x = (n + 0x9e3779b9) | 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}

export type Pt = [number, number];

/** A window onto the framebuffer: local coordinates, clipped to the window. `t` is the animation clock in seconds (0 for still pictures). */
export class Gfx {
  constructor(
    readonly buf: Pixels,
    readonly ox = 0,
    readonly oy = 0,
    readonly w = buf.w,
    readonly h = buf.h,
    readonly t = 0,
    /** The visible part of the window in local rows (a cropped picture draws only these). */
    readonly clipTop = 0,
    readonly clipBottom = h,
  ) {}

  /** A window inside this one. */
  sub(x: number, y: number, w: number, h: number): Gfx {
    return new Gfx(this.buf, this.ox + x, this.oy + y, w, h, this.t);
  }

  private put(x: number, y: number, ink: Ink): void {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h || y < this.clipTop || y >= this.clipBottom) return;
    const X = x + this.ox;
    const Y = y + this.oy;
    if (X < 0 || Y < 0 || X >= this.buf.w || Y >= this.buf.h) return;
    let c: Color;
    if (typeof ink === 'string') c = ink;
    else c = ink.level > bayer(X, Y) ? ink.b : ink.a;
    this.buf.data[Y * this.buf.w + X] = IDX[c];
  }

  get(x: number, y: number): Color {
    const X = Math.round(x) + this.ox;
    const Y = Math.round(y) + this.oy;
    if (X < 0 || Y < 0 || X >= this.buf.w || Y >= this.buf.h) return 'black';
    return this.buf.get(X, Y);
  }

  px(x: number, y: number, c: Ink): void {
    this.put(Math.round(x), Math.round(y), c);
  }

  rect(x: number, y: number, w: number, h: number, c: Ink): void {
    const x0 = Math.round(x);
    const y0 = Math.round(y);
    const x1 = Math.round(x + w);
    const y1 = Math.round(y + h);
    for (let j = Math.max(y0, 0); j < Math.min(y1, this.h); j++) for (let i = Math.max(x0, 0); i < Math.min(x1, this.w); i++) this.put(i, j, c);
  }

  /** Ordered dither of `b` over `a` (level 0..16). */
  dither(x: number, y: number, w: number, h: number, a: Color, b: Color, level = 8): void {
    this.rect(x, y, w, h, mix(a, b, level));
  }

  /** A vertical gradient from `a` at the top to `b` at the bottom, by ordered dithering. */
  vgrad(x: number, y: number, w: number, h: number, a: Color, b: Color): void {
    for (let j = 0; j < h; j++) this.rect(x, y + j, w, 1, mix(a, b, Math.round(((j + 0.5) / h) * 16)));
  }

  /** Sky bands from top to bottom, each dithered into the next over `soft` rows. */
  bands(y: number, stops: [Color, number][], soft = 6): void {
    for (let i = 0; i < stops.length; i++) {
      const [c, h] = stops[i];
      const top = y + stops.slice(0, i).reduce((n, s) => n + s[1], 0);
      this.rect(0, top, this.w, h, c);
      if (i > 0) {
        const prev = stops[i - 1][0];
        for (let j = 0; j < soft; j++) this.rect(0, top - Math.floor(soft / 2) + j, this.w, 1, mix(prev, c, Math.round(((j + 0.5) / soft) * 16)));
      }
    }
  }

  line(x0: number, y0: number, x1: number, y1: number, c: Ink): void {
    x0 = Math.round(x0);
    y0 = Math.round(y0);
    x1 = Math.round(x1);
    y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      this.put(x0, y0, c);
      if (x0 === x1 && y0 === y1) return;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x0 += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y0 += sy;
      }
    }
  }

  /** A filled polygon (even-odd, sampled at pixel centres). */
  poly(pts: Pt[], c: Ink): void {
    let ymin = Infinity;
    let ymax = -Infinity;
    for (const [, y] of pts) {
      ymin = Math.min(ymin, y);
      ymax = Math.max(ymax, y);
    }
    for (let y = Math.max(0, Math.floor(ymin)); y <= Math.min(this.h - 1, Math.ceil(ymax)); y++) {
      const yc = y + 0.5;
      const xs: number[] = [];
      for (let i = 0; i < pts.length; i++) {
        const [ax, ay] = pts[i];
        const [bx, by] = pts[(i + 1) % pts.length];
        if ((ay <= yc && by > yc) || (by <= yc && ay > yc)) xs.push(ax + ((yc - ay) / (by - ay)) * (bx - ax));
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const from = Math.round(xs[k]);
        const to = Math.round(xs[k + 1]);
        for (let x = from; x < to; x++) this.put(x, y, c);
      }
    }
  }

  disc(cx: number, cy: number, r: number, c: Ink): void {
    this.ellipse(cx, cy, r, r, c);
  }

  ellipse(cx: number, cy: number, rx: number, ry: number, c: Ink): void {
    for (let j = -Math.ceil(ry); j <= Math.ceil(ry); j++) {
      const k = 1 - (j * j) / ((ry + 0.5) * (ry + 0.5));
      if (k < 0) continue;
      const half = Math.round(rx * Math.sqrt(k));
      this.rect(cx - half, cy + j, half * 2 + 1, 1, c);
    }
  }

  /**
   * A pixel map: rows of letters, each a colour code (see CODE), '.' transparent. Extra codes can be passed in `pal`.
   */
  sprite(map: readonly string[], x: number, y: number, opts: { scale?: number; flip?: boolean; pal?: Record<string, Color> } = {}): void {
    const s = opts.scale ?? 1;
    for (let j = 0; j < map.length; j++) {
      const row = map[j];
      for (let i = 0; i < row.length; i++) {
        const ch = opts.flip ? row[row.length - 1 - i] : row[i];
        const c = opts.pal?.[ch] ?? CODE[ch];
        if (c) this.rect(x + i * s, y + j * s, s, s, c);
      }
    }
  }

  /** Text in the pixel font, one 7 x 8 cell per character (times `scale`). */
  text(x: number, y: number, s: string, c: Ink, scale = 1): void {
    for (let n = 0; n < s.length; n++) {
      const g = glyph(s[n]);
      const cx = x + n * GLYPH_W * scale;
      for (let r = 0; r < GLYPH_H; r++) {
        const bits = g[r];
        if (!bits) continue;
        for (let b = 0; b < GLYPH_W; b++) if (bits & (1 << (GLYPH_W - 1 - b))) this.rect(cx + b * scale, y + r * scale, scale, scale, c);
      }
    }
  }
}

/** One-letter colour codes used in pixel maps. '.' is transparent. */
export const CODE: Record<string, Color> = {
  k: 'black',
  w: 'white',
  i: 'ice',
  b: 'deepBlue',
  g: 'green',
  v: 'violet',
  o: 'orange',
  a: 'amber',
};

/** Width in pixels of a string in the pixel font. */
export const textWidth = (s: string, scale = 1): number => s.length * GLYPH_W * scale;
