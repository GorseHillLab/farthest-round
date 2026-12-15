import type { InputEvent, PitchResult } from "./types";
import { PALETTE } from "./types";
import { GLYPH_H, GLYPH_W, glyph } from "../font";

type Color = string;

/** What each mini-game gives the shared runner in index.ts. */
export interface Scene {
  title: string;
  instructions: string[];
  update(dt: number): void;
  input(e: InputEvent): void;
  draw(ctx: CanvasRenderingContext2D): void;
  done(): boolean;
  result(): PitchResult;
}

export function rect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: Color): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function frame(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill: Color, border: Color): void {
  rect(ctx, x, y, w, h, border);
  rect(ctx, x + 1, y + 1, w - 2, h - 2, fill);
}

/**
 * Text in the game's own pixel font (see `src/ui/font.ts`), drawn as squares so it stays crisp. `size` picks the
 * scale: 20 and up is double size. Text wider than `maxWidth` is drawn condensed, then trimmed to fit.
 */
export function text(
  ctx: CanvasRenderingContext2D,
  s: string,
  x: number,
  y: number,
  color: Color,
  size = 14,
  align: CanvasTextAlign = "left",
  maxWidth?: number,
): void {
  let scale = size >= 20 ? 2 : 1;
  let adv = GLYPH_W * scale;
  if (maxWidth && s.length * adv > maxWidth && scale > 1) {
    scale = 1;
    adv = GLYPH_W;
  }
  if (maxWidth && s.length * adv > maxWidth) adv = GLYPH_W - 1;
  if (maxWidth && s.length * adv > maxWidth) s = s.slice(0, Math.max(1, Math.floor(maxWidth / adv)));
  const width = s.length * adv - (adv - (GLYPH_W - 1) * scale);
  let x0 = Math.round(x);
  if (align === "center") x0 = Math.round(x - width / 2);
  else if (align === "right" || align === "end") x0 = Math.round(x - width);
  const y0 = Math.round(y) + (size >= 15 && scale === 1 ? 2 : 1);
  ctx.fillStyle = color;
  for (let n = 0; n < s.length; n++) {
    const g = glyph(s[n]);
    for (let r = 0; r < GLYPH_H; r++) {
      const bits = g[r];
      if (!bits) continue;
      for (let b = 0; b < GLYPH_W; b++) if (bits & (1 << (GLYPH_W - 1 - b))) ctx.fillRect(x0 + n * adv + b * scale, y0 + r * scale, scale, scale);
    }
  }
}

/** Draw a palette-indexed map: each character looks up a colour; "." is empty. */
export function sprite(ctx: CanvasRenderingContext2D, rows: readonly string[], map: Record<string, Color>, x: number, y: number, scale: number): void {
  rows.forEach((row, ry) => {
    for (let rx = 0; rx < row.length; rx++) {
      const c = map[row[rx]];
      if (c) rect(ctx, x + rx * scale, y + ry * scale, scale, scale, c);
    }
  });
}

/** A seated person, shoulders up. h hair, f face, e eye, m mouth, b body. */
export const BUST = [
  "...hhhhhh...",
  "..hhhhhhhh..",
  "..hffffffh..",
  "..ffeffeff..",
  "..ffffffff..",
  "..fffmmfff..",
  "...ffffff...",
  "..bbbbbbbb..",
  ".bbbbbbbbbb.",
  "bbbbbbbbbbbb",
  "bbbbbbbbbbbb",
] as const;

export function bust(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, hair: Color, face: Color, body: Color, mouth: Color = PALETTE.black): void {
  sprite(ctx, BUST, { h: hair, f: face, e: PALETTE.black, m: mouth, b: body }, x, y, scale);
}

export function backdrop(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  rect(ctx, 0, 0, w, h, PALETTE.black);
}

export function centerCard(ctx: CanvasRenderingContext2D, w: number, h: number, title: string, lines: string[], footer: string): void {
  backdrop(ctx, w, h);
  frame(ctx, 10, 10, w - 20, h - 20, PALETTE.black, PALETTE.ice);
  rect(ctx, 14, 14, w - 28, 22, PALETTE.deepBlue);
  text(ctx, title, w / 2, 17, PALETTE.white, 20, "center", w - 40);
  lines.forEach((line, i) => text(ctx, line, 24, 46 + i * 15, PALETTE.white, 14, "left", w - 48));
  text(ctx, footer, w / 2, h - 34, PALETTE.amber, 17, "center", w - 40);
}
