/** Pictures of the voyage itself: the title, the ship at sea, in the pack, beset, crushed, the camp and the boats. 280 x 120. */
import { mix } from './gfx';
import type { Gfx } from './gfx';
import type { Scene } from './scenes';
import { aurora, berg, bird, boat, crates, figure, flag, floeField, glitter, lantern, peaks, person, ridge, sea, ship, sky, smoke, snowfall, stars, sun, tent } from './kit';

export const bob = (g: Gfx, speed = 1.6, amp = 1): number => (g.t ? Math.round(Math.sin(g.t * speed) * amp) : 0);

/** Big display lettering with a stepped shadow and a white highlight along the top of each stroke. */
export function bigTitle(g: Gfx, text: string, cx: number, y: number, scale: number, face: 'amber' | 'white' = 'amber'): void {
  const w = text.length * 7 * scale - scale;
  const x = Math.round(cx - w / 2);
  for (let d = 3; d >= 1; d--) g.text(x + d, y + d, text, d === 3 ? 'black' : 'deepBlue', scale);
  g.text(x, y, text, face, scale);
  const lit: [number, number][] = [];
  for (let i = 0; i < w; i++) {
    for (let j = 0; j < 8 * scale; j++) if (g.get(x + i, y + j) === face && g.get(x + i, y + j - 1) !== face) lit.push([x + i, y + j]);
  }
  for (const [px, py] of lit) g.px(px, py, 'white');
}

export const titleArt: Scene = (g) => {
  sky(g, 0, [
    ['black', 26],
    ['deepBlue', 36],
    ['violet', 10],
    ['orange', 8],
    ['amber', 40],
  ]);
  stars(g, 60, 3, 40);
  aurora(g, 0, 280, 44, 30, 2);
  // the jagged ice horizon, black against the afterglow, with a lit rim
  const H = 76;
  for (let x = 0; x < g.w; x++) {
    const r = ridge(x, 11, 22, 0.9);
    const h = Math.round(Math.max(0, r - 0.2) * 20);
    g.rect(x, H - h, 1, h + 1, 'black');
    if (h > 0 && ridge(x - 1, 11, 22, 0.9) < r) g.px(x, H - h, 'amber');
  }
  sea(g, H, { base: 'deepBlue', line: 'black', glint: 'violet', calm: true });
  glitter(g, 214, H + 1, 120, 30, 'orange');
  ship(g, 78, 94 + bob(g), { scale: 0.9, sails: 'full', lamps: true, rig: 'black' });
  if (g.t) for (let i = 0; i < 5; i++) g.px(78 + 31 + ((g.t * 9 + i * 3) % 9), 91 - ((i * 5 + Math.floor(g.t * 6)) % 4), 'white');
  bird(g, 200, 58, 'black', 0);
  bird(g, 214, 64, 'black', 1);
  bigTitle(g, 'FARTHEST', 140, 5, 3);
  bigTitle(g, 'ROUND', 186, 32, 3);
};

export const shipSail: Scene = (g) => {
  sky(g, 0, [
    ['deepBlue', 20],
    ['ice', 44],
  ]);
  // clouds lit from the right (the sun is low on the right)
  for (const [cx, cy, w] of [
    [50, 16, 46],
    [150, 10, 30],
    [228, 24, 40],
  ]) {
    g.ellipse(cx, cy, w / 2, 4, 'white');
    g.ellipse(cx - w / 5, cy - 3, w / 4, 4, 'white');
    g.rect(cx - w / 2, cy + 3, w, 2, 'ice');
  }
  sun(g, 238, 48, 6, 'ice', 'amber', 'white');
  const H = 60;
  berg(g, [
    [16, H],
    [26, H - 9],
    [44, H - 11],
    [60, H],
  ], 34);
  sea(g, H, {});
  glitter(g, 238, H + 1, 100, 22, 'white');
  const y = 90 + bob(g);
  ship(g, 140, y, { scale: 1.15, sails: 'full', rig: 'black' });
  // bow wave and wake
  g.poly([[174, y - 2], [186, y + 1], [172, y + 2]], 'white');
  for (let i = 0; i < 6; i++) g.rect(100 - i * 9, y + 1 + (i % 2), 6 - (i >> 1), 1, 'white');
  bird(g, 60, 40, 'black', 0);
  bird(g, 74, 34, 'black', 1);
  bird(g, 210, 70, 'white', 2);
  // a big swell in the foreground
  for (let x = 0; x < g.w; x++) {
    const top = Math.round(106 + Math.sin(x / 17 + g.t * 0.8) * 3);
    g.rect(x, top, 1, 120 - top, 'black');
    g.px(x, top, 'ice');
  }
};

export const packIce: Scene = (g) => {
  // a low grey overcast: dithered ice and white under a dark top
  g.vgrad(0, 0, 280, 26, 'deepBlue', 'ice');
  g.rect(0, 26, 280, 30, 'ice');
  g.dither(0, 38, 280, 18, 'ice', 'white', 5);
  for (let i = 0; i < 4; i++) g.rect(20 + i * 70, 12 + (i % 2) * 6, 50, 1, mix('ice', 'white', 8));
  const H = 50;
  g.rect(0, H - 1, 280, 1, 'white'); // the ice blink on the horizon
  // the lead the ship is pushing through, kept clear of floes
  const inLead = (x: number, y: number) => Math.abs(x - (142 + (y - 70) * 0.35)) < 10 + (y - H) * 0.55;
  floeField(g, H, 120, 3, { skip: inLead });
  for (let i = 0; i < 14; i++) g.rect(130 + ((i * 13) % 40) + i * 2, 80 + i * 3, 5, 1, 'deepBlue');
  ship(g, 142, 78 + bob(g, 1, 0.6), { scale: 0.95, sails: 'reefed', rig: 'black' });
  // a lookout at the foremast head
  person(g, 142 + 18, 78 - 11 - 41, { coat: 'orange' });
  // pressure ridges in the foreground, lit from the left
  berg(g, [[0, 120], [0, 94], [12, 86], [26, 92], [40, 84], [62, 120]], 26);
  berg(g, [[204, 120], [216, 96], [236, 90], [250, 98], [266, 88], [280, 92], [280, 120]], 236);
  snowfall(g, 30, 4, 0, 120, 'white');
};

export const besetNight: Scene = (g) => {
  g.vgrad(0, 0, 280, 72, 'black', 'deepBlue');
  stars(g, 90, 7, 70);
  aurora(g, 10, 270, 46, 34, 5);
  const H = 72;
  g.rect(0, H, 280, 48, 'ice');
  g.dither(0, H, 280, 6, 'deepBlue', 'ice', 10);
  for (let i = 0; i < 18; i++) g.rect((i * 53) % 280, H + 6 + ((i * 7) % 40), 14 + (i % 4) * 8, 1, 'white');
  // the lamplight from the ship pooling on the ice
  g.ellipse(150, 100, 64, 9, mix('ice', 'amber', 3));
  g.ellipse(150, 100, 36, 5, mix('ice', 'amber', 7));
  berg(g, [[0, 104], [12, 86], [30, 82], [44, 92], [60, 104]], 26, 'deepBlue');
  berg(g, [[222, 98], [236, 84], [256, 80], [280, 88], [280, 104]], 250, 'deepBlue');
  ship(g, 150, 98, { scale: 1.05, sails: 'bare', lamps: true, rig: 'deepBlue' });
  // ice heaped against the hull
  berg(g, [[108, 100], [118, 92], [128, 99], [176, 99], [186, 93], [196, 100]], 120);
  person(g, 84, 108, { coat: 'black' });
  person(g, 92, 108, { coat: 'deepBlue', pose: 'arms' });
  lantern(g, 98, 108, 8, 'ice');
  g.rect(0, 108, 280, 12, 'white');
  g.dither(0, 108, 280, 3, 'ice', 'white', 8);
};

export const floes: Scene = (g) => {
  // the ice crossing: one of the crew leaps a gap of black water between floes on a plank
  sky(g, 0, [
    ['deepBlue', 20],
    ['ice', 40],
  ]);
  peaks(g, 54, [
    { x: 30, h: 22, w: 60 },
    { x: 80, h: 30, w: 70 },
    { x: 132, h: 18, w: 50 },
    { x: 200, h: 34, w: 80 },
    { x: 256, h: 22, w: 60 },
  ]);
  floeField(g, 54, 78, 9, { water: 'black', gaps: 6 });
  g.rect(0, 78, 280, 42, 'black');
  for (let i = 0; i < 14; i++) g.rect(((i * 37 + Math.floor(g.t * 4)) % 300) - 10, 82 + ((i * 7) % 34), 6 + (i % 3) * 3, 1, 'deepBlue');
  // the near floes: ours on the left, the far side on the right
  berg(g, [[0, 120], [0, 84], [60, 80], [92, 84], [104, 100], [96, 120]], 70);
  berg(g, [[168, 120], [160, 98], [170, 84], [206, 80], [280, 82], [280, 120]], 236);
  g.line(98, 88, 166, 88, 'orange');
  g.line(98, 89, 166, 89, 'amber');
  g.line(98, 90, 166, 90, 'black');
  figure(g, 26, 86, { coat: 'deepBlue', pose: 'wave' });
  figure(g, 44, 86, { coat: 'violet', scarf: 'amber' });
  crates(g, 58, 86, 2);
  const leap = g.t ? Math.abs(Math.sin(g.t * 1.4)) * 8 : 6;
  figure(g, 132, 86 - leap, { coat: 'orange', shade: 'deepBlue', scarf: 'white', pose: 'walk' });
  figure(g, 220, 84, { coat: 'black', shade: 'deepBlue', pose: 'wave', flip: true });
  for (let i = 0; i < 5; i++) g.rect(112 + i * 9, 94 + (i % 2) * 2, 4, 1, 'ice');
};

export const lifeboat: Scene = (g) => {
  // the small boat hauled up on a shingle beach under a dark cliff, turned over as a shelter
  sky(g, 0, [
    ['deepBlue', 24],
    ['ice', 50],
  ]);
  peaks(g, 70, [
    { x: 40, h: 50, w: 100 },
    { x: 110, h: 36, w: 80 },
    { x: 190, h: 58, w: 110 },
    { x: 262, h: 40, w: 80 },
  ], { rock: 'black', shade: 'deepBlue', snow: 0.5 });
  sea(g, 70, { y1: 90 });
  for (let x = 0; x < 280; x++) if (Math.sin(x / 7 + g.t * 2) > 0.2) g.px(x, 89, 'white');
  g.rect(0, 90, 280, 30, 'black');
  for (let i = 0; i < 70; i++) g.rect((i * 47) % 280, 92 + ((i * 13) % 26), 2, 1, i % 3 ? 'deepBlue' : 'ice');
  // the beach in front is lighter shingle, so the boat stands out against it
  g.rect(0, 98, 280, 22, 'deepBlue');
  for (let i = 0; i < 60; i++) g.rect((i * 53) % 280, 100 + ((i * 7) % 20), 3, 1, i % 4 ? 'ice' : 'white');
  // the upturned boat: keel up, a lit flank, a glow from the stove beneath it
  g.poly([[74, 102], [84, 82], [180, 79], [194, 102]], 'black');
  g.poly([[84, 82], [180, 79], [184, 88], [86, 91]], 'orange');
  g.poly([[84, 82], [180, 79], [181, 82], [84, 85]], 'amber');
  g.rect(84, 82, 96, 1, 'white');
  g.rect(108, 96, 18, 6, 'amber');
  g.rect(112, 97, 10, 5, 'white');
  figure(g, 204, 104, { coat: 'deepBlue' });
  figure(g, 218, 104, { coat: 'violet', scarf: 'amber', flip: true });
  figure(g, 60, 104, { coat: 'orange', shade: 'deepBlue', scarf: 'white', pose: 'wave' });
  bird(g, 150, 34, 'black', 0, true);
};

export const boatJourney: Scene = (g) => {
  // a small open boat on a huge grey swell, one at the tiller, an albatross alongside
  g.rect(0, 0, 280, 120, 'deepBlue');
  g.vgrad(0, 0, 280, 50, 'black', 'deepBlue');
  g.dither(0, 30, 280, 30, 'deepBlue', 'ice', 4);
  for (let i = 0; i < 7; i++) g.rect((i * 53) % 260, 8 + i * 5, 60 + (i % 3) * 30, 2, mix('deepBlue', 'ice', 5));
  const t = g.t;
  const swell = (x: number) => 72 + Math.sin(x / 34 + t * 0.7) * 12 + Math.sin(x / 13 - t) * 2;
  for (let x = 0; x < 280; x++) {
    const top = Math.round(swell(x));
    g.rect(x, top, 1, 120 - top, 'deepBlue');
    g.dither(x, top + 10, 1, 120 - top, 'deepBlue', 'black', 8);
    g.px(x, top, 'white');
    if (Math.sin(x / 34 + t * 0.7) > 0.8) g.px(x, top + 1, 'white');
  }
  for (let i = 0; i < 30; i++) g.rect((i * 37) % 280, 90 + ((i * 11) % 26), 5, 1, 'ice');
  const bx = 150;
  const by = Math.round(swell(bx)) + 1;
  // the boat, drawn big: a lug sail, the crew low in her, one at the tiller
  boatBig(g, bx, by);
  bird(g, 70 + Math.sin(t * 0.5) * 10, 34, 'white', 0, true);
};

export const shipCrushed: Scene = (g) => {
  // the hull splintering in the ice, masts at an angle, the crew getting the stores onto the floe
  g.vgrad(0, 0, 280, 60, 'deepBlue', 'ice');
  g.rect(0, 52, 280, 6, 'white');
  const H = 58;
  g.rect(0, H, 280, 62, 'ice');
  for (let i = 0; i < 16; i++) g.rect((i * 61) % 280, H + 4 + ((i * 9) % 50), 18 + (i % 3) * 10, 1, 'white');
  ship(g, 150, 92, { scale: 1.1, sails: 'bare', tilt: -14, rig: 'black' });
  // a broken topmast hanging
  g.line(118, 30, 108, 52, 'black');
  g.line(119, 30, 109, 52, 'black');
  // ice slabs thrust up against and over the hull
  berg(g, [[96, 100], [104, 76], [122, 70], [130, 84], [126, 100]], 112);
  berg(g, [[168, 100], [174, 80], [190, 72], [204, 82], [212, 100]], 182);
  g.rect(0, 100, 280, 20, 'white');
  berg(g, [[0, 120], [0, 96], [26, 90], [48, 100], [58, 120]], 24);
  for (let i = 0; i < 8; i++) g.line(140 + i * 4, 84 - (i % 3) * 3, 142 + i * 4, 78 - (i % 2) * 4, 'orange');
  crates(g, 228, 108, 3);
  tent(g, 250, 108, 16);
  figure(g, 72, 110, { coat: 'deepBlue', pose: 'wave' });
  figure(g, 214, 110, { coat: 'orange', shade: 'deepBlue', scarf: 'white', pose: 'pull', flip: true });
  figure(g, 86, 110, { coat: 'black', shade: 'deepBlue', pose: 'walk' });
  flag(g, 264, 94, 16);
};

export const iceCamp: Scene = (g) => {
  // tents and upturned boats on a floe, a cooking fire, the crew huddled round it, a flag
  sky(g, 0, [
    ['black', 10],
    ['deepBlue', 26],
    ['ice', 30],
  ]);
  sun(g, 236, 52, 6, 'ice', 'amber', 'white');
  const H = 58;
  floeField(g, H, 70, 21, { water: 'deepBlue' });
  g.rect(0, 70, 280, 50, 'white');
  for (let i = 0; i < 22; i++) g.rect((i * 43) % 280, 74 + ((i * 7) % 44), 10 + (i % 4) * 8, 1, 'ice');
  g.rect(0, 70, 280, 1, 'ice');
  berg(g, [[0, 80], [10, 64], [30, 68], [46, 80]], 22);
  berg(g, [[226, 82], [244, 66], [262, 70], [280, 64], [280, 82]], 252);
  // tents, each with a long blue shadow away from the low sun
  for (const [x, w] of [
    [54, 28],
    [88, 22],
    [184, 26],
  ]) {
    g.poly([[x, 92], [x - 16, 95], [x + w - 10, 95], [x + w, 92]], 'ice');
    tent(g, x, 92, w);
  }
  boat(g, 150, 88, 40, { hull: 'black' });
  boat(g, 244, 104, 34, { hull: 'deepBlue' });
  // sledge tracks across the floe and the blue shadows of the ridges
  for (let i = 0; i < 20; i++) g.rect(60 + i * 9, 100 + Math.round(Math.sin(i * 0.5) * 2), 5, 1, 'ice');
  g.poly([[0, 80], [46, 80], [70, 84], [0, 84]], 'ice');
  g.poly([[226, 82], [280, 82], [280, 86], [210, 86]], 'ice');
  person(g, 200, 98, { coat: 'deepBlue', pose: 'walk' });
  person(g, 210, 98, { coat: 'black', pose: 'walk' });
  const fx = 126;
  g.rect(fx - 5, 104, 11, 2, 'black');
  const flick = g.t ? Math.round(Math.sin(g.t * 9) * 1) : 0;
  g.poly([[fx - 4, 104], [fx, 94 + flick], [fx + 5, 104]], 'orange');
  g.poly([[fx - 2, 104], [fx, 98 + flick], [fx + 3, 104]], 'amber');
  smoke(g, fx, 92, 6, 'ice', 'white');
  figure(g, fx - 16, 108, { coat: 'deepBlue' });
  figure(g, fx + 16, 108, { coat: 'violet', scarf: 'amber', flip: true });
  person(g, fx - 7, 106, { coat: 'black', pose: 'sit' });
  person(g, fx + 8, 106, { coat: 'orange', pose: 'sit', flip: true });
  flag(g, 34, 100, 28);
  crates(g, 40, 108, 3);
};

export const rescue: Scene = (g) => {
  // a small steamer on the horizon, a flag raised, figures waving on the shore
  sky(g, 0, [
    ['deepBlue', 16],
    ['ice', 30],
    ['white', 20],
  ]);
  sun(g, 60, 52, 7, 'white', 'amber', 'amber');
  const H = 62;
  sea(g, H, { y1: 92 });
  glitter(g, 60, H + 1, 92, 20, 'amber');
  const sx = 186;
  g.poly([[sx - 18, H - 1], [sx + 18, H - 1], [sx + 14, H + 3], [sx - 15, H + 3]], 'black');
  g.rect(sx - 4, H - 6, 8, 5, 'white');
  g.rect(sx - 1, H - 12, 3, 6, 'orange');
  g.rect(sx - 10, H - 14, 1, 13, 'black');
  g.rect(sx + 10, H - 12, 1, 11, 'black');
  smoke(g, sx, H - 13, 7, 'black', 'ice');
  g.poly([[0, 120], [0, 84], [40, 80], [90, 88], [140, 86], [200, 92], [280, 90], [280, 120]], 'black');
  g.poly([[0, 84], [40, 80], [90, 88], [40, 86]], 'deepBlue');
  for (let i = 0; i < 40; i++) g.px((i * 41) % 280, 92 + ((i * 17) % 26), 'deepBlue');
  g.rect(0, 100, 280, 20, 'white');
  g.dither(0, 98, 280, 3, 'black', 'white', 8);
  flag(g, 120, 90, 22, 'orange', 'white');
  for (let i = 0; i < 7; i++) {
    const up = g.t ? Math.round(Math.max(0, Math.sin(g.t * 4 + i)) * 2) : i % 2;
    figure(g, 146 + i * 14, 104 - up, { coat: (['deepBlue', 'violet', 'black', 'orange'] as const)[i % 4], shade: i % 4 === 2 ? 'deepBlue' : 'black', pose: i % 2 ? 'stand' : 'wave', scarf: i % 2 ? 'amber' : 'orange' });
  }
  boat(g, 60, 98, 30, { hull: 'black' });
  bird(g, 100, 30, 'black', 0);
};

/** The open boat at twice the size, for the boat journey. */
function boatBig(g: Gfx, x: number, water: number): void {
  const m = x - 4;
  g.line(m, water - 8, m, water - 44, 'black');
  g.line(m + 1, water - 8, m + 1, water - 44, 'black');
  g.poly([[m + 2, water - 42], [m + 30, water - 12], [m + 2, water - 12]], 'white');
  g.poly([[m + 14, water - 28], [m + 30, water - 12], [m + 14, water - 12]], 'ice');
  g.line(m + 2, water - 42, m + 30, water - 12, 'black');
  for (let i = 0; i < 5; i++) person(g, x - 26 + i * 11, water - 7, { coat: (['black', 'deepBlue', 'violet', 'black', 'orange'] as const)[i], pose: 'sit', flip: i === 4 });
  g.poly([[x - 40, water - 10], [x + 40, water - 10], [x + 32, water + 2], [x - 34, water + 2]], 'black');
  g.rect(x - 39, water - 10, 79, 1, 'white');
  g.rect(x - 36, water - 6, 72, 2, 'amber');
  g.line(x - 40, water - 10, x - 44, water - 14, 'black');
  // spray off the bow
  if (g.t) for (let i = 0; i < 6; i++) g.px(x + 38 + ((g.t * 11 + i * 4) % 10), water - 12 - ((i * 3 + Math.floor(g.t * 7)) % 6), 'white');
}
