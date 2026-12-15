import type { InputEvent, PitchResult } from "./types";
import { PALETTE } from "./types";

export const FONT = '"VT323", monospace';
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
  ctx.font = `${size}px ${FONT}`;
  ctx.textBaseline = "top";
  ctx.textAlign = align;
  ctx.fillStyle = color;
  if (maxWidth) ctx.fillText(s, Math.round(x), Math.round(y), maxWidth);
  else ctx.fillText(s, Math.round(x), Math.round(y));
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
