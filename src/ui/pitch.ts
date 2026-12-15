/**
 * `launchPitch` for the screens. Until the real mini-games (src/ui/minigames/) are merged this is a simple stand-in:
 * a timing bar. A marker sweeps back and forth; press the action key (space, ENTER or a tap) when it sits in the
 * green zone. Fifteen seconds, up to eight presses. The merge replaces this file's body with
 * `export { launchPitch } from './minigames';`.
 */
import { LOGICAL_HEIGHT, LOGICAL_WIDTH, PALETTE } from './minigames/types';
import type { LaunchPitch, PitchResult } from './minigames/types';
import { TXT } from './text';

export const STAND_IN_SECONDS = 15;
export const STAND_IN_PRESSES = 8;

/** 0 (far outside the zone) to 1 (dead centre) for a press at `pos`, with the zone's `centre` and `half` width, all 0..1. */
export function scoreHit(pos: number, centre: number, half: number): number {
  const d = Math.abs(pos - centre);
  if (d <= half) return 1 - (d / half) * 0.4;
  return Math.max(0, 0.6 - (d - half) * 3);
}

/** Marker position 0..1 at time `t` seconds, sweeping back and forth with the given period. */
export function markerAt(t: number, period: number): number {
  const p = (t % period) / period;
  return p < 0.5 ? p * 2 : 2 - p * 2;
}

export const launchPitch: LaunchPitch = (ctx, input, params) =>
  new Promise<PitchResult>((resolve) => {
    const scores: number[] = [];
    let state = (params.seed >>> 0) || 1;
    const rnd = () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 4294967296;
    };
    const half = 0.1 + params.skill * 0.06 + params.product * 0.03;
    let centre = 0.25 + rnd() * 0.5;
    const period = params.reducedMotion ? 3.2 : 1.8;
    const t0 = performance.now();
    const left = { x: 20, w: LOGICAL_WIDTH - 40 };
    let raf = 0;
    let done = false;

    const finish = () => {
      if (done) return;
      done = true;
      off();
      cancelAnimationFrame(raf);
      const perf = scores.length === 0 ? 0 : scores.reduce((a, b) => a + b, 0) / Math.max(scores.length, STAND_IN_PRESSES * 0.5);
      resolve({ performance: Math.max(0, Math.min(1, perf)), summary: TXT.pitch.standIn.summary(scores.filter((s) => s >= 0.6).length, scores.length) });
    };

    const press = () => {
      const t = (performance.now() - t0) / 1000;
      scores.push(scoreHit(markerAt(t, period), centre, half));
      centre = 0.2 + rnd() * 0.6;
      if (scores.length >= STAND_IN_PRESSES) finish();
    };

    const off = input.subscribe((e) => {
      if (e.type === 'tap' || (e.type === 'key' && e.key === 'action')) press();
      else if (e.type === 'key' && e.key === 'back') finish();
    });

    const text = (s: string, x: number, y: number, c: string) => {
      ctx.fillStyle = c;
      ctx.font = '12px VT323, monospace';
      ctx.fillText(s, x, y);
    };

    const frame = () => {
      if (done) return;
      const t = (performance.now() - t0) / 1000;
      if (t >= STAND_IN_SECONDS) return finish();
      ctx.fillStyle = PALETTE.black;
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      text(TXT.pitch.standIn.title, 20, 24, PALETTE.amber);
      text(TXT.pitch.standIn.hint, 20, 40, PALETTE.white);
      text(TXT.pitch.standIn.time(Math.ceil(STAND_IN_SECONDS - t)), 20, 60, PALETTE.ice);
      text(TXT.pitch.standIn.presses(scores.length, STAND_IN_PRESSES), 160, 60, PALETTE.ice);
      const y = 96;
      ctx.fillStyle = PALETTE.deepBlue;
      ctx.fillRect(left.x, y, left.w, 16);
      ctx.fillStyle = PALETTE.green;
      ctx.fillRect(left.x + (centre - half) * left.w, y, half * 2 * left.w, 16);
      const m = markerAt(t, period);
      ctx.fillStyle = PALETTE.white;
      ctx.fillRect(Math.round(left.x + m * left.w) - 1, y - 6, 3, 28);
      const last = scores[scores.length - 1];
      if (last !== undefined) text(TXT.pitch.standIn.last(Math.round(last * 100)), 20, 140, last >= 0.6 ? PALETTE.green : PALETTE.orange);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
  });
