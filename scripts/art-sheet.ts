/**
 * Draw the font sheet, every picture and a set of sample screens to PNG files without a browser (the drawing code is
 * pure), for checking the art quickly:
 *
 *     npx tsx scripts/art-sheet.ts /tmp/art [scale] [t]
 *
 * Writes font.png, one PNG per scene (280 x 120), and screens/*.png. `t` is the animation clock in seconds.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { SCENES, drawArt } from '../src/ui/art';
import { Gfx, Pixels } from '../src/ui/art/gfx';
import { FONT_CHARS } from '../src/ui/font';

const out = process.argv[2] ?? '/tmp/art';
const scale = Number(process.argv[3] ?? 3);
const t = Number(process.argv[4] ?? 0);
mkdirSync(out, { recursive: true });

const CRC = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(b: Buffer): number {
  let c = 0xffffffff;
  for (const x of b) c = CRC[(c ^ x) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}

export function png(p: Pixels, s = scale): Buffer {
  const rgba = new Uint8ClampedArray(p.w * p.h * 4);
  p.toRGBA(rgba);
  const W = p.w * s;
  const H = p.h * s;
  const raw = Buffer.alloc((W * 3 + 1) * H);
  for (let y = 0; y < H; y++) {
    raw[y * (W * 3 + 1)] = 0;
    for (let x = 0; x < W; x++) {
      const i = ((Math.floor(y / s) * p.w + Math.floor(x / s)) * 4) | 0;
      const o = y * (W * 3 + 1) + 1 + x * 3;
      raw[o] = rgba[i];
      raw[o + 1] = rgba[i + 1];
      raw[o + 2] = rgba[i + 2];
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

// font sheet: every glyph, then a pangram in two sizes
{
  const p = new Pixels(280, 96);
  const g = new Gfx(p);
  g.rect(0, 0, 280, 96, 'black');
  FONT_CHARS.forEach((ch, i) => g.text((i % 40) * 7, Math.floor(i / 40) * 9, ch, 'white'));
  g.text(0, 34, 'The quick brown fox jumps over the lazy', 'white');
  g.text(0, 43, 'dog. WHAT IS YOUR CHOICE? 1,234,567.89%', 'amber');
  g.text(0, 52, 'Half rations: burn $6,400 a week (lean)', 'ice');
  g.rect(0, 62, 280, 10, 'white');
  g.text(0, 63, '     Next stop: Discovery Hut, 12 pts', 'black');
  g.text(0, 74, 'Mmm Www Quiz jog gypsy Kayak 0O 1lI', 'white', 2);
  writeFileSync(`${out}/font.png`, png(p));
}

for (const key of Object.keys(SCENES)) {
  const strip = key.startsWith('strip-');
  const p = new Pixels(280, strip ? 48 : 120);
  drawArt(new Gfx(p, 0, 0, 280, p.h, t), { key, rows: strip ? 6 : undefined, progress: 0.4, marks: [{ at: 0.1, done: true }, { at: 0.3, done: true }, { at: 0.6, done: false }] });
  writeFileSync(`${out}/${key}.png`, png(p));
}
// a contact sheet: the full pictures two across, then the strips
{
  const keys = Object.keys(SCENES).filter((k) => !k.startsWith('strip-'));
  const strips = Object.keys(SCENES).filter((k) => k.startsWith('strip-'));
  const only = process.argv[5]?.split(',');
  const pick = only ? keys.filter((k) => only.includes(k)) : keys;
  const rows = Math.ceil(pick.length / 2);
  const sh = new Pixels(566, rows * 124 + Math.ceil(strips.length / 2) * 52 + 4);
  const g = new Gfx(sh);
  g.rect(0, 0, sh.w, sh.h, 'deepBlue');
  pick.forEach((key, i) => drawArt(new Gfx(sh, 2 + (i % 2) * 282, 2 + Math.floor(i / 2) * 124, 280, 120, t), { key, progress: 0.4, marks: [{ at: 0.1, done: true }, { at: 0.6, done: false }] }));
  strips.forEach((key, i) => drawArt(new Gfx(sh, 2 + (i % 2) * 282, 2 + rows * 124 + Math.floor(i / 2) * 52, 280, 48, t), { key, rows: 6 }));
  writeFileSync(`${out}/sheet.png`, png(sh, 2));
}
console.log(`wrote ${Object.keys(SCENES).length + 1} files to ${out}`);
