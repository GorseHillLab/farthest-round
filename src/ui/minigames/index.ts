import type { LaunchPitch, PitchResult } from "./types";
import { LOGICAL_HEIGHT, LOGICAL_WIDTH, PALETTE } from "./types";
import { centerCard, rect, text } from "./draw";
import type { Scene } from "./draw";
import { createInvestorScene } from "./investorPitch";
import { createEnterpriseScene } from "./enterpriseCall";

export type { LaunchPitch, PitchParams, PitchResult, PitchKind } from "./types";

type Phase = "intro" | "play" | "result";

/** Runs one mini-game: instruction card, play, result card. Resolves when the player dismisses the result. */
export const launchPitch: LaunchPitch = (ctx, input, params) =>
  new Promise<PitchResult>((resolve) => {
    const scene: Scene = params.kind === "investor" ? createInvestorScene(params) : createEnterpriseScene(params);
    ctx.imageSmoothingEnabled = false;
    let phase: Phase = "intro";
    let result: PitchResult | null = null;
    let last = performance.now();
    let handle = 0;
    let stopped = false;

    const unsubscribe = input.subscribe((e) => {
      const go = e.type === "tap" || e.key === "action";
      if (phase === "intro") {
        if (go) {
          phase = "play";
          last = performance.now();
        }
      } else if (phase === "play") scene.input(e);
      else if (go && result && !stopped) {
        stopped = true;
        unsubscribe();
        cancelAnimationFrame(handle);
        resolve(result);
      }
    });

    const frame = (now: number): void => {
      if (stopped) return;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (phase === "play") {
        scene.update(dt);
        if (scene.done()) {
          result = scene.result();
          phase = "result";
        }
      }
      if (phase === "intro") {
        centerCard(ctx, LOGICAL_WIDTH, LOGICAL_HEIGHT, scene.title, scene.instructions, "Press SPACE or tap to start");
      } else if (phase === "play") {
        scene.draw(ctx);
      } else if (result) {
        drawResult(ctx, result);
      }
      handle = requestAnimationFrame(frame);
    };
    handle = requestAnimationFrame(frame);
  });

function drawResult(ctx: CanvasRenderingContext2D, r: PitchResult): void {
  centerCard(ctx, LOGICAL_WIDTH, LOGICAL_HEIGHT, "THE PITCH IS OVER", [], "Press SPACE or tap to go on");
  const rating = r.performance >= 0.8 ? "A STRONG PITCH" : r.performance >= 0.5 ? "A FAIR PITCH" : r.performance >= 0.25 ? "A SHAKY PITCH" : "A FUMBLE";
  text(ctx, rating, LOGICAL_WIDTH / 2, 50, PALETTE.white, 22, "center", 240);
  rect(ctx, 40, 82, 200, 12, PALETTE.white);
  rect(ctx, 41, 83, 198, 10, PALETTE.deepBlue);
  rect(ctx, 41, 83, 198 * r.performance, 10, r.performance >= 0.5 ? PALETTE.green : PALETTE.orange);
  text(ctx, `${Math.round(r.performance * 100)} OUT OF 100`, LOGICAL_WIDTH / 2, 100, PALETTE.amber, 17, "center", 240);
  text(ctx, r.summary, LOGICAL_WIDTH / 2, 126, PALETTE.ice, 15, "center", 244);
}
