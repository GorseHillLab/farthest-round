/** Picks and draws pictures. Landmarks name a picture by a free key; we map the keys we know, then fall back by stop kind. */
import type { StopKind, Weather } from '../../engine/types';
import { ART_ROWS } from '../layout';
import type { ArtSpec } from '../layout';
import { LOGICAL_WIDTH } from '../minigames/types';
import { Gfx, hash } from './gfx';
import { GALLERY, SCENES } from './scenes';

export { GALLERY, SCENES };

/** Picture keys used by landmark content so far, and the scene each gets. Unknown keys fall back by kind. */
export const KNOWN: Record<string, string> = {
  'kitchen-table': 'home-port',
  home: 'home-port',
  'home-port': 'home-port',
  incorporation: 'lecture-hall',
  coworking: 'whaling-station',
  'prototype-ridge': 'hut',
  'first-user': 'hut',
  accelerator: 'dinner-hall',
  launch: 'quay',
  'first-customer': 'sledge',
  'seed-round': 'dinner-hall',
  gulch: 'beset-night',
  conference: 'lecture-hall',
  'pivot-pass': 'signpost',
  'series-a': 'quay',
  desert: 'penguins',
  valley: 'beset-night',
  canyon: 'pack-ice',
  acquisition: 'quay',
  plateau: 'sledge',
  bridge: 'signpost',
  'ipo-road': 'ship-sail',
  exit: 'flag',
  'new-market': 'penguins',
  flag: 'flag',
  hut: 'hut',
  lifeboat: 'lifeboat',
  penguins: 'penguins',
  sledge: 'sledge',
  'whaling-station': 'whaling-station',
  'dinner-hall': 'dinner-hall',
  'lecture-hall': 'lecture-hall',
  quay: 'quay',
  'river-preseed': 'floes',
  'river-compliance': 'floes',
  'river-down-round': 'floes',
  'river-rewrite': 'pack-ice',
};

const BY_KIND: Record<StopKind, string> = {
  start: 'home-port',
  milestone: 'ship-sail',
  river: 'floes',
  'fort-accelerator': 'dinner-hall',
  'fort-coworking': 'whaling-station',
  'fort-conference': 'lecture-hall',
  fork: 'signpost',
  end: 'flag',
};

/** True if a landmark's picture key names a scene directly or through the table above (not just a fallback). */
export const pictureKnown = (key: string): boolean => key in SCENES || key in KNOWN;

/** The scene key for a landmark picture key and kind. */
export function artKeyFor(picture: string | undefined, kind: StopKind): string {
  if (picture && SCENES[picture]) return picture;
  if (picture && KNOWN[picture]) return KNOWN[picture];
  if (picture?.startsWith('river')) return picture.includes('rewrite') ? 'pack-ice' : 'floes';
  if (kind === 'milestone' && picture) {
    const pool = ['ship-sail', 'hut', 'sledge', 'penguins', 'pack-ice', 'beset-night', 'lifeboat'];
    let n = 0;
    for (const ch of picture) n = (n * 31 + ch.charCodeAt(0)) | 0;
    return pool[Math.floor(hash(n) * pool.length)];
  }
  return BY_KIND[kind] ?? 'ship-sail';
}

/** The narrow banner for the weekly menu. */
export function stripKey(weather: Weather): string {
  return weather === 'bull-run' ? 'strip-open' : weather === 'steady' ? 'strip-steady' : weather === 'rough' ? 'strip-heavy' : 'strip-winter';
}

/** The big picture for a state of the sea. */
export function weatherScene(weather: Weather): string {
  return weather === 'bull-run' ? 'ship-sail' : weather === 'steady' ? 'ship-sail' : weather === 'rough' ? 'pack-ice' : 'beset-night';
}

/** Draw a picture at the top of the canvas (logical coordinates). */
export function drawArt(ctx: CanvasRenderingContext2D, spec: ArtSpec): void {
  const rows = spec.rows ?? ART_ROWS;
  const h = rows * 8;
  const scene = SCENES[spec.key] ?? SCENES['ship-sail'];
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, LOGICAL_WIDTH, h);
  ctx.clip();
  scene(new Gfx(ctx, LOGICAL_WIDTH, h), spec);
  ctx.restore();
}
