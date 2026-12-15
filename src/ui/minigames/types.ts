/**
 * The contract between the screens and the two pitch mini-games. The screens call `launchPitch`; the engine's
 * `resolvePitch(state, kind, performance)` turns the returned performance into money or a contract.
 * Mini-games draw on a canvas context they are given and read input only through `InputSource`, so they know
 * nothing about the rest of the UI. Each runs 30 to 45 seconds.
 */

/** Which pitch: investors (the patrons) or enterprise clients (the rights buyers). */
export type PitchKind = "investor" | "enterprise";

export type SeaConditions = "open" | "steady" | "heavy" | "winter";

export interface PitchParams {
  kind: PitchKind;
  /** The relevant team skill (Sales for enterprise, Finance and Operations plus Sales for investors), 0 to 1. */
  skill: number;
  /** Product quality, 0 to 1. */
  product: number;
  /** Traction so far, 0 to 1. */
  traction: number;
  /** Market weather in expedition words. */
  conditions: SeaConditions;
  /** Seconds available, 30 to 45. */
  seconds: number;
  /** Seed for any randomness in the mini-game (questions, order, moods): same seed, same round. */
  seed: number;
  /** True when the player asked for less motion: no flashing, slower or paused animation. */
  reducedMotion: boolean;
}

export interface PitchResult {
  /** 0 (a fumble) to 1 (flawless). The engine combines it with skills, product, traction, weather and capacity. */
  performance: number;
  /** One short plain line for the log, for example "Eight of ten questions answered well". */
  summary: string;
}

export type Key = "left" | "right" | "up" | "down" | "action" | "back" | "1" | "2" | "3" | "4" | "5";

export type InputEvent =
  | { type: "key"; key: Key }
  | { type: "tap"; x: number; y: number }; // canvas pixel coordinates

/** The screens give the mini-games keyboard keys and taps through this one door. */
export interface InputSource {
  subscribe(listener: (e: InputEvent) => void): () => void; // returns an unsubscribe function
}

/** Logical canvas size every mini-game draws into (the screens scale it up with crisp pixels). */
export const LOGICAL_WIDTH = 280;
export const LOGICAL_HEIGHT = 192;

/** The shared 8-colour palette (Apple II style, with ice blue for the polar theme). */
export const PALETTE = {
  black: "#000000",
  white: "#ffffff",
  ice: "#9fe3ff",
  deepBlue: "#1d3fbf",
  green: "#2fd23f",
  violet: "#b04cff",
  orange: "#ff8a1f",
  amber: "#ffc93c",
} as const;

export type LaunchPitch = (
  ctx: CanvasRenderingContext2D,
  input: InputSource,
  params: PitchParams,
) => Promise<PitchResult>;
