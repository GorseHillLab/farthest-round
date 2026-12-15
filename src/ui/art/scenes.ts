/**
 * The pictures. Each scene is drawn from code into the top of the screen (280 wide, usually 88 high), in the
 * 8-colour palette only. Original art: nothing here is traced or copied from any other game.
 */
import type { ArtSpec } from '../layout';
import { DOG, FLAG, Gfx, PENGUIN, PERSON, PERSON_DARK, SEAL, floe, hash, sea, ship, sky, snow, stars } from './gfx';

export type Scene = (g: Gfx, spec: ArtSpec) => void;

/** Wavy aurora curtains across the sky. */
function aurora(g: Gfx, top: number, depth: number, seed = 1): void {
  for (let x = 0; x < g.w; x += 2) {
    const wave = Math.sin(x / 23 + seed) * 6 + Math.sin(x / 9 + seed * 2) * 2;
    const y = top + wave;
    const h = depth * (0.6 + 0.4 * Math.sin(x / 31 + seed * 3));
    g.rect(x, y, 2, h * 0.3, 'green');
    g.rect(x, y + h * 0.3, 2, h * 0.2, 'violet');
    if (x % 4 === 0) g.rect(x, y + h * 0.5, 2, h * 0.35, 'violet');
    else if (x % 4 === 2) g.rect(x, y + h * 0.3, 2, h * 0.3, 'green');
  }
}

function gull(g: Gfx, x: number, y: number): void {
  g.px(x, y, 'black');
  g.px(x + 1, y - 1, 'black');
  g.px(x + 2, y, 'black');
  g.px(x + 3, y - 1, 'black');
  g.px(x + 4, y, 'black');
}

const homePort: Scene = (g) => {
  sky(g, ['deepBlue', 'violet', 'orange', 'amber'], 52);
  stars(g, 14, 3, 14);
  g.disc(205, 52, 11, 'amber');
  sea(g, 52, 'deepBlue', 'orange');
  g.rect(176, 55, 58, 1, 'amber');
  g.rect(186, 59, 38, 1, 'orange');
  // the quay
  g.rect(0, 58, 118, 6, 'black');
  for (let x = 6; x < 118; x += 16) g.rect(x, 64, 3, 16, 'black');
  g.rect(0, 62, 118, 1, 'orange');
  // the house with a lit window: the kitchen table
  g.rect(12, 32, 40, 26, 'black');
  g.mound(32, 32, 50, 12, 'black');
  g.rect(20, 40, 10, 9, 'amber');
  g.rect(24, 40, 1, 9, 'black');
  g.rect(20, 44, 10, 1, 'black');
  g.rect(37, 44, 8, 14, 'deepBlue');
  g.rect(42, 22, 4, 8, 'black');
  g.rect(43, 18, 2, 3, 'ice');
  g.rect(44, 14, 3, 3, 'violet');
  // barrels and crates on the quay
  g.rect(64, 50, 9, 8, 'orange');
  g.rect(64, 53, 9, 1, 'black');
  g.rect(76, 52, 8, 6, 'amber');
  g.rect(76, 54, 8, 1, 'black');
  g.sprite(PERSON, 92, 51);
  ship(g, 222, 66, { ink: 'black', scale: 0.9 });
};

const shipSail: Scene = (g) => {
  sky(g, ['ice', 'ice', 'white', 'white'], 50);
  g.disc(244, 16, 7, 'amber');
  gull(g, 40, 20);
  gull(g, 62, 12);
  gull(g, 90, 24);
  sea(g, 52, 'deepBlue', 'ice');
  g.rect(0, 52, g.w, 2, 'ice');
  ship(g, 140, 66, { sails: true, scale: 1.25 });
  for (let i = 0; i < 9; i++) g.rect(60 + i * 20 + (i % 2) * 8, 70 + (i % 3) * 5, 10, 1, 'white');
};

const packIce: Scene = (g) => {
  sky(g, ['ice', 'white', 'ice', 'white'], 40);
  sea(g, 42, 'deepBlue', 'ice');
  for (let i = 0; i < 26; i++) {
    const x = Math.floor(hash(i + 40) * g.w) - 8;
    const y = 44 + Math.floor(hash(i + 90) * 40);
    floe(g, x, y, 14 + Math.floor(hash(i + 5) * 30), 2 + (y > 62 ? 1 : 0));
  }
  ship(g, 150, 64, { ink: 'black', scale: 1.1 });
  g.rect(60, 60, 170, 3, 'white');
  g.rect(70, 63, 150, 2, 'ice');
};

const besetNight: Scene = (g) => {
  g.rect(0, 0, g.w, g.h, 'black');
  stars(g, 50, 7, 40);
  aurora(g, 10, 30, 2);
  g.dither(0, 56, g.w, 32, 'black', 'deepBlue');
  g.rect(0, 62, g.w, 26, 'deepBlue');
  for (let i = 0; i < 14; i++) floe(g, Math.floor(hash(i + 3) * g.w) - 6, 64 + Math.floor(hash(i + 8) * 22), 20 + Math.floor(hash(i + 2) * 30), 2);
  ship(g, 140, 68, { ink: 'white', scale: 1.1 });
  g.rect(138, 30, 1, 3, 'amber');
  g.rect(110, 58, 6, 4, 'amber'); // a lit cabin window
};

const sledge: Scene = (g) => {
  sky(g, ['ice', 'ice', 'white'], 40);
  g.mound(60, 44, 90, 26, 'ice', 'white');
  g.mound(130, 44, 70, 20, 'ice', 'white');
  g.mound(220, 44, 110, 32, 'ice', 'white');
  snow(g, 44);
  g.rect(0, 44, g.w, 1, 'ice');
  // dogs in a team, leaning into the harness
  for (let i = 0; i < 4; i++) {
    g.sprite(DOG, 6 + i * 33, 52 + (i % 2) * 4, 2);
    g.rect(30 + i * 33, 66 + (i % 2) * 4, 10, 1, 'black');
  }
  // the sledge
  g.rect(142, 66, 46, 3, 'orange');
  g.rect(138, 70, 54, 1, 'black');
  g.rect(144, 62, 40, 4, 'amber');
  g.rect(148, 58, 12, 4, 'deepBlue');
  g.sprite(PERSON, 168, 48, 2);
  for (let i = 0; i < 12; i++) g.rect(20 + i * 22, 78 + (i % 2) * 3, 5, 1, 'ice');
};

const hut: Scene = (g) => {
  sky(g, ['violet', 'deepBlue', 'violet', 'ice'], 46);
  stars(g, 18, 11, 20);
  g.mound(236, 50, 100, 30, 'ice', 'white');
  snow(g, 50);
  // hut
  g.rect(100, 36, 82, 36, 'orange');
  for (let y = 38; y < 72; y += 4) g.rect(100, y, 82, 1, 'amber');
  g.mound(141, 36, 100, 16, 'black', 'white');
  g.rect(136, 52, 12, 20, 'black');
  g.rect(112, 46, 14, 10, 'amber');
  g.rect(118, 46, 1, 10, 'black');
  g.rect(158, 46, 14, 10, 'amber');
  g.rect(164, 46, 1, 10, 'black');
  g.rect(166, 18, 5, 12, 'black');
  g.dither(166, 8, 9, 9, 'white', 'ice');
  g.rect(176, 8, 7, 5, 'ice');
  g.sprite(FLAG, 84, 48);
  g.rect(70, 70, 140, 3, 'white');
  g.sprite(PENGUIN, 210, 62);
};

const whalingStation: Scene = (g) => {
  g.dither(0, 0, g.w, 40, 'white', 'ice');
  g.dither(0, 36, g.w, 10, 'ice', 'black', 1);
  g.dither(0, 46, g.w, 42, 'black', 'deepBlue');
  for (let y = 50; y < 88; y += 5) for (let x = (y * 3) % 15; x < g.w; x += 15) g.rect(x, y, 7, 1, 'ice');
  // shore and sheds
  g.rect(0, 52, 150, 36, 'black');
  g.rect(0, 52, 150, 3, 'white');
  g.rect(14, 30, 40, 22, 'orange');
  g.mound(34, 30, 48, 8, 'black');
  g.rect(24, 38, 8, 8, 'amber');
  g.rect(60, 38, 30, 14, 'amber');
  g.mound(75, 38, 34, 6, 'black');
  g.rect(110, 12, 8, 40, 'black');
  g.rect(109, 10, 10, 3, 'orange');
  g.dither(112, 0, 14, 10, 'ice', 'white');
  // barrels
  for (let i = 0; i < 4; i++) {
    g.rect(98 + i * 10, 44, 8, 8, 'orange');
    g.rect(98 + i * 10, 47, 8, 1, 'black');
  }
  // jetty and boat
  g.rect(150, 52, 70, 3, 'orange');
  for (let x = 156; x < 220; x += 14) g.rect(x, 55, 2, 12, 'black');
  g.rect(196, 58, 44, 5, 'black');
  g.rect(200, 56, 36, 2, 'amber');
  g.rect(216, 40, 1, 18, 'black');
  g.sprite(PERSON, 166, 45);
  g.sprite(PERSON_DARK, 180, 45);
};

const lifeboat: Scene = (g) => {
  g.dither(0, 0, g.w, 40, 'white', 'ice');
  g.dither(0, 36, g.w, 10, 'ice', 'black', 1);
  g.dither(0, 46, g.w, 42, 'black', 'deepBlue');
  for (let y = 50; y < 88; y += 5) for (let x = (y * 5) % 17; x < g.w; x += 17) g.rect(x, y, 8, 1, 'ice');
  // a small wooden boat on the swell: a hull, a mast, a sail and four people
  g.rect(78, 56, 110, 5, 'orange');
  g.rect(84, 61, 98, 4, 'orange');
  g.rect(74, 50, 7, 7, 'orange');
  g.rect(185, 50, 7, 7, 'orange');
  g.rect(78, 56, 110, 1, 'amber');
  g.rect(86, 65, 94, 1, 'black');
  g.rect(131, 14, 2, 42, 'white');
  g.rect(133, 16, 26, 28, 'white');
  g.rect(133, 30, 26, 1, 'ice');
  for (let i = 0; i < 3; i++) g.sprite(PERSON, 92 + i * 12, 42, 2);
  g.sprite(PERSON, 164, 42, 2);
  for (let x = 40; x < 240; x += 14) g.rect(x, 68 + ((x / 14) % 2) * 3, 9, 1, 'white');
};

const penguins: Scene = (g) => {
  sky(g, ['ice', 'white', 'ice'], 34);
  g.mound(40, 36, 80, 14, 'white');
  sea(g, 60, 'deepBlue', 'ice');
  // the ice shelf
  g.rect(0, 34, g.w, 28, 'white');
  g.rect(0, 58, g.w, 4, 'ice');
  g.rect(0, 62, g.w, 1, 'white');
  for (let i = 0; i < 12; i++) g.rect(Math.floor(hash(i + 1) * g.w), 38 + Math.floor(hash(i + 2) * 18), 10, 1, 'ice');
  for (let i = 0; i < 11; i++) {
    const x = 10 + Math.floor(hash(i + 30) * 250);
    const y = 32 + Math.floor(hash(i + 60) * 22);
    g.sprite(PENGUIN, x, y, 1 + (y > 44 ? 1 : 0));
  }
  g.sprite(SEAL, 210, 66, 2);
};

const dinnerHall: Scene = (g) => {
  g.rect(0, 0, g.w, g.h, 'black');
  g.rect(0, 60, g.w, 28, 'violet');
  for (let x = 0; x < g.w; x += 14) g.rect(x, 62, 7, 26, 'deepBlue');
  // portraits
  for (let i = 0; i < 4; i++) {
    const x = 20 + i * 62;
    g.rect(x, 8, 28, 22, 'amber');
    g.rect(x + 2, 10, 24, 18, 'deepBlue');
    g.disc(x + 14, 17, 4, 'ice');
    g.rect(x + 8, 22, 12, 6, 'ice');
  }
  // chandelier
  g.rect(138, 0, 1, 8, 'amber');
  g.rect(122, 8, 34, 2, 'amber');
  for (let i = 0; i < 4; i++) {
    g.rect(124 + i * 10, 5, 2, 3, 'orange');
    g.px(124 + i * 10, 4, 'amber');
  }
  // the long table
  g.rect(24, 52, 232, 5, 'white');
  g.rect(28, 57, 224, 3, 'ice');
  for (let i = 0; i < 7; i++) {
    const x = 40 + i * 32;
    g.rect(x, 48, 2, 4, 'amber');
    g.px(x, 47, 'orange');
    g.rect(x + 10, 49, 6, 3, 'amber');
  }
  for (let i = 0; i < 7; i++) g.sprite(i % 2 ? PERSON : PERSON_DARK, 36 + i * 32, 38, 2);
  g.rect(24, 52, 232, 5, 'white');
  g.rect(30, 60, 2, 20, 'black');
  g.rect(246, 60, 2, 20, 'black');
};

const lectureHall: Scene = (g) => {
  g.rect(0, 0, g.w, g.h, 'deepBlue');
  g.rect(0, 62, g.w, 26, 'black');
  // the big map on the wall
  g.rect(72, 6, 136, 40, 'white');
  g.rect(74, 8, 132, 36, 'ice');
  for (let i = 0; i < 6; i++) g.rect(84 + i * 20, 30 - (i % 3) * 5, 14, 2, 'white');
  ship(g, 140, 38, { sails: true, scale: 0.45 });
  g.rect(74, 38, 132, 6, 'deepBlue');
  // stage and lectern
  g.rect(0, 50, g.w, 5, 'orange');
  g.rect(236, 34, 14, 16, 'amber');
  g.sprite(PERSON, 222, 43);
  // rows of seats and heads
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 14; c++) {
      const x = 8 + c * 19 + (r % 2) * 9;
      const y = 62 + r * 9;
      g.disc(x + 4, y, 3, c % 3 === 0 ? 'orange' : 'ice');
      g.rect(x - 1, y + 3, 10, 5, 'violet');
    }
  }
};

const flag: Scene = (g) => {
  sky(g, ['violet', 'orange', 'amber', 'ice'], 52);
  g.disc(60, 54, 10, 'amber');
  snow(g, 54);
  g.rect(0, 54, g.w, 2, 'ice');
  for (let i = 0; i < 20; i++) g.rect(Math.floor(hash(i + 7) * g.w), 58 + Math.floor(hash(i + 4) * 26), 12, 1, 'ice');
  // the flag, planted
  g.rect(150, 14, 2, 56, 'black');
  g.rect(152, 14, 34, 18, 'orange');
  g.rect(152, 21, 34, 4, 'white');
  g.rect(146, 68, 10, 3, 'black');
  g.dither(152, 70, 90, 6, 'ice', 'white');
  g.sprite(PERSON, 118, 62);
  g.rect(120, 70, 60, 1, 'ice');
  for (let i = 0; i < 6; i++) g.rect(40 + i * 12, 78 + (i % 2) * 3, 3, 1, 'ice');
};

const quay: Scene = (g) => {
  sky(g, ['ice', 'white', 'ice'], 34);
  // bunting
  for (let i = 0; i < 18; i++) {
    const x = 6 + i * 15;
    g.rect(x, 6 + Math.round(Math.sin(i * 0.7) * 2), 6, 1, 'black');
    g.rect(x + 1, 7 + Math.round(Math.sin(i * 0.7) * 2), 4, 3, (['orange', 'amber', 'green', 'violet'] as const)[i % 4]);
  }
  sea(g, 44, 'deepBlue', 'ice');
  ship(g, 210, 52, { ink: 'black', scale: 0.85 });
  g.rect(0, 54, 170, 34, 'black');
  g.rect(0, 54, 170, 2, 'orange');
  // the crowd
  for (let r = 0; r < 2; r++) {
    for (let i = 0; i < 17; i++) {
      const x = 4 + i * 10 + (r % 2) * 5;
      g.sprite(hash(i * 3 + r) > 0.5 ? PERSON : PERSON_DARK, x, 44 + r * 8);
    }
  }
  for (let i = 0; i < 12; i++) g.sprite(hash(i * 7) > 0.5 ? PERSON : PERSON_DARK, 2 + i * 14, 62, 2);
  g.rect(14, 20, 70, 14, 'amber');
  g.rect(16, 22, 66, 10, 'orange');
  for (let i = 0; i < 6; i++) g.rect(20 + i * 10, 25, 6, 3, 'white');
  g.rect(20, 34, 2, 12, 'black');
  g.rect(76, 34, 2, 12, 'black');
};

const logPage: Scene = (g) => {
  g.rect(0, 0, g.w, g.h, 'black');
  stars(g, 30, 21, 40);
  aurora(g, 8, 18, 4);
  g.rect(0, 74, g.w, 14, 'white');
  g.dither(0, 74, g.w, 14, 'white', 'ice');
  // three stones, the middle one tallest
  const stone = (cx: number, base: number, w: number, h: number) => {
    g.rect(cx - w / 2, base - h, w, h, 'ice');
    g.disc(cx, base - h, w / 2, 'ice');
    g.rect(cx - w / 2 + 2, base - h + 4, 2, h - 4, 'white');
    g.rect(cx - w / 2 + 6, base - h + 4, w - 10, 1, 'deepBlue');
    g.rect(cx - w / 2 + 6, base - h + 8, w - 10, 1, 'deepBlue');
    g.rect(cx - w / 2 + 6, base - h + 12, w - 16, 1, 'deepBlue');
  };
  stone(80, 78, 30, 40);
  stone(140, 80, 40, 56);
  stone(204, 78, 30, 36);
  ship(g, 140, 44, { ink: 'deepBlue', scale: 0.36 });
};

const storeCounter: Scene = (g) => {
  g.rect(0, 0, g.w, g.h, 'black');
  // shelves
  for (let s = 0; s < 3; s++) g.rect(8, 22 + s * 18, 264, 2, 'orange');
  for (let i = 0; i < 9; i++) {
    g.rect(14 + i * 28, 8, 14, 14, i % 2 ? 'amber' : 'orange');
    g.rect(14 + i * 28, 13, 14, 1, 'black');
  }
  for (let i = 0; i < 8; i++) {
    g.rect(20 + i * 31, 28, 12, 12, 'ice'); // tins
    g.rect(20 + i * 31, 32, 12, 2, 'orange');
  }
  for (let i = 0; i < 6; i++) {
    g.rect(30 + i * 42, 48, 20, 10, 'violet'); // coal sacks
    g.rect(32 + i * 42, 44, 16, 4, 'violet');
  }
  g.rect(236, 2, 4, 8, 'amber'); // lantern
  g.rect(234, 10, 8, 6, 'amber');
  g.rect(235, 11, 6, 4, 'white');
  g.rect(60, 4, 1, 4, 'amber');
  // the counter
  g.rect(0, 62, g.w, 26, 'orange');
  g.rect(0, 62, g.w, 3, 'amber');
  g.rect(0, 70, g.w, 1, 'black');
  for (let x = 20; x < g.w; x += 56) g.rect(x, 71, 1, 17, 'black');
  // scale and ledger on the counter
  g.rect(190, 54, 30, 3, 'amber');
  g.rect(203, 46, 4, 8, 'amber');
  g.rect(190, 46, 12, 2, 'white');
  g.rect(98, 56, 40, 6, 'white');
  g.rect(98, 56, 40, 1, 'ice');
  g.sprite(PERSON, 150, 56);
};

const signpost: Scene = (g) => {
  sky(g, ['ice', 'white', 'ice'], 40);
  g.mound(48, 42, 110, 18, 'ice', 'white');
  g.mound(236, 42, 120, 24, 'ice', 'white');
  snow(g, 42);
  // two tracks splitting from the foreground
  for (let i = 0; i < 40; i++) {
    const t = i / 40;
    g.rect(140 - t * 80 - 3 * (1 - t), 86 - i, 4 - t * 2, 1, 'black');
    g.rect(140 + t * 90 + 1, 86 - i, 4 - t * 2, 1, 'black');
  }
  g.rect(138, 34, 3, 50, 'black');
  g.rect(112, 38, 28, 8, 'orange');
  g.rect(116, 41, 18, 2, 'white');
  g.rect(142, 50, 28, 8, 'amber');
  g.rect(148, 53, 16, 2, 'black');
  g.sprite(PERSON, 100, 66);
};

const floes: Scene = (g) => {
  sky(g, ['ice', 'white', 'ice'], 28);
  g.rect(0, 28, 36, 6, 'white'); // the far shore
  g.rect(244, 28, 36, 6, 'white');
  g.rect(0, 34, 36, 54, 'white');
  g.rect(244, 34, 36, 54, 'white');
  g.rect(36, 30, 208, 58, 'deepBlue');
  for (let y = 36; y < 88; y += 6) for (let x = (y * 3) % 11 + 40; x < 240; x += 15) g.rect(x, y, 5, 1, 'ice');
  const spots: [number, number, number][] = [[50, 70, 26], [84, 60, 22], [114, 72, 28], [152, 58, 22], [180, 70, 24], [210, 60, 26]];
  for (const [x, y, w] of spots) floe(g, x, y, w, 3);
  g.sprite(PERSON, 120, 62);
  g.sprite(PERSON, 40, 24);
  g.sprite(PERSON_DARK, 252, 24);
};

const titleArt: Scene = (g) => {
  g.rect(0, 0, g.w, g.h, 'black');
  stars(g, 60, 5, 50);
  aurora(g, 6, 34, 1);
  sea(g, 60, 'deepBlue', 'violet');
  for (let i = 0; i < 10; i++) floe(g, Math.floor(hash(i + 70) * g.w) - 6, 62 + Math.floor(hash(i + 71) * 20), 26 + Math.floor(hash(i + 72) * 30), 2);
  ship(g, 140, 68, { ink: 'white', sails: true, scale: 1.1 });
};

const mapArt: Scene = (g, spec) => {
  g.rect(0, 0, g.w, g.h, 'deepBlue');
  for (let y = 4; y < g.h; y += 8) for (let x = (y * 3) % 9; x < g.w; x += 18) g.rect(x, y, 5, 1, 'violet');
  g.rect(0, 0, 6, g.h, 'white');
  g.rect(g.w - 8, 0, 8, g.h, 'white');
  g.rect(6, g.h - 14, 20, 1, 'white');
  const x0 = 24;
  const x1 = g.w - 28;
  const yAt = (t: number) => g.h / 2 + Math.sin(t * Math.PI * 2.2) * (g.h / 4);
  for (let x = x0; x <= x1; x += 2) g.rect(x, yAt((x - x0) / (x1 - x0)), 2, 2, 'ice');
  for (const m of spec.marks ?? []) {
    const x = x0 + m.at * (x1 - x0);
    const y = yAt(m.at);
    g.rect(x - 1, y - 1, 4, 4, m.done ? 'green' : 'amber');
  }
  const p = spec.progress ?? 0;
  const sx = x0 + p * (x1 - x0);
  ship(g, sx, yAt(p) + 2, { ink: 'white', scale: 0.32 });
  g.rect(x1 + 4, yAt(1) - 8, 1, 14, 'white');
  g.rect(x1 + 5, yAt(1) - 8, 8, 5, 'orange');
};

/** Narrow banners for the weekly menu: the ship in each kind of weather. */
function strip(kind: 'open' | 'steady' | 'heavy' | 'winter'): Scene {
  return (g) => {
    const h = g.h;
    if (kind === 'winter') {
      g.rect(0, 0, g.w, h, 'black');
      stars(g, 24, 9, h * 0.5);
      aurora(g, 3, 10, 3);
      g.rect(0, h - 12, g.w, 12, 'deepBlue');
      for (let i = 0; i < 6; i++) floe(g, 10 + i * 48, h - 9 + (i % 2) * 3, 30, 2);
      ship(g, 140, h - 5, { ink: 'white', scale: 0.5 });
      return;
    }
    sky(g, kind === 'steady' ? ['white', 'ice'] : ['ice', 'white'], h * 0.7);
    if (kind === 'open') g.disc(250, 10, 5, 'amber');
    g.rect(0, h - 14, g.w, 14, 'deepBlue');
    for (let i = 0; i < 20; i++) g.rect((i * 29) % g.w, h - 11 + (i % 3) * 4, 8, 1, 'ice');
    if (kind === 'heavy') for (let i = 0; i < 8; i++) floe(g, 6 + i * 36, h - 12 + (i % 3) * 4, 26, 2);
    ship(g, 140, h - 5, { ink: 'black', sails: kind !== 'heavy', scale: 0.5 });
  };
}

/** A ship broken in the ice: the hull heeled over, a snapped mast, ice ridges closing in from both sides. */
const shipCrushed: Scene = (g) => {
  sky(g, ['black', 'deepBlue', 'violet', 'ice'], 50);
  stars(g, 24, 11, 26);
  g.rect(0, 50, g.w, g.h - 50, 'white');
  g.dither(0, 50, g.w, 4, 'ice', 'white');
  g.rect(0, 62, g.w, 26, 'ice');
  for (let i = 0; i < 14; i++) g.rect(Math.floor(hash(i + 31) * g.w), 66 + Math.floor(hash(i + 32) * 20), 10, 1, 'white');
  // the hull, heeled over: each row shifts to give the tilt
  for (let r = 0; r < 9; r++) {
    const w = 62 - r * 4;
    g.rect(98 + r * 3, 48 + r * 2, w, 2, 'black');
  }
  g.rect(100, 49, 60, 1, 'amber');
  g.rect(118, 54, 6, 3, 'amber'); // a cabin window, still lit
  // masts: one leaning, one snapped with the spar fallen across the ice
  for (let k = 0; k < 30; k++) g.rect(140 - Math.round(k * 0.5), 48 - k, 2, 1, 'black');
  g.rect(112, 46, 2, 10, 'black');
  for (let k = 0; k < 24; k++) g.px(112 - k, 52 + Math.round(k * 0.3), 'black');
  g.rect(126 - 10, 30, 22, 1, 'black');
  g.rect(124, 14, 5, 3, 'orange');
  // ice pressing in on either side, ridges higher than the deck
  g.mound(86, 64, 70, 30, 'white', 'white');
  g.mound(86, 64, 50, 22, 'ice');
  g.mound(194, 66, 80, 34, 'white', 'white');
  g.mound(194, 66, 56, 24, 'ice');
  g.mound(40, 76, 60, 14, 'white');
  g.mound(240, 80, 70, 18, 'white');
  // the crew, safe on the ice, with a lantern
  for (let i = 0; i < 5; i++) g.sprite(i % 2 ? PERSON : PERSON_DARK, 130 + i * 9, 72);
  g.rect(176, 74, 3, 5, 'amber');
};

/** A few tents on a floe, a stove glowing and the whole crew in camp. */
const iceCamp: Scene = (g) => {
  g.rect(0, 0, g.w, g.h, 'black');
  stars(g, 46, 17, 36);
  aurora(g, 6, 26, 5);
  sea(g, 66, 'deepBlue', 'violet');
  // the floe
  g.rect(14, 56, 252, 8, 'white');
  g.rect(8, 60, 264, 12, 'ice');
  g.rect(22, 72, 236, 3, 'white');
  g.dither(8, 60, 264, 12, 'ice', 'white');
  // tents: a ridge of canvas, lit from within
  const tent = (cx: number, w: number, h: number, c: 'orange' | 'amber' | 'white') => {
    g.mound(cx, 60, w, h, c);
    g.rect(cx - 2, 60 - Math.floor(h * 0.45), 4, Math.floor(h * 0.45), 'black');
    g.rect(cx - 1, 60 - Math.floor(h * 0.4), 2, Math.floor(h * 0.4), 'amber');
  };
  tent(62, 44, 24, 'orange');
  tent(110, 36, 20, 'white');
  tent(214, 46, 26, 'orange');
  // the stove and its glow
  g.rect(148, 54, 12, 6, 'black');
  g.rect(150, 50, 8, 4, 'amber');
  g.rect(152, 46, 4, 4, 'orange');
  g.dither(140, 48, 28, 12, 'ice', 'amber', 1); // the glow on the snow
  g.rect(148, 54, 12, 6, 'black');
  g.rect(150, 50, 8, 4, 'amber');
  g.rect(152, 46, 4, 4, 'orange');
  // the crew around it, and a flag on a pole
  const spots = [134, 142, 166, 174, 182, 188, 124];
  spots.forEach((x, i) => g.sprite(i % 2 ? PERSON : PERSON_DARK, x, 53));
  g.rect(250, 28, 1, 32, 'white');
  g.rect(251, 28, 12, 6, 'orange');
  // the upturned boat at the edge of the camp
  g.rect(18, 54, 28, 5, 'orange');
  g.rect(20, 59, 24, 1, 'black');
  // a timetable on a board: routine
  g.rect(84, 40, 16, 12, 'white');
  g.rect(86, 43, 12, 1, 'black');
  g.rect(86, 46, 12, 1, 'black');
  g.rect(86, 49, 8, 1, 'black');
  g.rect(91, 52, 1, 8, 'black');
};

/** A small boat on a wide grey sea, with big swells. */
const boatJourney: Scene = (g) => {
  g.dither(0, 0, g.w, 36, 'white', 'ice');
  g.dither(0, 30, g.w, 12, 'ice', 'deepBlue', 1);
  g.dither(0, 42, g.w, 46, 'deepBlue', 'ice');
  // swells: long rows with white caps, bigger towards us
  for (let row = 0; row < 7; row++) {
    const y = 46 + row * 6;
    const len = 10 + row * 5;
    for (let x = (row * 23) % 31; x < g.w; x += 34 - row) {
      g.rect(x, y, len, 1, 'white');
      g.rect(x + 2, y + 1, len - 4, 1, 'black');
    }
  }
  // the boat, small and tipped up on a swell
  const bx = 118;
  const by = 60;
  g.rect(bx, by, 50, 3, 'orange');
  g.rect(bx + 4, by + 3, 42, 3, 'orange');
  g.rect(bx - 4, by - 3, 6, 4, 'orange');
  g.rect(bx + 48, by - 4, 6, 5, 'orange');
  g.rect(bx, by, 50, 1, 'amber');
  g.rect(bx + 5, by + 6, 40, 1, 'black');
  g.rect(bx + 24, by - 26, 2, 26, 'white');
  g.rect(bx + 26, by - 24, 14, 16, 'white');
  g.rect(bx + 26, by - 16, 14, 1, 'ice');
  g.rect(bx + 40, by - 28, 4, 3, 'orange');
  for (let i = 0; i < 4; i++) g.sprite(i % 2 ? PERSON : PERSON_DARK, bx + 6 + i * 8, by - 8);
  // spray and a lone bird
  for (let i = 0; i < 6; i++) g.px(bx - 8 - i * 2, by + 2 + (i % 2), 'white');
  gull(g, 222, 18);
  gull(g, 234, 24);
};

/** A rescue ship on the horizon, a flag held up on the ice in the foreground. */
const rescue: Scene = (g) => {
  sky(g, ['ice', 'white', 'amber', 'orange'], 44);
  g.disc(212, 42, 9, 'amber');
  sea(g, 44, 'deepBlue', 'ice');
  g.rect(186, 46, 52, 1, 'amber');
  g.rect(194, 50, 36, 1, 'orange');
  // the rescue ship: a small steamer with a funnel and a thread of smoke
  g.rect(52, 40, 34, 4, 'black');
  g.rect(55, 44, 28, 2, 'black');
  g.rect(58, 36, 14, 4, 'white');
  g.rect(64, 30, 5, 6, 'orange');
  g.rect(64, 29, 5, 1, 'black');
  g.rect(78, 28, 1, 12, 'black');
  g.rect(79, 28, 6, 3, 'orange');
  for (let i = 0; i < 7; i++) g.rect(67 + i * 4, 24 - i, 4 - (i % 2), 2, i % 2 ? 'ice' : 'white');
  // the ice edge and the foreground floe
  floe(g, 18, 56, 90, 4);
  g.rect(0, 62, g.w, 26, 'white');
  g.dither(0, 62, g.w, 6, 'ice', 'white');
  for (let i = 0; i < 16; i++) g.rect(Math.floor(hash(i + 61) * g.w), 70 + Math.floor(hash(i + 62) * 16), 10, 1, 'ice');
  // the crew, hands up, and a flag raised
  g.rect(168, 34, 2, 44, 'black');
  g.rect(170, 34, 30, 16, 'orange');
  g.rect(170, 40, 30, 4, 'white');
  for (let i = 0; i < 6; i++) g.sprite(i % 2 ? PERSON : PERSON_DARK, 112 + i * 9, 68);
  g.sprite(PERSON, 218, 66);
};

/** Home again: the ship alongside, the whole crew on the quay at dawn, lanterns and bunting. */
const homeAgain: Scene = (g) => {
  sky(g, ['violet', 'orange', 'amber', 'white'], 50);
  g.disc(250, 50, 15, 'amber');
  g.disc(250, 50, 10, 'white');
  sea(g, 50, 'deepBlue', 'amber');
  g.rect(224, 54, 52, 1, 'amber');
  for (let i = 0; i < 18; i++) {
    const x = 6 + i * 15;
    g.rect(x, 6 + Math.round(Math.sin(i * 0.7) * 2), 6, 1, 'black');
    g.rect(x + 1, 7 + Math.round(Math.sin(i * 0.7) * 2), 4, 3, (['orange', 'amber', 'green', 'violet'] as const)[i % 4]);
  }
  ship(g, 196, 54, { ink: 'black', sails: true, scale: 0.9 });
  g.rect(0, 54, 150, 34, 'black');
  g.rect(0, 54, 150, 2, 'amber');
  g.rect(0, 62, 150, 1, 'orange');
  // every one of them, arm in arm: two rows
  for (let r = 0; r < 2; r++) {
    for (let i = 0; i < 14; i++) g.sprite((i + r) % 3 === 0 ? PERSON_DARK : PERSON, 6 + i * 10 + r * 5, 45 + r * 9);
  }
  // lanterns on posts
  for (const x of [20, 74, 128]) {
    g.rect(x, 34, 1, 11, 'white');
    g.rect(x - 2, 31, 5, 4, 'amber');
    g.px(x, 32, 'white');
  }
  g.rect(176, 20, 1, 4, 'black');
};

export const SCENES: Record<string, Scene> = {
  'home-port': homePort,
  'ship-sail': shipSail,
  'pack-ice': packIce,
  'beset-night': besetNight,
  sledge,
  hut,
  'whaling-station': whalingStation,
  lifeboat,
  penguins,
  'dinner-hall': dinnerHall,
  'lecture-hall': lectureHall,
  flag,
  quay,
  'log-page': logPage,
  store: storeCounter,
  signpost,
  floes,
  title: titleArt,
  map: mapArt,
  'ship-crushed': shipCrushed,
  'ice-camp': iceCamp,
  'boat-journey': boatJourney,
  rescue,
  'home-again': homeAgain,
  'strip-open': strip('open'),
  'strip-steady': strip('steady'),
  'strip-heavy': strip('heavy'),
  'strip-winter': strip('winter'),
};

/** Scenes that appear on their own in the picture gallery (not the map or the narrow strips). */
export const GALLERY: string[] = Object.keys(SCENES).filter((k) => k !== 'map' && !k.startsWith('strip-'));
