/**
 * What the screens need from the outside world. The browser implements it with a canvas (`canvas-ui.ts`);
 * the tests implement it with a script (`tests/fake-ui.ts`). Screens never touch the DOM.
 */
import type { MenuItem, View } from './layout';
import type { PitchParams, PitchResult } from './minigames/types';

export interface MenuOptions {
  /** Item chosen by ESC (omit: ESC does nothing). */
  cancel?: number;
  /** Item highlighted at first. */
  initial?: number;
  /** Show the page at once, without the typewriter: the same screen drawn again after a change (a toggle list). */
  instant?: boolean;
}

export interface AskOptions {
  label: string;
  initial?: string;
  maxLength?: number;
  numeric?: boolean;
}

export interface UI {
  /** Show text and wait for ENTER (long text is split into pages). */
  pause(view: View): Promise<void>;
  /** Show text and a numbered menu; resolves with the chosen item's index. */
  menu(view: View, items: MenuItem[], opts?: MenuOptions): Promise<number>;
  /** Ask for a line of text (or a number). */
  ask(view: View, opts: AskOptions): Promise<string>;
  /** Hand the canvas to a pitch mini-game and wait for its result. */
  pitch(params: Omit<PitchParams, 'reducedMotion'>): Promise<PitchResult>;
  /** True when the player asked for less motion. */
  readonly reducedMotion: boolean;
}
