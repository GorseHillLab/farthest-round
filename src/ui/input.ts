/**
 * Input. Keyboard, taps and the on-screen buttons all become `Cmd`s. The screens read commands; the pitch
 * mini-games read the same stream through the narrower `InputSource` contract (keys and taps).
 */
import type { InputEvent, InputSource, Key } from './minigames/types';
import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from './minigames/types';

export type Cmd =
  | { type: 'digit'; n: number }
  | { type: 'up' }
  | { type: 'down' }
  | { type: 'left' }
  | { type: 'right' }
  | { type: 'enter' }
  | { type: 'space' }
  | { type: 'back' }
  /** Choose menu item `index` (0-based): the on-screen number buttons. */
  | { type: 'pick'; index: number }
  | { type: 'tap'; x: number; y: number };

/** Map a keyboard event's `key` to a command, or null if the game does not use it. */
export function keyToCmd(key: string): Cmd | null {
  switch (key) {
    case 'ArrowUp':
      return { type: 'up' };
    case 'ArrowDown':
      return { type: 'down' };
    case 'ArrowLeft':
      return { type: 'left' };
    case 'ArrowRight':
      return { type: 'right' };
    case 'Enter':
      return { type: 'enter' };
    case ' ':
    case 'Spacebar':
      return { type: 'space' };
    case 'Escape':
      return { type: 'back' };
  }
  if (/^[0-9]$/.test(key)) return { type: 'digit', n: Number(key) };
  return null;
}

/** What the mini-games hear for a command (they know nothing about menus). */
export function cmdToEvent(c: Cmd): InputEvent | null {
  switch (c.type) {
    case 'up':
    case 'down':
    case 'left':
    case 'right':
      return { type: 'key', key: c.type };
    case 'enter':
    case 'space':
      return { type: 'key', key: 'action' };
    case 'back':
      return { type: 'key', key: 'back' };
    case 'digit':
      return c.n >= 1 && c.n <= 5 ? { type: 'key', key: String(c.n) as Key } : null;
    case 'pick':
      return null;
    case 'tap':
      return { type: 'tap', x: c.x, y: c.y };
  }
}

/** CSS pixels on the page to logical canvas pixels (280 x 192); null if the canvas has no size. */
export function tapToLogical(clientX: number, clientY: number, r: { left: number; top: number; width: number; height: number }): { x: number; y: number } | null {
  if (r.width === 0 || r.height === 0) return null;
  return { x: ((clientX - r.left) * LOGICAL_WIDTH) / r.width, y: ((clientY - r.top) * LOGICAL_HEIGHT) / r.height };
}

type Listener<T> = (e: T) => void;

export class Input implements InputSource {
  private cmdListeners = new Set<Listener<Cmd>>();
  private eventListeners = new Set<Listener<InputEvent>>();

  /** Screens listen for commands. Returns an unsubscribe function. */
  onCommand(l: Listener<Cmd>): () => void {
    this.cmdListeners.add(l);
    return () => this.cmdListeners.delete(l);
  }

  /** The mini-game contract. */
  subscribe(l: Listener<InputEvent>): () => void {
    this.eventListeners.add(l);
    return () => this.eventListeners.delete(l);
  }

  /** Feed a command (from the keyboard, a button or a tap). */
  send(c: Cmd): void {
    for (const l of [...this.cmdListeners]) l(c);
    const e = cmdToEvent(c);
    if (e) for (const l of [...this.eventListeners]) l(e);
  }

  /** Listen to the keyboard on the page. Typing into a text box is left alone, except ENTER and ESC. */
  attachKeyboard(win: Window): () => void {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const cmd = keyToCmd(e.key);
      if (!cmd) return;
      const t = e.target as HTMLElement | null;
      const typing = t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement;
      if (typing && cmd.type !== 'enter' && cmd.type !== 'back') return;
      // A focused button handles ENTER and space itself by clicking.
      if (t instanceof HTMLButtonElement && (cmd.type === 'enter' || cmd.type === 'space')) return;
      e.preventDefault();
      this.send(cmd);
    };
    win.addEventListener('keydown', onKey);
    return () => win.removeEventListener('keydown', onKey);
  }

  /** Taps and clicks on the canvas become logical-pixel taps. */
  attachCanvas(canvas: HTMLCanvasElement): () => void {
    const onDown = (e: PointerEvent) => {
      const p = tapToLogical(e.clientX, e.clientY, canvas.getBoundingClientRect());
      if (p) this.send({ type: 'tap', ...p });
    };
    canvas.addEventListener('pointerdown', onDown);
    return () => canvas.removeEventListener('pointerdown', onDown);
  }
}
