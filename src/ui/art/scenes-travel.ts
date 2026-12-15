/**
 * The travel strips (280 x 48) for the weekly screen, one per sea condition, each with something moving across it
 * (the ship under sail, the ship working through the pack, a sledge team in the polar night), and the voyage chart.
 */
import type { ArtSpec } from '../layout';
import { mix } from './gfx';
import type { Gfx } from './gfx';
import type { Scene } from './scenes';
import { SHIP_SMALL, aurora, bird, floeField, glitter, peaks, sea, ship, sky, sledgeTeam, snowfall, snowfield, stars, sun } from './kit';

/** Where a sprite `w` wide is as it crosses the strip at `speed` pixels a second (in the middle when still). */
export function across(g: Gfx, speed: number, w: number, still = 140): number {
  if (!g.t) return still;
  const span = g.w + w * 2;
  return ((still + w + g.t * speed) % span) - w;
}

const bobOf = (g: Gfx, k = 1): number => (g.t ? Math.round(Math.sin(g.t * 2.2) * k) : 0);

export function strip(kind: 'open' | 'steady' | 'heavy' | 'winter'): Scene {
  return (g) => {
    if (kind === 'open') {
      sky(g, 0, [
        ['deepBlue', 12],
        ['ice', 22],
      ]);
      sun(g, 238, 18, 5, 'ice', 'amber', 'white');
      g.ellipse(60, 10, 18, 3, 'white');
      g.rect(42, 12, 36, 1, 'ice');
      sea(g, 30);
      glitter(g, 238, 31, 48, 16, 'white');
      const x = across(g, 9, 50);
      ship(g, x, 42 + bobOf(g), { scale: 0.5, sails: 'full' });
      g.rect(x - 22, 43, 12, 1, 'white');
      bird(g, 100, 12, 'black', 0);
    } else if (kind === 'steady') {
      g.vgrad(0, 0, 280, 30, 'deepBlue', 'ice');
      for (let i = 0; i < 5; i++) g.rect((i * 67) % 260, 6 + i * 4, 50, 1, mix('deepBlue', 'white', 6));
      peaks(g, 30, [
        { x: 30, h: 8, w: 40 },
        { x: 60, h: 5, w: 30 },
      ]);
      sea(g, 30, { glint: 'white' });
      const x = across(g, 7, 50);
      ship(g, x, 42 + bobOf(g, 1), { scale: 0.5, sails: 'reefed' });
      g.rect(x - 20, 43, 10, 1, 'white');
    } else if (kind === 'heavy') {
      g.vgrad(0, 0, 280, 22, 'deepBlue', 'ice');
      g.dither(0, 14, 280, 10, 'ice', 'white', 5);
      const x = across(g, 4, 50);
      floeField(g, 22, 48, 5, { skip: (fx) => Math.abs(fx - x) < 26 });
      ship(g, x, 40, { scale: 0.5, sails: 'bare' });
      snowfall(g, 30, 9, 0, 48);
    } else {
      g.vgrad(0, 0, 280, 32, 'black', 'deepBlue');
      stars(g, 50, 12, 28);
      aurora(g, 0, 280, 22, 16, 8);
      snowfield(g, 32, 3);
      g.dither(0, 32, 280, 4, 'deepBlue', 'white', 8);
      const x = across(g, 8, 90, 110);
      sledgeTeam(g, x, 44, 4);
      snowfall(g, 24, 21, 0, 48);
    }
  };
}

/** The voyage chart: home port at the top left, the far shore at the bottom right, our ship on the route. */
export const mapArt: Scene = (g, spec: ArtSpec) => {
  // the sea: deep blue, with a faint chart grid
  g.rect(0, 0, 280, 120, 'deepBlue');
  for (let x = 20; x < 280; x += 40) for (let y = 0; y < 120; y += 2) g.px(x, y, mix('deepBlue', 'ice', 6));
  for (let y = 20; y < 120; y += 40) for (let x = 0; x < 280; x += 2) g.px(x, y, mix('deepBlue', 'ice', 6));
  // home coast (top left) and the frozen continent (bottom)
  g.poly([[0, 0], [70, 0], [62, 10], [40, 14], [30, 26], [10, 30], [0, 40]], 'green');
  g.poly([[0, 0], [70, 0], [64, 4], [0, 4]], mix('green', 'white', 6));
  g.poly([[0, 120], [0, 104], [40, 100], [80, 108], [130, 98], [170, 104], [210, 92], [250, 96], [280, 88], [280, 120]], 'white');
  g.poly([[0, 120], [0, 110], [80, 112], [170, 108], [280, 100], [280, 120]], 'ice');
  for (let i = 0; i < 26; i++) g.rect(20 + i * 10, 84 + Math.round(Math.sin(i) * 6), 4, 2, 'white');
  // the route: a dotted curve, done in amber, to come in ice
  const P = (u: number): [number, number] => [24 + u * 230 + Math.sin(u * 5) * 10, 20 + u * 64 + Math.sin(u * 3 + 1) * 14];
  const prog = spec.progress ?? 0;
  for (let i = 0; i <= 120; i++) {
    const u = i / 120;
    const [x, y] = P(u);
    if (i % 2 === 0) g.rect(x, y, 2, 1, u <= prog ? 'amber' : 'ice');
  }
  for (const m of spec.marks ?? []) {
    const [x, y] = P(m.at);
    g.rect(x - 1, y - 1, 4, 4, 'black');
    g.rect(x, y, 2, 2, m.done ? 'green' : 'white');
  }
  // the ship where we are
  const [sx, sy] = P(prog);
  g.sprite(SHIP_SMALL, Math.round(sx - 10), Math.round(sy - 10));
  // home and the goal
  g.rect(20, 16, 6, 6, 'orange');
  g.rect(21, 17, 4, 4, 'amber');
  const [ex, ey] = P(1);
  g.rect(ex, ey - 12, 1, 12, 'black');
  g.rect(ex + 1, ey - 12, 7, 4, 'orange');
  // a compass rose
  const cx = 246;
  const cy = 26;
  g.disc(cx, cy, 13, 'black');
  g.disc(cx, cy, 12, mix('deepBlue', 'ice', 4));
  g.poly([[cx, cy - 12], [cx + 3, cy], [cx, cy + 12], [cx - 3, cy]], 'white');
  g.poly([[cx - 12, cy], [cx, cy - 3], [cx + 12, cy], [cx, cy + 3]], 'ice');
  g.poly([[cx, cy - 12], [cx + 3, cy], [cx - 3, cy]], 'orange');
  g.text(cx - 3, cy - 23, 'N', 'white');
  // a frame
  g.rect(0, 0, 280, 1, 'amber');
  g.rect(0, 119, 280, 1, 'amber');
  g.rect(0, 0, 1, 120, 'amber');
  g.rect(279, 0, 1, 120, 'amber');
};
