/** Pictures of places and moments ashore: ports, huts, outposts, halls, the store, the signpost, endings. 280 x 120. */
import { mix } from './gfx';
import type { Gfx } from './gfx';
import type { Scene } from './scenes';
import { bob } from './scenes-sea';
import { across } from './scenes-travel';
import { SHIP_SMALL, berg, bird, boat, crates, crowd, dog, figure, glitter, hut, lantern, peaks, penguin, person, sea, ship, sky, sledgeTeam, smoke, snowfall, snowfield, stars, sun, tent } from './kit';

/** A row of town buildings in silhouette with lit windows. */
function town(g: Gfx, x0: number, x1: number, ground: number, seed: number, body: 'black' | 'deepBlue' = 'black'): void {
  let x = x0;
  let i = 0;
  while (x < x1) {
    const w = 14 + ((seed + i * 7) % 4) * 5;
    const h = 14 + ((seed + i * 13) % 5) * 6;
    g.rect(x, ground - h, w, h, body);
    // a pitched roof or a flat one with a chimney
    if (i % 2 === 0) g.poly([[x - 1, ground - h], [x + w / 2, ground - h - 7], [x + w + 1, ground - h]], body);
    else g.rect(x + w - 5, ground - h - 5, 3, 5, body);
    for (let wy = ground - h + 4; wy < ground - 4; wy += 6) {
      for (let wx = x + 3; wx < x + w - 3; wx += 5) {
        const lit = (wx * 3 + wy * 5 + seed) % 7 < 3;
        if (lit) g.rect(wx, wy, 2, 3, g.t && (wx + wy) % 11 === 0 && Math.sin(g.t * 3 + wx) > 0.7 ? 'orange' : 'amber');
      }
    }
    x += w + 1;
    i++;
  }
}

/** Bunting: a line of little flags between two points. */
function bunting(g: Gfx, x0: number, y0: number, x1: number, y1: number): void {
  const n = Math.floor(Math.hypot(x1 - x0, y1 - y0) / 5);
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const x = x0 + (x1 - x0) * u;
    const y = y0 + (y1 - y0) * u + Math.sin(u * Math.PI) * 4;
    g.px(x, y, 'black');
    const c = (['orange', 'amber', 'white', 'violet'] as const)[i % 4];
    if (i < n) g.poly([[x, y + 1], [x + 3, y + 1], [x + 1.5, y + 4]], c);
  }
}

export const homePort: Scene = (g) => {
  // dawn over the home port: the ship at the quay, crates, a small crowd, warm windows, gulls
  sky(g, 0, [
    ['deepBlue', 20],
    ['violet', 18],
    ['orange', 12],
    ['amber', 30],
  ]);
  stars(g, 18, 41, 16, false);
  sun(g, 214, 58, 8, 'amber', 'white', 'amber');
  town(g, 0, 120, 62, 3);
  g.rect(120, 52, 160, 10, 'black');
  peaks(g, 62, [{ x: 250, h: 22, w: 70 }], { rock: 'black', lit: 'violet', shade: 'deepBlue', snow: 0.3 });
  sea(g, 62, { line: 'black', glint: 'orange' });
  glitter(g, 214, 63, 96, 24, 'amber');
  ship(g, 176, 88 + bob(g, 1, 0.5), { scale: 0.95, sails: 'bare', lamps: true, rig: 'black' });
  // the quay: stone with a lit edge, bollards, crates, lamps, people
  g.rect(0, 88, 130, 32, 'deepBlue');
  for (let j = 94; j < 120; j += 6) {
    g.rect(0, j, 130, 1, 'black');
    for (let i = (j % 12) * 2; i < 130; i += 24) g.rect(i, j, 1, 6, 'black');
  }
  g.rect(130, 88, 2, 32, 'black');
  g.rect(0, 88, 130, 1, 'amber');
  g.rect(0, 89, 130, 1, 'white');
  for (const bx of [30, 96]) g.rect(bx, 85, 3, 3, 'black');
  g.line(97, 86, 150, 82, 'black');
  crates(g, 8, 88, 3);
  lantern(g, 50, 88, 16, 'orange');
  crowd(g, 58, 88, 6, 8);
  figure(g, 116, 104, { coat: 'black', shade: 'deepBlue', scarf: 'amber', flip: true });
  bird(g, 80, 30, 'white', 0);
  bird(g, 96, 22, 'white', 1);
  bird(g, 140, 36, 'white', 2);
};

export const quay: Scene = (g) => {
  // a bright day at the quay: the ship dressed in flags, stores swung aboard, a crowd seeing her off
  sky(g, 0, [
    ['deepBlue', 18],
    ['ice', 48],
  ]);
  for (const [cx, cy, w] of [
    [40, 14, 40],
    [190, 20, 54],
  ]) {
    g.ellipse(cx, cy, w / 2, 4, 'white');
    g.rect(cx - w / 2, cy + 3, w, 2, 'ice');
  }
  town(g, 200, 280, 64, 9, 'deepBlue');
  sea(g, 64, { y1: 100 });
  const sx = 118;
  ship(g, sx, 92 + bob(g, 1, 0.5), { scale: 1.05, sails: 'bare', rig: 'black' });
  bunting(g, sx + 52, 72, sx + 19, 33);
  bunting(g, sx + 19, 33, sx, 26);
  bunting(g, sx, 26, sx - 19, 36);
  bunting(g, sx - 19, 36, sx - 40, 78);
  // a derrick on the quay swinging a crate aboard
  g.line(214, 92, 190, 40, 'black');
  g.line(190, 40, 186, 60, 'black');
  crates(g, 182, 68, 1);
  g.rect(196, 92, 84, 28, 'deepBlue');
  g.rect(196, 92, 84, 1, 'white');
  g.dither(196, 100, 84, 20, 'deepBlue', 'black', 6);
  crates(g, 236, 92, 4);
  crowd(g, 202, 92, 4, 8, ['orange', 'black', 'violet', 'deepBlue']);
  // the near quay edge with the crowd waving
  g.rect(0, 100, 280, 20, 'black');
  g.rect(0, 100, 280, 1, 'amber');
  for (let i = 0; i < 9; i++) figure(g, 14 + i * 30, 116, { coat: (['deepBlue', 'violet', 'black', 'orange'] as const)[i % 4], shade: i % 4 === 2 ? 'deepBlue' : 'black', pose: i % 3 === 0 ? 'stand' : 'wave', scarf: i % 2 ? 'amber' : 'white', flip: i > 4 });
  bird(g, 60, 40, 'black', 0);
  bird(g, 250, 30, 'black', 1);
};

export const articles: Scene = (g) => {
  // signing the articles: a table, a ledger, a quill, the officers leaning in by lamplight
  g.rect(0, 0, 280, 120, 'black');
  // panelled wall
  for (let x = 0; x < 280; x += 40) {
    g.rect(x + 3, 8, 34, 50, 'deepBlue');
    g.rect(x + 3, 8, 34, 1, mix('deepBlue', 'ice', 5));
  }
  // a chart on the wall and a porthole of night sky
  g.rect(24, 14, 50, 34, 'amber');
  g.rect(26, 16, 46, 30, 'white');
  g.poly([[30, 42], [36, 22], [50, 28], [60, 18], [68, 30], [66, 44]], 'ice');
  g.line(32, 20, 66, 40, 'orange');
  g.disc(224, 30, 14, 'amber');
  g.disc(224, 30, 11, 'deepBlue');
  stars(g, 6, 77, 0, false);
  for (let i = 0; i < 6; i++) g.px(216 + ((i * 7) % 16), 22 + ((i * 5) % 14), 'white');
  // the lamp: a warm pool of light
  const lx = 140;
  const flick = g.t ? Math.round(Math.sin(g.t * 7) + Math.sin(g.t * 13)) : 0;
  g.ellipse(lx, 66, 110 + flick, 40, mix('black', 'deepBlue', 6));
  g.ellipse(lx, 66, 70 + flick, 26, 'deepBlue');
  g.line(lx, 0, lx, 20, 'amber');
  g.poly([[lx - 7, 20], [lx + 7, 20], [lx + 4, 30], [lx - 4, 30]], 'black');
  g.rect(lx - 3, 23, 7, 6, 'amber');
  g.rect(lx - 1, 24, 3, 3, 'white');
  // the officers, leaning in from both sides
  const bust = (x: number, flip: boolean, coat: 'black' | 'deepBlue' | 'violet') => {
    const f = flip ? -1 : 1;
    g.ellipse(x, 62, 7, 8, 'white');
    g.rect(x - 7, 54, 15, 5, 'black');
    g.ellipse(x + 3 * f, 63, 3, 4, 'ice');
    g.px(x - 2 + 4 * f, 61, 'black');
    g.px(x + 1 + 4 * f, 61, 'black');
    g.poly([[x - 16, 120], [x - 14, 74], [x, 68], [x + 14, 74], [x + 20 * f, 96], [x + 16, 120]], coat);
    g.rect(x - 2, 70, 5, 4, 'white');
  };
  bust(70, false, 'deepBlue');
  bust(104, false, 'black');
  bust(206, true, 'violet');
  // the table, the ledger and the quill
  g.poly([[20, 120], [50, 84], [230, 84], [260, 120]], 'orange');
  g.poly([[50, 84], [230, 84], [232, 87], [48, 87]], 'amber');
  for (let i = 0; i < 4; i++) g.line(60 + i * 50, 88, 40 + i * 60, 120, mix('orange', 'black', 6));
  g.poly([[104, 104], [118, 90], [176, 90], [168, 104]], 'white');
  g.line(140, 90, 136, 104, 'ice');
  for (let r = 0; r < 4; r++) {
    g.line(120 + r, 93 + r * 3, 134, 93 + r * 3, 'deepBlue');
    g.line(144 + r, 93 + r * 3, 168 - r, 93 + r * 3, 'deepBlue');
  }
  g.rect(186, 92, 7, 7, 'black');
  g.rect(187, 92, 5, 1, 'ice');
  g.line(190, 92, 200, 74, 'white');
  g.line(191, 92, 202, 75, 'white');
  g.line(192, 90, 204, 78, 'ice');
};

export const hutScene: Scene = (g) => {
  // a small timber hut half-buried in snow, smoke rising, a lit window, stacked stores
  sky(g, 0, [
    ['deepBlue', 26],
    ['ice', 40],
  ]);
  peaks(g, 64, [
    { x: 40, h: 34, w: 90 },
    { x: 110, h: 22, w: 60 },
    { x: 230, h: 40, w: 100 },
  ]);
  snowfield(g, 64, 5);
  // the hut, its long shadow, the stores and a sledge
  g.poly([[176, 96], [232, 100], [178, 100]], 'ice');
  hut(g, 104, 96, 72, { smoke: true, bg: 'ice' });
  crates(g, 186, 96, 4);
  g.rect(64, 92, 26, 1, 'black');
  g.poly([[66, 92], [68, 86], [86, 86], [89, 92]], 'orange');
  dog(g, 74, 100, 0);
  // footprints to the door and a figure walking up
  for (let i = 0; i < 10; i++) g.rect(20 + i * 10, 104 - Math.round(i * 0.7), 2, 1, 'ice');
  figure(g, 40, 108, { coat: 'deepBlue', scarf: 'orange', pose: 'walk' });
  snowfall(g, 20, 8, 0, 120, 'white');
};

export const sledge: Scene = (g) => {
  // a sledge party crossing a white plain under a low sun, long shadows, a hut far off
  sky(g, 0, [
    ['deepBlue', 24],
    ['ice', 30],
    ['white', 14],
  ]);
  sun(g, 44, 56, 6, 'white', 'amber', 'amber');
  peaks(g, 66, [
    { x: 150, h: 18, w: 70 },
    { x: 200, h: 28, w: 80 },
    { x: 262, h: 20, w: 60 },
  ]);
  snowfield(g, 66, 13);
  hut(g, 226, 70, 18);
  // the team: moving slowly across; the sledge leaves two runner tracks behind it
  const x = Math.round(across(g, 6, 100, 90));
  g.rect(0, 97, Math.max(0, x), 1, 'ice');
  g.rect(0, 99, Math.max(0, x), 1, 'ice');
  for (let i = 0; i < 4; i++) g.poly([[x + 24 + i * 12, 98], [x + 34 + i * 12, 98], [x + 44 + i * 12, 100], [x + 30 + i * 12, 100]], 'ice');
  g.poly([[x, 98], [x + 22, 98], [x + 38, 101], [x + 6, 101]], 'ice');
  sledgeTeam(g, x, 98, 4);
  figure(g, x + 82, 100, { coat: 'orange', shade: 'deepBlue', scarf: 'white', pose: 'pull' });
};

export const whalingStation: Scene = (g) => {
  // sheds, tanks and a jetty at the foot of a mountain, small boats, steam
  sky(g, 0, [
    ['deepBlue', 30],
    ['ice', 30],
  ]);
  peaks(g, 74, [
    { x: 60, h: 60, w: 130 },
    { x: 150, h: 70, w: 140 },
    { x: 250, h: 46, w: 100 },
  ], { rock: 'black', shade: 'deepBlue', snow: 0.45 });
  sea(g, 86, { y1: 120 });
  // the shore and the buildings
  g.poly([[0, 74], [200, 74], [222, 86], [0, 86]], 'white');
  g.rect(0, 74, 200, 1, 'ice');
  for (let i = 0; i < 3; i++) {
    const tx = 30 + i * 22;
    g.rect(tx, 58, 18, 18, 'white');
    g.rect(tx + 11, 58, 7, 18, 'ice');
    g.ellipse(tx + 9, 58, 9, 2, 'white');
    g.rect(tx, 66, 18, 1, 'deepBlue');
  }
  for (const [x, w, h] of [
    [104, 30, 14],
    [138, 22, 18],
    [164, 26, 12],
  ]) {
    g.rect(x, 76 - h, w, h, 'black');
    g.poly([[x - 2, 76 - h], [x + w / 2, 76 - h - 7], [x + w + 2, 76 - h]], 'orange');
    g.poly([[x + w / 2, 76 - h - 7], [x + w + 2, 76 - h], [x + w / 2, 76 - h]], mix('orange', 'black', 6));
    g.rect(x + 4, 76 - h + 4, 3, 3, 'amber');
    g.rect(x + w - 8, 76 - h + 4, 3, 3, 'amber');
  }
  g.rect(150, 44, 4, 14, 'black');
  smoke(g, 152, 44, 9, 'white', 'deepBlue');
  smoke(g, 116, 60, 6, 'white', 'deepBlue');
  // the jetty on its piles, boats alongside
  g.rect(190, 84, 70, 3, 'orange');
  g.rect(190, 84, 70, 1, 'amber');
  for (let px = 192; px < 260; px += 9) g.rect(px, 87, 2, 10, 'black');
  boat(g, 214, 100 + bob(g, 1.2, 0.7), 24, { hull: 'black' });
  boat(g, 248, 104 + bob(g, 1.4, 0.7), 20, { hull: 'deepBlue' });
  person(g, 222, 84, { coat: 'orange' });
  person(g, 236, 84, { coat: 'black', pose: 'arms' });
  for (let i = 0; i < 5; i++) person(g, 20 + i * 16, 86, { coat: (['black', 'deepBlue', 'orange'] as const)[i % 3], pose: i % 2 ? 'walk' : 'stand' });
  bird(g, 210, 30, 'white', 0);
  bird(g, 230, 40, 'white', 1);
};

export const dinnerHall: Scene = (g) => {
  // the patrons' dinner: a long table, white cloth, candles, portraits, the society's banner
  g.rect(0, 0, 280, 120, 'deepBlue');
  g.dither(0, 0, 280, 60, 'black', 'deepBlue', 10);
  // curtains at the sides
  for (const x of [0, 250]) {
    g.rect(x, 0, 30, 120, 'violet');
    for (let i = 0; i < 4; i++) g.rect(x + 3 + i * 7, 0, 2, 120, mix('violet', 'black', 8));
  }
  g.rect(30, 0, 220, 5, 'violet');
  // portraits in gold frames, lit faces in the dark
  for (const px of [52, 196]) {
    g.rect(px, 14, 32, 40, 'amber');
    g.rect(px + 2, 16, 28, 36, 'black');
    g.ellipse(px + 16, 30, 6, 8, 'white');
    g.ellipse(px + 19, 31, 3, 6, 'ice');
    g.rect(px + 10, 21, 13, 4, 'black');
    g.px(px + 13, 29, 'black');
    g.px(px + 18, 29, 'black');
    g.poly([[px + 4, 52], [px + 8, 40], [px + 24, 40], [px + 28, 52]], 'deepBlue');
    g.rect(px + 14, 41, 5, 4, 'white');
  }
  // the society's banner with its emblem (a ship and a star)
  g.poly([[110, 8], [170, 8], [170, 44], [140, 52], [110, 44]], 'orange');
  g.poly([[112, 10], [168, 10], [168, 42], [140, 50], [112, 42]], 'violet');
  g.disc(140, 26, 9, 'amber');
  g.disc(140, 26, 7, 'deepBlue');
  g.poly([[133, 28], [147, 28], [145, 31], [135, 31]], 'white');
  g.rect(140, 19, 1, 9, 'white');
  g.poly([[141, 20], [146, 26], [141, 26]], 'white');
  g.px(140, 40, 'amber');
  g.rect(139, 41, 3, 1, 'amber');
  // the long table in perspective with diners on both sides
  g.poly([[60, 120], [118, 66], [162, 66], [220, 120]], 'white');
  g.poly([[60, 120], [118, 66], [120, 66], [66, 120]], 'ice');
  // place settings down both sides and silver in the middle, bigger as they come nearer
  for (let i = 0; i < 5; i++) {
    const y = 74 + i * 10;
    const half = 14 + i * 11;
    for (const side of [-1, 1]) {
      g.ellipse(140 + side * half, y, 2 + i * 0.5, 1 + i * 0.25, 'ice');
      g.px(140 + side * (half - 4 - i), y - 2, 'amber');
    }
  }
  g.rect(137, 70, 7, 3, 'amber');
  g.rect(139, 64, 3, 6, 'amber');
  g.rect(134, 62, 13, 1, 'amber');
  for (let i = 0; i < 5; i++) {
    const y = 72 + i * 10;
    const half = 22 + i * 12;
    for (const side of [-1, 1]) {
      const dx = 140 + side * (half + 8);
      g.ellipse(dx, y - 6, 3 + i * 0.6, 4 + i * 0.6, 'white');
      g.rect(dx - 3 - i * 0.6, y - 11 - i * 0.6, 7 + i * 1.2, 2 + i * 0.4, i % 2 ? 'black' : 'amber');
      g.poly([[dx - 6 - i, y + 14], [dx - 5, y - 2], [dx + 5, y - 2], [dx + 6 + i, y + 14]], i % 2 ? 'black' : 'violet');
      g.rect(dx - 1, y - 2, 3, 3, 'white');
    }
    // candles with flickering flames
    const cx = 140 + (i % 2 ? -8 : 8) * (1 + i * 0.4);
    g.rect(cx, y - 5, 1, 5, 'white');
    const on = !g.t || Math.sin(g.t * 9 + i * 2) > -0.6;
    g.px(cx, y - 6, on ? 'amber' : 'orange');
    g.px(cx, y - 7, on ? 'white' : 'amber');
    g.rect(cx - 3 - i, y + 2, 7 + i * 2, 1, 'ice');
  }
};

export const lectureHall: Scene = (g) => {
  // the lecture circuit: a stage, a lantern-slide beam with a map, rows of heads in the dark
  g.rect(0, 0, 280, 120, 'black');
  g.rect(0, 0, 280, 8, 'violet');
  for (let i = 0; i < 280; i += 8) g.poly([[i, 8], [i + 8, 8], [i + 4, 14]], 'violet');
  g.rect(0, 0, 26, 90, 'violet');
  g.rect(254, 0, 26, 90, 'violet');
  for (let i = 0; i < 3; i++) {
    g.rect(4 + i * 7, 0, 2, 90, mix('violet', 'black', 8));
    g.rect(258 + i * 7, 0, 2, 90, mix('violet', 'black', 8));
  }
  // the beam from the lantern at the back of the hall, then the screen it lights
  g.poly([[60, 12], [220, 12], [154, 112], [146, 112]], mix('black', 'white', 3));
  g.poly([[100, 40], [180, 40], [152, 112], [148, 112]], mix('black', 'white', 5));
  g.rect(144, 108, 12, 6, 'black');
  g.rect(147, 109, 6, 3, 'amber');
  // the screen with a map of a coastline and the route
  g.rect(70, 16, 140, 60, 'white');
  g.rect(72, 18, 136, 56, 'ice');
  g.poly([[72, 60], [96, 50], [120, 58], [150, 46], [190, 54], [208, 50], [208, 74], [72, 74]], 'white');
  g.poly([[160, 18], [208, 18], [208, 30], [184, 34], [166, 26]], 'white');
  for (let i = 0; i < 10; i++) g.rect(90 + i * 10, 26 + Math.round(Math.sin(i * 0.6) * 5) + i * 2, 4, 1, 'orange');
  g.rect(186, 46, 3, 3, 'violet');
  // the stage and the lecturer with a pointer
  g.rect(26, 80, 228, 10, 'orange');
  g.rect(26, 80, 228, 1, 'amber');
  figure(g, 222, 80, { coat: 'black', shade: 'deepBlue', scarf: 'white', flip: true });
  g.line(216, 70, 196, 56, 'white');
  // the audience: rows of heads and shoulders, nearer rows bigger
  for (let r = 0; r < 3; r++) {
    const y = 96 + r * 9;
    const s = 4 + r * 1.5;
    for (let x = (r % 2) * 9; x < 280; x += 16 + r * 3) {
      g.ellipse(x, y, s, s + 1, r === 0 ? 'deepBlue' : 'black');
      g.ellipse(x, y + s + 4, s + 4, 4, r === 0 ? 'deepBlue' : 'black');
      if (r === 2) g.px(x - 2, y - 2, 'deepBlue');
    }
  }
};

export const storeCounter: Scene = (g) => {
  // the supply counter: shelves of tins, crates, a scale, a lantern, the storekeeper
  g.rect(0, 0, 280, 120, 'deepBlue');
  for (let y = 0; y < 80; y += 5) g.rect(0, y, 280, 1, mix('deepBlue', 'black', 8));
  // a window with snow falling outside
  g.rect(206, 12, 52, 40, 'black');
  g.rect(208, 14, 48, 36, 'ice');
  g.vgrad(208, 14, 48, 36, 'deepBlue', 'ice');
  peaks(g.sub(208, 14, 48, 36), 36, [{ x: 24, h: 18, w: 50 }]);
  snowfall(g.sub(208, 14, 48, 36), 14, 3, 0, 36, 'white');
  g.rect(231, 14, 2, 36, 'black');
  g.rect(208, 31, 48, 2, 'black');
  // shelves of tins, jars and bundles
  for (let s = 0; s < 4; s++) {
    const y = 18 + s * 16;
    g.rect(10, y + 12, 180, 3, 'orange');
    g.rect(10, y + 12, 180, 1, 'amber');
    for (let i = 0; i < 18; i++) {
      const x = 14 + i * 10;
      const kind = (i * 7 + s * 3) % 5;
      if (kind === 0) {
        g.rect(x, y + 4, 7, 8, 'white');
        g.rect(x, y + 6, 7, 3, 'orange');
      } else if (kind === 1) {
        g.rect(x, y + 6, 7, 6, 'amber');
        g.rect(x + 5, y + 6, 2, 6, 'orange');
      } else if (kind === 2) {
        g.rect(x + 1, y + 2, 5, 10, 'ice');
        g.rect(x + 2, y + 1, 3, 1, 'black');
      } else if (kind === 3) {
        g.rect(x, y + 5, 8, 7, 'violet');
        g.rect(x, y + 7, 8, 1, 'white');
      }
    }
  }
  // the storekeeper behind the counter, apron and all
  const kx = 150;
  g.ellipse(kx, 50, 6, 7, 'white');
  g.ellipse(kx + 3, 51, 3, 5, 'ice');
  g.px(kx - 3, 49, 'black');
  g.px(kx + 1, 49, 'black');
  g.rect(kx - 3, 54, 6, 1, 'black');
  g.rect(kx - 6, 42, 13, 3, 'black');
  g.ellipse(kx + 2, 52, 2, 2, 'white');
  g.poly([[kx - 16, 92], [kx - 13, 60], [kx, 57], [kx + 13, 60], [kx + 16, 92]], 'black');
  g.poly([[kx - 7, 92], [kx - 6, 64], [kx + 6, 64], [kx + 7, 92]], 'white');
  g.rect(kx - 6, 64, 13, 1, 'ice');
  // the lantern hanging over the counter
  const flick = g.t ? Math.round(Math.sin(g.t * 6) * 2) : 0;
  g.ellipse(96, 40, 34 + flick, 22, mix('deepBlue', 'amber', 2));
  g.line(96, 0, 96, 30, 'black');
  g.rect(92, 30, 9, 10, 'black');
  g.rect(93, 32, 7, 7, 'amber');
  g.rect(95, 33, 3, 4, 'white');
  // the counter with its scale and a coil of rope
  g.rect(0, 84, 280, 36, 'orange');
  g.rect(0, 84, 280, 3, 'amber');
  g.rect(0, 87, 280, 1, 'black');
  for (let x = 0; x < 280; x += 28) g.rect(x, 88, 1, 32, mix('orange', 'black', 8));
  g.rect(196, 76, 22, 2, 'amber');
  g.rect(206, 66, 2, 10, 'black');
  g.rect(196, 66, 22, 1, 'black');
  g.poly([[194, 66], [202, 66], [200, 70], [196, 70]], 'amber');
  g.poly([[212, 66], [220, 66], [218, 70], [214, 70]], 'amber');
  g.ellipse(52, 80, 12, 4, 'amber');
  g.ellipse(52, 80, 7, 2, 'orange');
  crates(g, 240, 84, 3);
};

export const signpost: Scene = (g) => {
  // the fork: a signpost on the ice with two arms, two ways onward
  sky(g, 0, [
    ['deepBlue', 22],
    ['ice', 40],
  ]);
  peaks(g, 62, [
    { x: 40, h: 36, w: 90 },
    { x: 96, h: 24, w: 60 },
  ]);
  sea(g, 62, { y1: 76 });
  g.sprite(SHIP_SMALL, 222, 60);
  snowfield(g, 76, 17);
  // the two tracks: one to the mountains, one to the sea
  for (let i = 0; i < 14; i++) {
    const u = i / 14;
    g.rect(140 - u * 90, 116 - u * 38, 4 - u * 2, 2, 'deepBlue');
    g.rect(146 + u * 90, 116 - u * 38, 4 - u * 2, 2, 'deepBlue');
  }
  // the post with its two arms
  g.rect(138, 40, 4, 72, 'black');
  g.rect(139, 40, 1, 72, 'deepBlue');
  g.poly([[100, 46], [106, 40], [140, 40], [140, 52], [106, 52]], 'amber');
  g.poly([[102, 46], [107, 42], [138, 42], [138, 50], [107, 50]], 'orange');
  g.poly([[140, 58], [174, 58], [180, 64], [174, 70], [140, 70]], 'white');
  g.poly([[142, 60], [173, 60], [177, 64], [173, 68], [142, 68]], 'ice');
  g.rect(112, 45, 20, 2, 'black');
  g.rect(148, 63, 20, 2, 'black');
  g.ellipse(140, 112, 10, 2, 'ice');
  figure(g, 176, 112, { coat: 'deepBlue', scarf: 'orange', flip: true });
  bird(g, 70, 26, 'black', 0);
};

export const penguins: Scene = (g) => {
  // an ice shelf crowded with penguins and their chicks, the sea beyond, one sliding on its belly
  sky(g, 0, [
    ['deepBlue', 22],
    ['ice', 34],
  ]);
  sun(g, 228, 40, 6, 'ice', 'white', 'white');
  sea(g, 56, { y1: 68 });
  berg(g, [[180, 56], [190, 42], [222, 40], [234, 56]], 200);
  g.rect(0, 64, 280, 56, 'white');
  g.rect(0, 64, 280, 1, 'ice');
  g.poly([[0, 64], [60, 64], [40, 70], [0, 70]], 'ice');
  for (let i = 0; i < 20; i++) g.rect((i * 31) % 280, 72 + ((i * 11) % 44), 12, 1, 'ice');
  // a colony in clumps, far ones small, near ones big; chicks in grey down among them
  const clumps: [number, number, number][] = [
    [70, 72, 7],
    [150, 70, 9],
    [230, 74, 6],
  ];
  for (const [cx, cy, n] of clumps) {
    for (let i = 0; i < n; i++) {
      const dx = Math.round((hashN(cx + i) - 0.5) * 40);
      const dy = Math.round(hashN(cx * 3 + i) * 6);
      penguin(g, cx + dx, cy + dy, hashN(i + cx) > 0.5, i % 4 === 3);
    }
  }
  const big = ['..kkk...', '.kkkkk..', '.kwkwk..', '.kkokk..', 'kkwwwkk.', 'kwwwwwk.', 'kwwwwwk.', 'kwwwwwk.', '.kwwwk..', '..o.o...'];
  for (const [x, flip] of [
    [20, false],
    [120, true],
    [196, false],
  ] as const) g.sprite(big, x, 82, { scale: 2, flip });
  g.sprite(['.ii.', 'iiwi', 'iiii', 'iiii', '.kk.'], 140, 92, { scale: 2 });
  // the slider, moving across the near snow
  const sx = g.t ? ((g.t * 20) % 340) - 30 : 64;
  g.sprite(['..kkkkkkkw.', '.kkkkkkkwwo', 'kwwwwwwwkk.', '.o.......'], sx, 106, { scale: 2 });
  g.rect(sx - 20, 114, 20, 1, 'ice');
  // the one that has noticed us, flippers out
  g.sprite(['...kkk....', '..kkkkk...', '..kwkwk...', '..kkokk...', 'k.kwwwk.k.', '.kkwwwkk..', '..kwwwk...', '..kwwwk...', '..kwwwk...', '...o.o....'], 236, 90, { scale: 3 });
};

const hashN = (n: number): number => {
  const x = Math.sin(n * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};

export const plantFlag: Scene = (g) => {
  // a lone flag planted on the ice at sunrise, its long shadow, a line of footprints
  sky(g, 0, [
    ['deepBlue', 22],
    ['violet', 16],
    ['orange', 12],
    ['amber', 18],
  ]);
  stars(g, 20, 61, 20, false);
  sun(g, 70, 70, 12, 'amber', 'white', 'amber');
  g.rect(0, 68, 280, 52, 'white');
  g.dither(0, 68, 280, 6, 'amber', 'white', 8);
  for (let i = 0; i < 18; i++) g.rect((i * 47) % 280, 76 + ((i * 13) % 40), 16 + (i % 3) * 10, 1, 'ice');
  // the long shadow away from the sun
  g.poly([[176, 104], [278, 96], [280, 98], [178, 106]], 'ice');
  // footprints
  for (let i = 0; i < 12; i++) g.rect(40 + i * 11, 118 - i * 1.2, 3, 1, 'ice');
  // the flag, big
  g.rect(176, 40, 2, 66, 'black');
  g.rect(176, 38, 2, 2, 'amber');
  for (let i = 0; i < 36; i++) {
    const dy = Math.round(Math.sin(g.t * 4 - i * 0.25) * (g.t ? 2 : 0) + Math.sin(i * 0.2) * 1.5);
    g.rect(178 + i, 42 + dy, 1, 20, i < 12 ? 'deepBlue' : 'orange');
    g.rect(178 + i, 50 + dy, 1, 4, 'white');
    if (i >= 12) g.px(178 + i, 42 + dy, 'amber');
  }
  g.poly([[184, 44], [186, 48], [190, 48], [187, 51], [188, 55], [184, 52], [180, 55], [181, 51], [178, 48], [182, 48]], 'white');
  figure(g, 152, 108, { coat: 'deepBlue', scarf: 'orange', pose: 'wave' });
};

export const logPage: Scene = (g) => {
  // the ship's log: an old page with stones drawn for the voyages that were lost, and an inkwell
  g.rect(0, 0, 280, 120, 'black');
  g.dither(0, 0, 280, 120, 'black', 'orange', 3);
  // the page
  g.poly([[30, 6], [250, 4], [254, 116], [26, 118]], 'white');
  g.poly([[30, 6], [250, 4], [251, 10], [30, 12]], mix('white', 'amber', 6));
  g.rect(26, 110, 228, 8, mix('white', 'amber', 5));
  for (let y = 22; y < 108; y += 8) g.line(36, y, 246, y - 1, 'ice');
  g.line(60, 8, 60, 112, mix('white', 'orange', 8));
  // headings and lines of handwriting
  for (let r = 0; r < 3; r++) {
    for (let w = 0; w < 6; w++) g.rect(66 + w * 28 + (r % 2) * 5, 18 + r * 8, 18 + ((w * 3 + r) % 3) * 3, 1, 'deepBlue');
  }
  // three stones on the page
  for (let i = 0; i < 3; i++) {
    const x = 74 + i * 52;
    const y = 52;
    g.poly([[x, y + 40], [x, y + 10], [x + 4, y + 3], [x + 14, y], [x + 24, y + 3], [x + 28, y + 10], [x + 28, y + 40]], 'ice');
    g.poly([[x + 16, y + 1], [x + 24, y + 3], [x + 28, y + 10], [x + 28, y + 40], [x + 18, y + 40]], mix('ice', 'deepBlue', 6));
    // a little pennant carved on each stone: a voyage remembered
    g.rect(x + 9, y + 7, 1, 15, 'deepBlue');
    g.poly([[x + 10, y + 7], [x + 20, y + 10], [x + 10, y + 13]], 'orange');
    for (let l = 0; l < 3; l++) g.rect(x + 5, y + 26 + l * 4, 18, 1, 'deepBlue');
    g.rect(x - 4, y + 40, 36, 2, 'green');
  }
  // the inkwell and the quill
  g.ellipse(232, 104, 10, 4, 'black');
  g.rect(224, 92, 17, 12, 'black');
  g.rect(226, 94, 4, 6, 'deepBlue');
  g.ellipse(232, 92, 6, 2, 'deepBlue');
  g.line(232, 92, 262, 40, 'white');
  g.line(234, 91, 266, 42, 'white');
  g.poly([[244, 70], [262, 38], [270, 42], [250, 72]], 'white');
  g.line(246, 70, 266, 40, 'ice');
};

export const homeAgain: Scene = (g) => {
  // everyone comes home: the ship in a warm harbour at sunrise, the whole crew on the quay, a banner of welcome
  sky(g, 0, [
    ['violet', 14],
    ['orange', 20],
    ['amber', 40],
  ]);
  sun(g, 150, 58, 10, 'amber', 'white', 'white');
  town(g, 0, 90, 62, 5, 'deepBlue');
  town(g, 214, 280, 62, 11, 'deepBlue');
  sea(g, 62, { y1: 92, base: 'deepBlue', line: 'violet', glint: 'amber' });
  glitter(g, 150, 63, 92, 30, 'amber');
  ship(g, 176, 86 + bob(g, 1, 0.5), { scale: 0.85, sails: 'bare', lamps: true, rig: 'black' });
  bunting(g, 176 + 42, 72, 176 + 15, 36);
  bunting(g, 176 + 15, 36, 176, 30);
  bunting(g, 176, 30, 176 - 15, 40);
  // the welcome banner between two poles
  g.rect(20, 40, 2, 52, 'black');
  g.rect(118, 40, 2, 52, 'black');
  g.poly([[22, 42], [118, 42], [118, 56], [22, 56]], 'orange');
  g.rect(22, 42, 96, 1, 'amber');
  g.text(25, 45, 'WELCOME HOME', 'white');
  // the quay and everyone on it, arm in arm
  g.rect(0, 92, 280, 28, 'black');
  g.rect(0, 92, 280, 1, 'amber');
  for (let i = 0; i < 16; i++) {
    const up = g.t ? Math.round(Math.max(0, Math.sin(g.t * 3 + i * 0.8)) * 1.5) : 0;
    figure(g, 10 + i * 17, 112 - up - (i % 2) * 2, { coat: (['deepBlue', 'violet', 'orange', 'black'] as const)[i % 4], shade: i % 4 === 3 ? 'deepBlue' : 'black', pose: i % 3 === 1 ? 'wave' : 'stand', scarf: (['amber', 'white', 'orange'] as const)[i % 3], flip: i % 2 === 1 });
  }
  for (const x of [60, 150, 240]) lantern(g, x, 92, 14, 'amber');
  bird(g, 80, 24, 'white', 0);
  bird(g, 96, 30, 'white', 1);
};

export { tent };
