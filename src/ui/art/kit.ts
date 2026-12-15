/**
 * The pieces the pictures are built from: skies, seas, aurora, ice, mountains, the expedition ship, boats, huts,
 * people, dogs, penguins and birds. Everything is original pixel art drawn from code in the 8-colour palette: bold
 * flat shapes, white highlights on the side facing the light, dithering only for soft things (sky, aurora, mist).
 * `g.t` is the animation clock in seconds; at 0 everything stands still.
 */
import type { Color } from '../layout';
import { hash, mix } from './gfx';
import type { Gfx, Ink, Pt } from './gfx';

// ---------------------------------------------------------------- noise and helpers

/** Smooth 1-D value noise in 0..1. */
export function noise(x: number, seed = 0): number {
  const i = Math.floor(x);
  const f = x - i;
  const a = hash(i * 7919 + seed * 104729);
  const b = hash((i + 1) * 7919 + seed * 104729);
  const s = f * f * (3 - 2 * f);
  return a + (b - a) * s;
}

/** A ridge line: height above `base` at x, from octaves of noise. */
export function ridge(x: number, seed: number, scale: number, rough = 0.5): number {
  return noise(x / scale, seed) * (1 - rough) + noise((x * 3) / scale, seed + 1) * rough * 0.7 + noise((x * 9) / scale, seed + 2) * rough * 0.3;
}

const wave = (t: number, speed: number, phase = 0): number => Math.sin(t * speed + phase);

// ---------------------------------------------------------------- sky

/** A sky from `top` colour at y=0 to `bottom` at the horizon, with a band of dithered blending. */
export function sky(g: Gfx, horizon: number, stops: [Color, number][]): void {
  // the last colour runs on down, so whatever is drawn over the ground never leaves a gap
  g.rect(0, 0, g.w, g.h, stops[stops.length - 1][0]);
  g.bands(0, stops, 8);
  void horizon;
}

export function stars(g: Gfx, n: number, seed: number, ymax: number, twinkle = true): void {
  for (let i = 0; i < n; i++) {
    const x = Math.floor(hash(seed + i * 2) * g.w);
    const y = Math.floor(hash(seed + i * 2 + 1) * ymax);
    const big = hash(seed + i * 5) > 0.9;
    const lit = !twinkle || g.t === 0 || Math.sin(g.t * 2 + i * 1.7) > -0.7;
    if (!lit) continue;
    g.px(x, y, hash(seed + i * 3) > 0.7 ? 'ice' : 'white');
    if (big) {
      g.px(x - 1, y, 'deepBlue');
      g.px(x + 1, y, 'deepBlue');
      g.px(x, y - 1, 'deepBlue');
      g.px(x, y + 1, 'deepBlue');
    }
  }
}

/**
 * Aurora curtains: ribbons of light whose lower edge waves, fading upward in ordered dither. Ripples with `g.t`.
 */
export function aurora(g: Gfx, x0: number, x1: number, base: number, height: number, seed = 1, colors: [Color, Color] = ['green', 'violet']): void {
  const t = g.t;
  for (let x = x0; x < x1; x++) {
    const u = (x - x0) / (x1 - x0);
    const edge = base + Math.sin(u * 7 + seed + t * 0.6) * 5 + Math.sin(u * 17 + seed * 3 - t * 0.9) * 2;
    const env = Math.sin(u * Math.PI) ** 0.6;
    const h = height * env * (0.6 + 0.4 * noise(x / 9 + t * 0.4, seed));
    // rays: some columns brighter
    const ray = noise(x / 3 + t * 0.8, seed + 5) > 0.55 ? 3 : 0;
    for (let j = 0; j < h; j++) {
      const y = Math.round(edge - j);
      const k = 1 - j / h;
      const lvl = Math.round(k * 12) + ray;
      if (j < 2) g.px(x, y, mix(colors[0], 'white', 6));
      else if (j < h * 0.55) g.px(x, y, mix('black', colors[0], Math.min(16, lvl + 2)));
      else g.px(x, y, mix('black', colors[1], Math.min(14, lvl + 3)));
    }
  }
}

/** A low sun or moon disc with a dithered halo over the sky colour `bg`. */
export function sun(g: Gfx, x: number, y: number, r: number, bg: Color, c: Color = 'amber', halo: Color = 'orange'): void {
  g.disc(x, y, r + 6, mix(bg, halo, 4));
  g.disc(x, y, r + 3, mix(bg, halo, 9));
  g.disc(x, y, r, c);
  g.disc(x - Math.round(r / 3), y - Math.round(r / 3), Math.max(1, Math.round(r / 3)), 'white');
}

// ---------------------------------------------------------------- land, ice and sea

/** A mountain range: a jagged ridge with snow on the lit (left) faces and shade on the others. */
export function mountains(g: Gfx, base: number, top: number, seed: number, opts: { scale?: number; body?: Color; lit?: Color; shade?: Color; snowLine?: number } = {}): void {
  const scale = opts.scale ?? 40;
  const body = opts.body ?? 'deepBlue';
  const lit = opts.lit ?? 'white';
  const shade = opts.shade ?? 'ice';
  const hAt = (x: number) => base - (base - top) * ridge(x, seed, scale, 0.6);
  for (let x = 0; x < g.w; x++) {
    const h = Math.round(hAt(x));
    const slope = hAt(x + 1) - hAt(x - 1);
    g.rect(x, h, 1, base - h + 1, body);
    const snow = Math.round((base - h) * (opts.snowLine ?? 0.45));
    // facing the light (left) when the ground rises to the right
    g.rect(x, h, 1, snow, slope < 0 ? lit : shade);
    if (slope < -1.2) g.rect(x, h + snow, 1, Math.round(snow * 0.3), mix(lit, body, 8));
  }
}

/** Open sea from `y` down: a flat colour with swell lines and glints that drift with time. */
export function sea(g: Gfx, y: number, opts: { base?: Color; line?: Color; glint?: Color; y1?: number; calm?: boolean } = {}): void {
  const base = opts.base ?? 'deepBlue';
  const y1 = opts.y1 ?? g.h;
  g.rect(0, y, g.w, y1 - y, base);
  const t = g.t;
  let k = 0;
  for (let j = y + 2; j < y1; j += 2 + Math.floor((j - y) / 8)) {
    const depth = (j - y) / Math.max(1, y1 - y);
    const len = 2 + Math.floor(depth * 9);
    const gap = 9 + Math.floor(depth * 18);
    const drift = Math.floor(t * (3 + depth * 5)) % gap;
    for (let i = ((k * 7) % gap) - gap + drift; i < g.w; i += gap) {
      g.rect(i, j, len, 1, opts.line ?? 'black');
      if (!opts.calm && hash(i * 13 + k) > 0.6) g.rect(i + len, j - 1, Math.max(1, len - 2), 1, opts.glint ?? 'ice');
    }
    k++;
  }
}

/** A path of sunlight or moonlight on water: broken dashes that shimmer. */
export function glitter(g: Gfx, cx: number, y0: number, y1: number, w: number, c: Color = 'amber'): void {
  for (let y = y0; y < y1; y += 2) {
    const spread = w * (0.4 + (0.6 * (y - y0)) / Math.max(1, y1 - y0));
    for (let n = 0; n < 4; n++) {
      const h = hash(y * 31 + n * 7 + Math.floor(g.t * 4));
      if (h > 0.55) continue;
      const x = cx + (hash(y * 17 + n) - 0.5) * spread * 2;
      g.rect(x, y, 2 + Math.floor(h * 6), 1, h < 0.2 ? 'white' : c);
    }
  }
}

/** A flat ice floe seen from low down: white top, ice face, dark water line. */
export function floe(g: Gfx, x: number, y: number, w: number, h = 3, top: Color = 'white'): void {
  g.poly(
    [
      [x + 2, y],
      [x + w - 3, y],
      [x + w, y + h],
      [x, y + h],
    ],
    'ice',
  );
  g.rect(x + 2, y, w - 5, 1, top);
  g.rect(x + 1, y + 1, Math.max(1, w * 0.6), 1, top);
  g.rect(x + 1, y + h, w - 1, 1, 'black');
}

/**
 * A big angular ice slab (an iceberg or a pressure ridge): the outline `pts` filled in shaded ice, and the part left
 * of `split` lit white, so the light comes from the left. A dark line where it meets the ground or water.
 */
export function berg(g: Gfx, pts: Pt[], split: number, shade: Color = 'ice'): void {
  g.poly(pts, shade);
  const bottom = Math.max(...pts.map((p) => p[1]));
  // lit part: clip the outline to x <= split by scanning
  const lit: Pt[] = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    if (a[0] <= split) lit.push(a);
    if ((a[0] <= split) !== (b[0] <= split)) lit.push([split, a[1] + ((split - a[0]) / (b[0] - a[0])) * (b[1] - a[1])]);
  }
  if (lit.length >= 3) g.poly(lit, 'white');
  // a crack or two in the shaded face
  const top = Math.min(...pts.map((p) => p[1]));
  for (let k = 1; k <= 2; k++) {
    const x = split + k * 5;
    if (g.get(x, (top + bottom) / 2) === shade) g.line(x, top + (bottom - top) * 0.4 + k * 2, x + 3, bottom - 2, mix(shade, 'deepBlue', 10));
  }
}

/** A mountain: a peak with a snow-lit left face, a shaded right face and dark rock below the snow line. */
export interface Peak {
  x: number;
  h: number;
  w: number;
}
export function peaks(g: Gfx, base: number, list: Peak[], opts: { rock?: Color; lit?: Color; shade?: Color; snow?: number } = {}): void {
  const rock = opts.rock ?? 'deepBlue';
  const lit = opts.lit ?? 'white';
  const shade = opts.shade ?? 'ice';
  for (const p of list) {
    const top: Pt = [p.x, base - p.h];
    const left: Pt = [p.x - p.w / 2, base];
    const right: Pt = [p.x + p.w / 2, base];
    g.poly([top, right, left], rock);
    const sn = opts.snow ?? 0.55;
    const ly: Pt = [p.x - (p.w / 2) * sn, base - p.h * (1 - sn)];
    const ry: Pt = [p.x + (p.w / 2) * sn, base - p.h * (1 - sn)];
    // snow cap with a ragged lower edge
    const cap: Pt[] = [top, ry];
    const steps = 5;
    for (let i = 1; i < steps; i++) {
      const u = i / steps;
      const x = ry[0] + (ly[0] - ry[0]) * u;
      const y = ry[1] + (ly[1] - ry[1]) * u + (i % 2 ? 3 : -2) * (p.h / 30);
      cap.push([x, y]);
    }
    cap.push(ly);
    g.poly(cap, shade);
    // the lit left half of the cap
    const lcap: Pt[] = [top, [p.x + 1, base - p.h * (1 - sn) + 2], ...cap.slice(Math.ceil(steps / 2) + 1)];
    g.poly(lcap, lit);
    // a ridge line down the middle
    g.line(p.x, base - p.h, p.x + 2, base - p.h * (1 - sn) + 2, shade);
  }
}

/**
 * A field of ice floes seen in perspective from `y0` (the horizon) to `y1`: small and close-packed far off, broad
 * near by, black water between them. Each floe has a white top, an ice face and a dark waterline.
 */
export function floeField(g: Gfx, y0: number, y1: number, seed: number, opts: { water?: Color; gaps?: number; skip?: (x: number, y: number) => boolean } = {}): void {
  g.rect(0, y0, g.w, y1 - y0, opts.water ?? 'black');
  let y = y0 + 1;
  let row = 0;
  while (y < y1) {
    const depth = (y - y0) / (y1 - y0);
    const th = 1 + Math.round(depth * 4);
    const fh = 1 + Math.round(depth * depth * 9);
    let x = -Math.floor(hash(seed + row) * 30);
    let n = 0;
    while (x < g.w) {
      const w = Math.round((8 + hash(seed + row * 31 + n) * 30) * (0.4 + depth * 1.6));
      const gap = Math.round((1 + hash(seed + row * 17 + n) * (opts.gaps ?? 4)) * (0.5 + depth * 2));
      const cx = x + w / 2;
      if (!opts.skip?.(cx, y)) {
        const j = Math.round((hash(seed + n * 3 + row) - 0.5) * fh * 0.6);
        const inset = Math.max(1, Math.round(w * 0.12));
        g.poly(
          [
            [x + inset, y + j],
            [x + w - inset, y + j],
            [x + w, y + j + fh],
            [x, y + j + fh],
          ],
          'white',
        );
        g.rect(x + 1, y + j + fh, w - 1, th, 'ice');
        g.rect(x + Math.round(w * 0.55), y + j + fh, Math.round(w * 0.45), th, mix('ice', 'deepBlue', 6));
        g.rect(x, y + j + fh + th, w, 1, 'deepBlue');
      }
      x += w + gap;
      n++;
    }
    y += fh + th + 1 + Math.round(depth * 3);
    row++;
  }
}

/** Rolling snowfield from `y` down, lit from the left, with drift lines in ice. */
export function snowfield(g: Gfx, y: number, seed: number, opts: { shade?: Color; y1?: number } = {}): void {
  const y1 = opts.y1 ?? g.h;
  for (let x = 0; x < g.w; x++) {
    const top = Math.round(y + ridge(x, seed, 70, 0.3) * 4);
    g.rect(x, top, 1, y1 - top, 'white');
  }
  for (let i = 0; i < 26; i++) {
    const dy = y + 4 + Math.floor(hash(seed + i) * (y1 - y - 4));
    const dx = Math.floor(hash(seed + i * 3) * g.w);
    const len = 8 + Math.floor(hash(seed + i * 5) * 26 * ((dy - y) / (y1 - y) + 0.3));
    g.rect(dx, dy, len, 1, opts.shade ?? 'ice');
  }
}

/** Snow falling: small flakes drifting down and sideways. Still when the clock is stopped. */
export function snowfall(g: Gfx, n: number, seed: number, y0 = 0, y1 = g.h, c: Color = 'white'): void {
  for (let i = 0; i < n; i++) {
    const sp = 6 + hash(seed + i) * 10;
    const x = (hash(seed + i * 3) * g.w + g.t * 4 + Math.sin(g.t + i) * 2) % g.w;
    const y = y0 + ((hash(seed + i * 7) * (y1 - y0) + g.t * sp) % (y1 - y0));
    g.px(x, y, c);
    if (hash(seed + i * 11) > 0.8) g.px(x + 1, y, c);
  }
}

/** Smoke or steam rising from (x, y): dithered puffs that drift up and right. */
export function smoke(g: Gfx, x: number, y: number, n = 6, c: Color = 'white', bg: Color = 'deepBlue'): void {
  for (let i = 0; i < n; i++) {
    const phase = (g.t * 0.5 + i / n) % 1;
    const yy = y - phase * n * 5;
    const xx = x + phase * n * 3 + Math.sin(g.t + i) * 1.5;
    const r = 1 + phase * 3;
    g.ellipse(xx, yy, r + 1, r, mix(bg, c, Math.round(12 - phase * 9)));
  }
}

// ---------------------------------------------------------------- the ship

export interface ShipOpts {
  scale?: number;
  /** 'full' sail set, 'reefed' (topsails only), 'bare' poles. */
  sails?: 'full' | 'reefed' | 'bare';
  /** Facing left. */
  flip?: boolean;
  /** Degrees of heel (positive leans the masts toward the bow); used for the crushed ship. */
  tilt?: number;
  hull?: Color;
  stripe?: Color;
  /** Lantern lights on deck and in the stern windows. */
  lamps?: boolean;
  /** Rigging colour (dark on a light sky, light on a dark one). */
  rig?: Color;
}

/** The expedition's barque, side on: bowsprit, three masts, square sails lit from the left. */
export function ship(g: Gfx, x: number, water: number, o: ShipOpts = {}): void {
  const s = o.scale ?? 1;
  const f = o.flip ? -1 : 1;
  const tilt = ((o.tilt ?? 0) * Math.PI) / 180;
  const P = (px: number, py: number): Pt => {
    const rx = px * Math.cos(tilt) - py * Math.sin(tilt);
    const ry = px * Math.sin(tilt) + py * Math.cos(tilt);
    return [x + rx * s * f, water + ry * s];
  };
  const hull = o.hull ?? 'black';
  const rig = o.rig ?? 'black';
  const sails = o.sails ?? 'full';
  const masts: [number, number][] = [
    [18, 46],
    [0, 52],
    [-18, 40],
  ];
  // stays and shrouds first, so sails cover them
  const top = (mx: number, h: number) => P(mx, -11 - h);
  const ln = (a: Pt, b: Pt, c: Ink) => g.line(a[0], a[1], b[0], b[1], c);
  ln(top(18, 46), P(48, -18), rig);
  ln(top(0, 52), top(18, 46), rig);
  ln(top(-18, 40), top(0, 52), rig);
  ln(top(-18, 40), P(-34, -12), rig);
  for (const [mx, h] of masts) {
    ln(top(mx, h * 0.6), P(mx - 7, -11), rig);
    ln(top(mx, h * 0.6), P(mx + 7, -11), rig);
  }
  // bowsprit and jib
  ln(P(32, -13), P(50, -19), hull);
  ln(P(32, -12), P(50, -18), hull);
  if (sails !== 'bare') {
    g.poly([top(18, 44), P(46, -18), P(30, -15)], 'white');
    g.poly([top(18, 38), P(36, -15), P(24, -14)], 'ice');
  }
  // masts and yards and sails
  for (const [mx, h] of masts) {
    ln(P(mx, -11), top(mx, h), hull);
    if (s >= 1.3) ln(P(mx + 1, -11), top(mx + 1, h - 2), hull);
    const yards: [number, number, number][] = [
      [h * 0.3, 13, 10],
      [h * 0.58, 11, 9],
      [h * 0.82, 8, 6],
    ];
    yards.forEach(([yh, half, sh], k) => {
      const set = sails === 'full' || (sails === 'reefed' && k === 1);
      const ya = top(mx, yh - h);
      void ya;
      const y0 = -11 - yh;
      if (set) {
        const belly = 1.5;
        g.poly([P(mx - half, y0), P(mx + half, y0), P(mx + half + belly, y0 + sh), P(mx - half + belly, y0 + sh)], 'white');
        // shade on the leeward side, and a line of reef points
        g.poly([P(mx + half * 0.35, y0 + 1), P(mx + half, y0 + 1), P(mx + half + belly, y0 + sh), P(mx + half * 0.45, y0 + sh)], 'ice');
        ln(P(mx - half + 1, y0 + Math.round(sh / 2)), P(mx + half, y0 + Math.round(sh / 2)), 'ice');
      }
      ln(P(mx - half - 1, y0), P(mx + half + 1, y0), hull);
    });
  }
  if (sails === 'full') {
    // spanker on the mizzen
    g.poly([P(-19, -14), P(-19, -38), P(-36, -30), P(-36, -14)], 'white');
    g.poly([P(-30, -16), P(-30, -33), P(-36, -30), P(-36, -16)], 'ice');
    ln(P(-19, -38), P(-38, -30), hull);
  }
  // hull: black with a coloured wale, a lit rail and stern windows
  g.poly([P(-36, -13), P(-31, -11), P(28, -11), P(35, -15), P(32, -6), P(26, 1), P(-28, 1), P(-34, -6)], hull);
  g.poly([P(-33, -9), P(30, -9), P(30, -7), P(-32, -7)], o.stripe ?? 'amber');
  ln(P(-35, -13), P(-31, -12), 'white');
  ln(P(-31, -12), P(28, -12), mix(hull, 'white', 8));
  ln(P(28, -12), P(34, -15), 'white');
  // deckhouse
  g.poly([P(-8, -14), P(6, -14), P(6, -11), P(-8, -11)], 'white');
  g.poly([P(-6, -16), P(-1, -16), P(-1, -14), P(-6, -14)], hull);
  if (o.lamps) {
    const lamp = P(-30, -10);
    g.px(lamp[0], lamp[1], 'amber');
    const lamp2 = P(-25, -10);
    g.px(lamp2[0], lamp2[1], 'amber');
    const mast = top(18, 30);
    g.px(mast[0], mast[1], g.t === 0 || Math.sin(g.t * 9) > -0.6 ? 'amber' : 'orange');
  }
  // the house flag at the main truck, streaming aft
  const ft = top(0, 52);
  const fw = Math.max(3, Math.round(6 * s));
  for (let i = 0; i < fw; i++) {
    const dy = Math.round(Math.sin(g.t * 6 - i * 0.9) * (g.t ? 1 : 0));
    g.rect(ft[0] - (i + 1) * f, ft[1] + dy, 1, Math.max(2, Math.round(3 * s)), i % 3 === 2 ? 'white' : 'orange');
  }
}

/** The ship as a small pixel sprite for the travel strips (two bob frames). */
export const SHIP_SMALL = [
  '..........k.........',
  '.........wwk........',
  '....k...wwwwk..k....',
  '...wwk..wwwwk.wwk...',
  '..wwwwk.wwwwkwwwwk..',
  '..wwwwk.wwwwkwwwwk.k',
  '..wwwwk.wwwwkwwwwkk.',
  '...wwk..wwwwk.wwkk..',
  '....k.....k....k.k..',
  'kkkkkkkkkkkkkkkkkkk.',
  '.kaaaaaaaaaaaaaaakk.',
  '..kkkkkkkkkkkkkkkk..',
];

// ---------------------------------------------------------------- boats, huts, tents

/** A whaleboat or the small open boat: pointed at both ends. */
export function boat(g: Gfx, x: number, water: number, len = 26, opts: { sail?: boolean; hull?: Color; crew?: number; flip?: boolean } = {}): void {
  const half = len / 2;
  if (opts.sail) {
    const mx = x + (opts.flip ? 3 : -3);
    g.line(mx, water - 3, mx, water - 22, 'black');
    g.poly(
      [
        [mx, water - 21],
        [mx + (opts.flip ? -12 : 12), water - 5],
        [mx, water - 5],
      ],
      'white',
    );
    g.poly(
      [
        [mx + (opts.flip ? -5 : 5), water - 14],
        [mx + (opts.flip ? -12 : 12), water - 5],
        [mx + (opts.flip ? -5 : 5), water - 5],
      ],
      'ice',
    );
  }
  for (let i = 0; i < (opts.crew ?? 0); i++) {
    const cx = x - half + 6 + i * ((len - 12) / Math.max(1, (opts.crew ?? 1) - 1));
    g.rect(cx - 1, water - 6, 3, 3, i % 2 ? 'deepBlue' : 'black');
    g.rect(cx - 1, water - 8, 3, 2, 'white');
    g.px(cx, water - 9, 'black');
  }
  g.poly(
    [
      [x - half - 3, water - 5],
      [x + half + 3, water - 5],
      [x + half - 2, water],
      [x - half + 2, water],
    ],
    opts.hull ?? 'black',
  );
  g.rect(x - half - 2, water - 5, len + 4, 1, 'white');
  g.rect(x - half + 1, water - 3, len - 2, 1, 'amber');
}

/** A timber hut half buried in snow, lit window, smoking chimney. */
export function hut(g: Gfx, x: number, ground: number, w = 40, opts: { smoke?: boolean; bg?: Color } = {}): void {
  const h = Math.round(w * 0.36);
  const roof = Math.round(w * 0.32);
  // walls: warm timber with dark plank lines, the end wall in shade
  g.rect(x, ground - h, w, h, 'orange');
  for (let j = ground - h + 2; j < ground; j += 3) g.rect(x, j, w, 1, 'black');
  g.rect(x, ground - h, 2, h, 'amber');
  g.rect(x + w - 2, ground - h, 2, h, 'black');
  // roof: snow-covered, lit side and eave shadow
  g.poly(
    [
      [x - 4, ground - h],
      [x + w / 2, ground - h - roof],
      [x + w + 4, ground - h],
    ],
    'white',
  );
  g.poly(
    [
      [x + w / 2, ground - h - roof],
      [x + w + 4, ground - h],
      [x + w / 2 + 4, ground - h],
    ],
    'ice',
  );
  g.rect(x - 4, ground - h, w + 8, 1, 'black');
  // the roof's ridge lines, so the snow on it stands off the snow behind
  g.line(x - 4, ground - h - 1, x + w / 2, ground - h - roof - 1, 'deepBlue');
  g.line(x + w / 2, ground - h - roof - 1, x + w + 4, ground - h - 1, 'deepBlue');
  // window with warm light, flickering
  const lit = g.t === 0 || Math.sin(g.t * 7) + Math.sin(g.t * 11.3) > -1.4;
  g.rect(x + w * 0.62, ground - h + 3, 7, 5, lit ? 'amber' : 'orange');
  g.rect(x + w * 0.62 + 3, ground - h + 3, 1, 5, 'black');
  g.rect(x + w * 0.62, ground - h + 5, 7, 1, 'black');
  // door
  g.rect(x + w * 0.2, ground - h + 4, 6, h - 4, 'deepBlue');
  g.rect(x + w * 0.2 + 4, ground - h + 9, 1, 1, 'amber');
  // chimney
  const cx = x + w * 0.72;
  g.rect(cx, ground - h - roof + 2, 4, roof - 1, 'black');
  if (opts.smoke) smoke(g, cx + 2, ground - h - roof, 7, 'white', opts.bg ?? 'deepBlue');
  // drift against the walls
  g.poly(
    [
      [x - 8, ground],
      [x + 3, ground - 5],
      [x + w * 0.45, ground - 2],
      [x + w - 2, ground - 6],
      [x + w + 9, ground],
    ],
    'white',
  );
}

/** A canvas tent, lit from the left. */
export function tent(g: Gfx, x: number, ground: number, w = 16, c: Color = 'white', shade: Color = 'ice'): void {
  const h = Math.round(w * 0.7);
  g.poly(
    [
      [x, ground],
      [x + w / 2, ground - h],
      [x + w, ground],
    ],
    c,
  );
  g.poly(
    [
      [x + w / 2, ground - h],
      [x + w, ground],
      [x + w / 2 + 1, ground],
    ],
    shade,
  );
  g.poly(
    [
      [x + w / 2 - 2, ground],
      [x + w / 2, ground - 5],
      [x + w / 2 + 2, ground],
    ],
    'black',
  );
  g.line(x + w / 2, ground - h - 2, x + w / 2, ground - h, 'black');
}

/** Stacked crates and barrels. */
export function crates(g: Gfx, x: number, ground: number, n = 3): void {
  for (let i = 0; i < n; i++) {
    const cx = x + i * 9 - (i > 2 ? 22 : 0);
    const cy = ground - 8 - (i > 2 ? 8 : 0);
    g.rect(cx, cy, 8, 8, 'orange');
    g.rect(cx, cy, 8, 1, 'amber');
    g.rect(cx, cy, 1, 8, 'amber');
    g.line(cx, cy, cx + 7, cy + 7, 'black');
    g.rect(cx + 7, cy, 1, 8, 'black');
    g.rect(cx, cy + 7, 8, 1, 'black');
  }
}

// ---------------------------------------------------------------- people and animals

/** People, 5 x 9: c coat, h hat, f face. */
const PERSON: Record<string, string[]> = {
  stand: ['.hhh.', '.hhh.', '.fff.', 'ccccc', 'ccccc', 'ccccc', '.ccc.', '.k.k.', '.k.k.'],
  walk: ['.hhh.', '.hhh.', '.fff.', 'ccccc', 'ccccc', 'ccccc', '.ccc.', 'k...k', 'k...k'],
  wave: ['f.hhh', '.chhh', '.cfff', '.cccc', '.cccc', '.cccc', '.ccc.', '.k.k.', '.k.k.'],
  arms: ['f.h.f', 'c.h.c', '.cfc.', '.ccc.', '.ccc.', '.ccc.', '.ccc.', '.k.k.', 'k...k'],
  sit: ['.....', '.....', '.hhh.', '.hhh.', '.fff.', 'ccccc', 'ccccc', 'cccc.', 'kk.kk'],
  leap: ['..hhh', '..fff', '.cccc', 'cccc.', '.ccc.', 'cccc.', 'k..kk', 'k....', '.....'],
};

/** Bigger people for the foreground, 9 x 16: c coat, d coat shade, h hat or hood, f face, s scarf, m mittens, k boots. */
const FIGURE: Record<string, string[]> = {
  stand: ['..hhhh...', '.hhhhhh..', '.hffffh..', '.hfkfkh..', '..ffff...', '.sssssd..', 'cccccddd.', 'cccccddd.', 'cccccddd.', 'mcccccddm', '.ccccddd.', '.ccccddd.', '.ccc.ddd.', '.ccc.ddd.', '.kkk.kkk.', 'kkkk.kkkk'],
  walk: ['...hhhh..', '..hhhhhh.', '..hffffh.', '..hfkfkh.', '...ffff..', '..sssssd.', '.cccccddd', '.cccccddd', '.cccccddd', '.mcccccdm', '..cccddd.', '.ccc..ddd', '.ccc..ddd', 'ccc....dd', 'kkk...kkk', 'kk.....kk'],
  wave: ['m.hhhh...', 'chhhhhh..', 'chffffh..', 'chfkfkh..', 'c.ffff...', 'csssssd..', 'cccccddd.', '.ccccddd.', '.ccccddd.', '.ccccdddm', '.ccccddd.', '.ccccddd.', '.ccc.ddd.', '.ccc.ddd.', '.kkk.kkk.', 'kkkk.kkkk'],
  pull: ['.........', '...hhhh..', '..hhhhhh.', '..hffffh.', '..hfkfkh.', '...ffffm.', '..sssssdc', '.ccccccdc', 'cccccccdd', 'ccccccddd', '.cccccddd', '..ccc.ddd', '.ccc...dd', '.cc....dd', 'kkk...kkk', 'kk....kk.'],
};

export function person(g: Gfx, x: number, foot: number, opts: { pose?: keyof typeof PERSON; coat?: Color; hat?: Color; face?: Color; flip?: boolean; scale?: number } = {}): void {
  const map = PERSON[opts.pose ?? 'stand'];
  const s = opts.scale ?? 1;
  g.sprite(map, Math.round(x - 2 * s), Math.round(foot - map.length * s), {
    scale: s,
    flip: opts.flip,
    pal: { c: opts.coat ?? 'black', h: opts.hat ?? 'black', f: opts.face ?? 'white' },
  });
}

/** A foreground figure in a hood and scarf, lit from the left (the right side of the coat is in shade). */
export function figure(g: Gfx, x: number, foot: number, opts: { pose?: keyof typeof FIGURE; coat?: Color; shade?: Color; hood?: Color; scarf?: Color; flip?: boolean } = {}): void {
  const map = FIGURE[opts.pose ?? 'stand'];
  g.sprite(map, Math.round(x - 4), Math.round(foot - map.length), {
    flip: opts.flip,
    pal: { c: opts.coat ?? 'deepBlue', d: opts.shade ?? 'black', h: opts.hood ?? 'black', f: 'white', s: opts.scarf ?? 'orange', m: 'black' },
  });
}

/** A row of people (a crowd on a quay), coats in turn. */
export function crowd(g: Gfx, x: number, foot: number, n: number, gap = 7, coats: Color[] = ['black', 'deepBlue', 'violet', 'black', 'orange']): void {
  for (let i = 0; i < n; i++) {
    const bob = g.t ? Math.round(Math.max(0, Math.sin(g.t * 3 + i * 1.3)) * 1) : 0;
    const pose = i % 4 === 1 ? 'wave' : i % 6 === 3 ? 'arms' : 'stand';
    person(g, x + i * gap + (hash(i * 9) > 0.5 ? 1 : 0), foot - bob, { pose, coat: coats[i % coats.length], hat: i % 3 ? 'black' : 'deepBlue', flip: hash(i) > 0.5 });
  }
}

const DOG = [
  ['.........kk', 'k.....kkkko', '.kkkkkkkkk.', '.kkwkkkkk..', '.k.k..k.k..'],
  ['.........kk', 'k.....kkkko', '.kkkkkkkkk.', '.kkwkkkkk..', 'k...kk...k.'],
];
/** A sledge dog, trotting (two frames). */
export function dog(g: Gfx, x: number, foot: number, phase = 0, flip = false): void {
  const frame = g.t > 0 ? Math.floor(g.t * 8 + phase) % 2 : 0;
  g.sprite(DOG[frame], x, foot - 5, { flip });
}

/** A loaded sledge with a team of dogs and a man walking beside it, heading right. */
export function sledgeTeam(g: Gfx, x: number, foot: number, dogs = 4): void {
  // traces
  g.line(x + 22, foot - 3, x + 24 + dogs * 12, foot - 3, 'black');
  for (let i = 0; i < dogs; i++) dog(g, x + 24 + i * 12, foot, i);
  // sledge: runners, load under an orange tarp lashed down
  g.rect(x, foot - 1, 24, 1, 'black');
  g.rect(x + 22, foot - 3, 3, 1, 'black');
  g.rect(x + 2, foot - 3, 1, 2, 'black');
  g.rect(x + 18, foot - 3, 1, 2, 'black');
  g.poly(
    [
      [x + 1, foot - 3],
      [x + 3, foot - 10],
      [x + 19, foot - 10],
      [x + 22, foot - 3],
    ],
    'orange',
  );
  g.rect(x + 4, foot - 10, 14, 1, 'amber');
  g.line(x + 6, foot - 10, x + 6, foot - 3, 'black');
  g.line(x + 14, foot - 10, x + 14, foot - 3, 'black');
  // the driver behind, breath in the cold air
  const step = g.t > 0 ? Math.floor(g.t * 4) % 2 : 0;
  person(g, x - 5, foot, { pose: step ? 'walk' : 'stand', coat: 'deepBlue', hat: 'black' });
  if (g.t && Math.sin(g.t * 2) > 0.3) g.px(x - 1, foot - 8, 'white');
}

const PENGUIN = ['.kk.', 'kkwk', 'kkwo', 'kww.', 'kwwk', 'kwwk', 'kwwk', '.oo.'];
const PENGUIN_CHICK = ['.ii.', 'iiwi', 'iiii', 'iiii', '.kk.'];
export function penguin(g: Gfx, x: number, foot: number, flip = false, chick = false): void {
  const map = chick ? PENGUIN_CHICK : PENGUIN;
  g.sprite(map, x, foot - map.length, { flip });
}

const BIRD = [
  ['k.....k', '.k...k.', '..kkk..'],
  ['.......', 'kkkkkkk', '...k...'],
];
/** A gull or albatross in flight (flaps with time). */
export function bird(g: Gfx, x: number, y: number, c: Color = 'black', phase = 0, big = false): void {
  const f = g.t > 0 ? Math.floor(g.t * 4 + phase) % 2 : 0;
  g.sprite(BIRD[f], x, y, { pal: { k: c }, scale: big ? 2 : 1 });
}

/** A flag on a pole, rippling. */
export function flag(g: Gfx, x: number, foot: number, h = 24, c: Color = 'orange', c2: Color = 'white'): void {
  g.rect(x, foot - h, 1, h, 'black');
  g.px(x, foot - h - 1, 'amber');
  for (let i = 0; i < 12; i++) {
    const dy = Math.round(Math.sin(g.t * 5 - i * 0.6) * (g.t ? 1.2 : 0) + Math.sin(i * 0.5));
    g.rect(x + 1 + i, foot - h + dy, 1, 7, i < 4 ? c2 : c);
    g.px(x + 1 + i, foot - h + 3 + dy, i < 4 ? c : c2);
  }
}

/** A warm lantern on a post with a flickering glow. */
export function lantern(g: Gfx, x: number, foot: number, h = 14, bg: Color = 'deepBlue'): void {
  g.rect(x, foot - h, 1, h, 'black');
  const on = g.t === 0 || Math.sin(g.t * 8 + x) > -0.8;
  g.disc(x, foot - h - 2, 4, mix(bg, 'amber', on ? 5 : 3));
  g.rect(x - 1, foot - h - 4, 3, 4, on ? 'amber' : 'orange');
  g.px(x, foot - h - 3, 'white');
}

/** A thin dithered mist band. */
export function mist(g: Gfx, y: number, h: number, over: Color, c: Color = 'white', level = 5): void {
  for (let j = 0; j < h; j++) {
    const k = Math.round(level * Math.sin((Math.PI * (j + 0.5)) / h));
    for (let x = 0; x < g.w; x++) if (g.get(x, y + j) === over) g.px(x, y + j, mix(over, c, k));
  }
}

export type { Ink };
export { wave };
