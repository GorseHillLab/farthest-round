/**
 * A tiny drawing toolkit for the pictures: rectangles, dithers and palette-indexed pixel maps, all in the
 * 8-colour palette and in logical (280 x 192) coordinates. Every picture is drawn from code; nothing is loaded.
 */
import { PALETTE } from '../minigames/types';
import type { Color } from '../layout';

/** One-letter codes used in pixel maps. '.' is transparent. */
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

export class Gfx {
  constructor(
    readonly ctx: CanvasRenderingContext2D,
    readonly w: number,
    readonly h: number,
  ) {}

  rect(x: number, y: number, w: number, h: number, c: Color): void {
    this.ctx.fillStyle = PALETTE[c];
    this.ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  /** A checkerboard of two colours (the way to get a "grey" in eight colours). */
  dither(x: number, y: number, w: number, h: number, c1: Color, c2: Color, phase = 0): void {
    this.rect(x, y, w, h, c1);
    this.ctx.fillStyle = PALETTE[c2];
    for (let j = 0; j < h; j++) {
      for (let i = (j + phase) % 2; i < w; i += 2) this.ctx.fillRect(x + i, y + j, 1, 1);
    }
  }

  px(x: number, y: number, c: Color): void {
    this.rect(x, y, 1, 1, c);
  }

  /** Draw a pixel map (rows of letters from CODE) with its top-left at x, y. */
  sprite(map: readonly string[], x: number, y: number, scale = 1, flip = false): void {
    for (let j = 0; j < map.length; j++) {
      const row = map[j];
      for (let i = 0; i < row.length; i++) {
        const ch = flip ? row[row.length - 1 - i] : row[i];
        const c = CODE[ch];
        if (c) this.rect(x + i * scale, y + j * scale, scale, scale, c);
      }
    }
  }

  /** A filled triangle-ish mound: widest at the base. */
  mound(cx: number, base: number, width: number, height: number, c: Color, cap?: Color): void {
    for (let r = 0; r < height; r++) {
      const wd = Math.max(1, Math.round((width * (r + 1)) / height));
      const y = base - height + r;
      this.rect(cx - wd / 2, y, wd, 1, cap && r < height * 0.3 ? cap : c);
    }
  }

  disc(cx: number, cy: number, r: number, c: Color): void {
    for (let j = -r; j <= r; j++) {
      const half = Math.floor(Math.sqrt(r * r - j * j));
      this.rect(cx - half, cy + j, half * 2 + 1, 1, c);
    }
  }
}

/** A small deterministic hash for scattering stars and ice. */
export function hash(n: number): number {
  let x = (n + 0x9e3779b9) | 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}

export function stars(g: Gfx, n: number, seed: number, ymax: number, c: Color = 'white'): void {
  for (let i = 0; i < n; i++) g.px(Math.floor(hash(seed + i * 2) * g.w), Math.floor(hash(seed + i * 2 + 1) * ymax), c);
}

/** Stack of horizontal sky bands, each dithered into the next. */
export function sky(g: Gfx, bands: Color[], height: number): void {
  const bh = height / bands.length;
  bands.forEach((c, i) => {
    const y = Math.round(i * bh);
    g.rect(0, y, g.w, Math.ceil(bh) + 1, c);
    if (i > 0) g.dither(0, y - 1, g.w, 3, bands[i - 1], c);
  });
}

export function sea(g: Gfx, y: number, c1: Color, c2: Color): void {
  g.rect(0, y, g.w, g.h - y, c1);
  for (let j = y + 3; j < g.h; j += 5) {
    for (let i = (j * 7) % 13; i < g.w; i += 13) g.rect(i, j, 4, 1, c2);
  }
}

export function floe(g: Gfx, x: number, y: number, w: number, h = 3): void {
  g.rect(x, y, w, 1, 'white');
  g.rect(x + 1, y + 1, w - 2, h - 1, 'ice');
  g.rect(x + 2, y + h, w - 4, 1, 'white');
}

export function snow(g: Gfx, y: number, tone: Color = 'white'): void {
  g.rect(0, y, g.w, g.h - y, tone);
  for (let i = 0; i < 18; i++) g.rect(Math.floor(hash(i * 5 + y) * g.w), y + 2 + Math.floor(hash(i * 3 + 1) * (g.h - y - 3)), 6, 1, 'ice');
}

/** The expedition ship, side on. `sails` draws square sails; `ink` is the hull and rigging colour. */
export function ship(g: Gfx, cx: number, base: number, opts: { sails?: boolean; ink?: Color; scale?: number; lean?: number } = {}): void {
  const s = opts.scale ?? 1;
  const ink = opts.ink ?? 'black';
  const u = (n: number) => Math.round(n * s);
  // hull
  const rows: [number, number][] = [[52, 0], [50, 1], [48, 2], [45, 3], [41, 4], [36, 5]];
  rows.forEach(([wd, k]) => g.rect(cx - u(wd / 2), base - u(8) + u(k * 1.4), u(wd), Math.max(1, u(1.4)), ink));
  g.rect(cx - u(26), base - u(8), u(52), Math.max(1, u(1)), 'amber');
  g.rect(cx - u(22), base - u(4), u(44), Math.max(1, u(1)), 'orange');
  // bowsprit and masts
  g.rect(cx + u(26), base - u(10), u(8), 1, ink);
  const masts: [number, number][] = [[-17, 30], [0, 38], [17, 28]];
  for (const [dx, h] of masts) {
    g.rect(cx + u(dx), base - u(8) - u(h), Math.max(1, u(1)), u(h), ink);
    if (opts.sails) {
      const top = base - u(8) - u(h) + u(3);
      g.rect(cx + u(dx) - u(7), top, u(15), u(9), 'white');
      g.rect(cx + u(dx) - u(7), top + u(9) + 1, u(15), u(8), 'white');
      g.rect(cx + u(dx) - u(7), top + u(4), u(15), 1, 'ice');
      g.rect(cx + u(dx) - u(7), top + u(13), u(15), 1, 'ice');
      g.rect(cx + u(dx) - u(7), top - 1, u(15), 1, ink);
    } else {
      g.rect(cx + u(dx) - u(7), base - u(8) - u(h) + u(4), u(15), 1, ink);
    }
  }
  // flag at the top of the tallest mast
  g.rect(cx + 1, base - u(8) - u(38) - u(3), u(5), u(3), 'orange');
}

export const PENGUIN = ['..kkk..', '.kkkkk.', '.kwkwk.', '.kkokk.', '.kwwwk.', 'kkwwwkk', 'kkwwwkk', '.kwwwk.', '.kkkkk.', '.o...o.'];
export const DOG = ['.......kk.....', '..k...kkkk....', '.kkkkkkkkko...', '.kkwwkkkkk....', '.kkkkkkkkk....', '..k.k..k.k....', '..k.k..k.k....'];
export const PERSON = ['.ooo.', '.oio.', 'ooooo', 'ooooo', 'ooooo', '.k.k.', '.k.k.'];
export const PERSON_DARK = ['.kkk.', '.kik.', 'kkkkk', 'kkkkk', 'kkkkk', '.k.k.', '.k.k.'];
export const SEAL = ['..........kk..', '.....kkkkkkkk.', '.kkkkkkkkkkkkk', 'kkkkwwkkkkkkk.', '.kkkkkkkkkk...', '..k.......kk..'];
export const FLAG = ['oooooo', 'oooooo', 'oooooo', 'k.....', 'k.....', 'k.....'];
