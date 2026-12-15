import type { InputEvent, PitchParams } from "./types";
import { LOGICAL_WIDTH, PALETTE } from "./types";
import { RESPONSE_HINTS, RESPONSE_LABELS, ROLE_LABEL, ROLE_LONG } from "./pitchContent";
import type { Role } from "./pitchContent";
import { FAVOUR, GATE, createEnterprise, enterpriseResult, favourCount, hintsForAll, respond, select, selectResponse, stepEnterprise } from "./enterpriseLogic";
import { bust, frame, rect, text } from "./draw";
import type { Scene } from "./draw";

const COL = (i: number): number => 28 + i * 56;
const BTN_Y = 146;
const BTN_H = 28;
const btnX = (i: number): number => 10 + i * 90;

const LOOK: Record<Role, { hair: string; face: string; body: string }> = {
  champion: { hair: PALETTE.white, face: PALETTE.amber, body: PALETTE.green },
  buyer: { hair: PALETTE.ice, face: PALETTE.orange, body: PALETTE.amber },
  security: { hair: PALETTE.black, face: PALETTE.amber, body: PALETTE.deepBlue },
  legal: { hair: PALETTE.amber, face: PALETTE.orange, body: PALETTE.violet },
  procurement: { hair: PALETTE.orange, face: PALETTE.amber, body: PALETTE.ice },
};

export function createEnterpriseScene(params: PitchParams): Scene {
  const s = createEnterprise(params);
  const send = (): void => void respond(s, s.selected, s.response);

  return {
    title: "THE RIGHTS BUYERS",
    instructions: [
      "Win over a majority of the committee (3 of 5)",
      "before time runs out.",
      "1-5 or LEFT/RIGHT: pick a person (or tap)",
      "UP/DOWN: pick a reply. SPACE: send it.",
      "Each person asks for one kind of reply:",
      "SHOW a demo, COUNT the figures, PROMISE terms.",
      "Some only listen once another is won.",
    ],
    update: (dt) => stepEnterprise(s, dt),
    input(e: InputEvent) {
      if (e.type === "key") {
        const k = e.key;
        if (k === "left") select(s, s.selected - 1);
        else if (k === "right") select(s, s.selected + 1);
        else if (k === "up") selectResponse(s, s.response - 1);
        else if (k === "down") selectResponse(s, s.response + 1);
        else if (k === "1" || k === "2" || k === "3" || k === "4" || k === "5") select(s, Number(k) - 1);
        else if (k === "action") send();
      } else {
        if (e.y >= BTN_Y - 2) {
          for (let i = 0; i < 3; i++) {
            if (e.x >= btnX(i) - 2 && e.x <= btnX(i) + 88) {
              selectResponse(s, i);
              send();
            }
          }
        } else {
          for (let i = 0; i < 5; i++) if (e.y < 104 && Math.abs(e.x - COL(i)) < 28) select(s, i);
        }
      }
    },
    done: () => s.done,
    result: () => enterpriseResult(s),
    draw(ctx) {
      rect(ctx, 0, 0, LOGICAL_WIDTH, 192, PALETTE.black);
      // the hall: a rail under the header
      rect(ctx, 0, 14, LOGICAL_WIDTH, 2, PALETTE.deepBlue);

      const left = Math.max(0, 1 - s.t / s.seconds);
      text(ctx, "TIME", 4, 1, PALETTE.ice, 13);
      rect(ctx, 38, 5, 60, 6, PALETTE.deepBlue);
      rect(ctx, 38, 5, 60 * left, 6, PALETTE.amber);
      text(ctx, `FAVOUR ${favourCount(s)} OF 5 (NEED 3)`, 276, 1, PALETTE.green, 13, "right", 170);

      const all = hintsForAll(s);
      s.people.forEach((p, i) => {
        const cx = COL(i);
        const sel = i === s.selected;
        const react = s.reaction && s.reaction.person === i && s.reaction.until > s.t ? s.reaction.kind : null;
        if (sel) frame(ctx, cx - 27, 18, 54, 85, PALETTE.black, PALETTE.white);
        text(ctx, ROLE_LABEL[p.role], cx, 20, sel ? PALETTE.white : PALETTE.ice, 13, "center", 50);
        const look = LOOK[p.role];
        const mouth = react === "pleased" || p.mood >= FAVOUR ? PALETTE.green : react === "annoyed" ? PALETTE.orange : PALETTE.black;
        bust(ctx, cx - 18, 33, 3, look.hair, look.face, look.body, mouth);
        if (!p.unlocked) for (let y = 33; y < 66; y += 2) rect(ctx, cx - 18, y, 36, 1, PALETTE.black); // dimmed: not listening
        // mood bar with a tick at the favour line
        const color = p.mood >= FAVOUR ? PALETTE.green : p.mood >= 35 ? PALETTE.amber : PALETTE.orange;
        rect(ctx, cx - 22, 68, 44, 7, PALETTE.white);
        rect(ctx, cx - 21, 69, 42, 5, PALETTE.deepBlue);
        rect(ctx, cx - 21, 69, 42 * (p.mood / 100), 5, color);
        rect(ctx, cx - 21 + Math.round(42 * (FAVOUR / 100)), 67, 1, 9, PALETTE.white);
        if (!p.unlocked) {
          const gate = GATE[p.role]!;
          text(ctx, "waits for", cx, 76, PALETTE.ice, 13, "center", 50);
          text(ctx, ROLE_LABEL[gate].toLowerCase(), cx, 85, PALETTE.ice, 13, "center", 50);
        } else if (p.mood >= FAVOUR) {
          text(ctx, "IN FAVOUR", cx, 78, PALETTE.green, 14, "center", 50);
        } else if (all || sel) {
          text(ctx, "wants", cx, 76, PALETTE.ice, 13, "center", 50);
          text(ctx, RESPONSE_LABELS[p.wants], cx, 85, PALETTE.amber, 15, "center", 50);
        } else {
          text(ctx, "?", cx, 80, PALETTE.ice, 15, "center");
        }
      });

      // the conference table
      rect(ctx, 0, 104, LOGICAL_WIDTH, 6, PALETTE.orange);
      rect(ctx, 0, 110, LOGICAL_WIDTH, 14, PALETTE.deepBlue);
      rect(ctx, 0, 110, LOGICAL_WIDTH, 1, PALETTE.amber);

      // what just happened
      const who = ROLE_LONG[s.people[s.reaction?.person ?? s.selected].role];
      let msg = `${ROLE_LONG[s.people[s.selected].role]} is listening. Choose a reply.`;
      let msgColor: string = PALETTE.ice;
      if (!s.people[s.selected].unlocked) msg = `${ROLE_LONG[s.people[s.selected].role]} only listens after ${ROLE_LABEL[GATE[s.people[s.selected].role]!].toLowerCase()} is won.`;
      if (s.reaction && s.reaction.until > s.t) {
        if (s.reaction.kind === "pleased") [msg, msgColor] = [`${who} nods. A good reply!`, PALETTE.green];
        else if (s.reaction.kind === "annoyed") [msg, msgColor] = [`${who} frowns. Wrong reply.`, PALETTE.orange];
        else [msg, msgColor] = [`${who} is not listening yet.`, PALETTE.amber];
      }
      text(ctx, msg, LOGICAL_WIDTH / 2, 128, msgColor, 16, "center", 264);

      // reply buttons
      for (let i = 0; i < 3; i++) {
        const on = s.response === i;
        frame(ctx, btnX(i), BTN_Y, 86, BTN_H, on ? PALETTE.orange : PALETTE.deepBlue, on ? PALETTE.white : PALETTE.ice);
        text(ctx, RESPONSE_LABELS[i], btnX(i) + 43, BTN_Y + 1, on ? PALETTE.black : PALETTE.white, 15, "center", 80);
        text(ctx, RESPONSE_HINTS[i], btnX(i) + 43, BTN_Y + 15, on ? PALETTE.black : PALETTE.ice, 12, "center", 80);
      }
      text(ctx, "1-5 person   UP/DOWN reply   SPACE send", LOGICAL_WIDTH / 2, 179, PALETTE.ice, 13, "center", 264);
    },
  };
}
