import type { InputEvent, PitchParams } from "./types";
import { LOGICAL_HEIGHT, LOGICAL_WIDTH, PALETTE } from "./types";
import { ANSWER_LABELS } from "./pitchContent";
import { answer, createInvestor, investorResult, moveMarker, stepInvestor, target } from "./investorLogic";
import { bust, frame, rect, text } from "./draw";
import type { Scene } from "./draw";

const SLOT_Y = 108;
const SLOT_H = 26;
const slotX = (i: number): number => 10 + i * 66;
const LANE_Y = [24, 46, 68];

const PATRONS = [
  { hair: PALETTE.white, face: PALETTE.amber, body: PALETTE.violet },
  { hair: PALETTE.black, face: PALETTE.orange, body: PALETTE.green },
  { hair: PALETTE.ice, face: PALETTE.amber, body: PALETTE.deepBlue },
  { hair: PALETTE.orange, face: PALETTE.amber, body: PALETTE.violet },
  { hair: PALETTE.white, face: PALETTE.orange, body: PALETTE.green },
  { hair: PALETTE.amber, face: PALETTE.orange, body: PALETTE.deepBlue },
];

export function createInvestorScene(params: PitchParams): Scene {
  const s = createInvestor(params);
  const calm = params.reducedMotion;

  const slotAt = (x: number, y: number): number => {
    if (y < SLOT_Y - 6 || y > SLOT_Y + SLOT_H + 10) return -1;
    for (let i = 0; i < 4; i++) if (x >= slotX(i) - 2 && x <= slotX(i) + 64) return i;
    return -1;
  };

  return {
    title: "THE PATRONS' TABLE",
    instructions: [
      "The patrons ask questions. Answer each one",
      "before it drifts off the left edge.",
      "LEFT / RIGHT: move between answers",
      "SPACE: give that answer (or tap a box)",
      "NUMBERS: customers, growth, money",
      "MARKET: size of it. TEAM: who you are.",
      "EDGE: why a rival cannot copy you.",
    ],
    update: (dt) => stepInvestor(s, dt),
    input(e: InputEvent) {
      if (e.type === "key") {
        if (e.key === "left") moveMarker(s, s.marker - 1);
        else if (e.key === "right") moveMarker(s, s.marker + 1);
        else if (e.key === "1" || e.key === "2" || e.key === "3" || e.key === "4") moveMarker(s, Number(e.key) - 1);
        else if (e.key === "action") answer(s);
      } else {
        const i = slotAt(e.x, e.y);
        if (i >= 0) {
          moveMarker(s, i);
          answer(s);
        } else answer(s);
      }
    },
    done: () => s.done,
    result: () => investorResult(s),
    draw(ctx) {
      rect(ctx, 0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT, PALETTE.black);

      // lamplit hall: frosted windows, a hanging lamp
      for (const wx of [14, 118, 222]) {
        frame(ctx, wx, 20, 44, 78, PALETTE.black, PALETTE.deepBlue);
        rect(ctx, wx + 21, 21, 2, 76, PALETTE.deepBlue);
      }
      if (params.conditions === "heavy" || params.conditions === "winter") {
        const n = params.conditions === "winter" ? 26 : 14;
        for (let i = 0; i < n; i++) {
          const fall = calm ? 0 : s.t * (12 + (i % 5) * 4);
          const sx = (i * 37) % LOGICAL_WIDTH;
          rect(ctx, sx, 20 + ((i * 29 + fall) % 78), 1, 1, PALETTE.white);
        }
      }
      rect(ctx, 138, 0, 1, 14, PALETTE.ice);
      rect(ctx, 134, 14, 9, 4, PALETTE.amber);

      // time bar and score
      const left = Math.max(0, 1 - s.t / s.seconds);
      text(ctx, "TIME", 4, 1, PALETTE.ice, 13);
      rect(ctx, 38, 5, 60, 6, PALETTE.deepBlue);
      rect(ctx, 38, 5, 60 * left, 6, PALETTE.amber);
      text(ctx, `GOOD ${s.right}`, 276, 1, PALETTE.green, 13, "right");
      text(ctx, `MISSED ${s.missed + s.wrong}`, 206, 1, PALETTE.orange, 13, "right", 80);

      // murmurs behind the questions
      for (const c of s.chatter) {
        frame(ctx, c.x, c.y, c.width, 14, PALETTE.deepBlue, PALETTE.ice);
        text(ctx, c.text, c.x + c.width / 2, c.y + 1, PALETTE.ice, 13, "center", c.width - 6);
      }

      // question banners
      const tgt = target(s);
      for (const b of s.banners) {
        const y = LANE_Y[b.q.lane];
        const live = b === tgt;
        frame(ctx, b.x, y, b.q.width, 18, b.q.subtle ? PALETTE.ice : PALETTE.white, live ? PALETTE.orange : PALETTE.black);
        rect(ctx, b.x + 6, y + 18, 5, 2, live ? PALETTE.orange : PALETTE.white);
        rect(ctx, b.x + 7, y + 20, 3, 2, live ? PALETTE.orange : PALETTE.white);
        text(ctx, b.q.text, b.x + b.q.width / 2, y + 3, PALETTE.black, 14, "center", b.q.width - 8);
      }

      // answer slots and marker
      for (let i = 0; i < 4; i++) {
        const on = s.marker === i;
        frame(ctx, slotX(i), SLOT_Y, 62, SLOT_H, on ? PALETTE.orange : PALETTE.deepBlue, on ? PALETTE.white : PALETTE.ice);
        text(ctx, ANSWER_LABELS[i], slotX(i) + 31, SLOT_Y + 7, on ? PALETTE.black : PALETTE.white, 17, "center", 56);
      }
      const mx = slotX(s.marker) + 31;
      rect(ctx, mx - 5, SLOT_Y + SLOT_H + 2, 11, 2, PALETTE.amber);
      rect(ctx, mx - 3, SLOT_Y + SLOT_H + 4, 7, 2, PALETTE.amber);
      rect(ctx, mx - 1, SLOT_Y + SLOT_H + 6, 3, 2, PALETTE.amber);

      // the table and the seated patrons
      PATRONS.forEach((p, i) => bust(ctx, 10 + i * 45, 142, 2, p.hair, p.face, p.body));
      rect(ctx, 0, 164, LOGICAL_WIDTH, 5, PALETTE.orange);
      rect(ctx, 0, 169, LOGICAL_WIDTH, 23, PALETTE.deepBlue);
      rect(ctx, 0, 169, LOGICAL_WIDTH, 1, PALETTE.amber);
      if (s.feedback.until > s.t && s.feedback.text) {
        const color = s.feedback.kind === "right" ? PALETTE.green : s.feedback.kind === "none" ? PALETTE.ice : PALETTE.orange;
        text(ctx, s.feedback.text, LOGICAL_WIDTH / 2, 174, color, 17, "center", 260);
      } else {
        text(ctx, "Arrows move  SPACE answers", LOGICAL_WIDTH / 2, 174, PALETTE.ice, 15, "center", 260);
      }
    },
  };
}
