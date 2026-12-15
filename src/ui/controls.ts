/**
 * The on-screen buttons under the picture (large, for phones) and the text box for names and numbers.
 * Every button sends the same commands the keyboard does.
 */
import type { Cmd, Input } from './input';
import { TXT } from './text';

export type ControlSpec =
  | { kind: 'none' }
  | { kind: 'pause' }
  | { kind: 'menu'; labels: string[]; disabled: boolean[]; highlight: number; canCancel: boolean }
  | { kind: 'ask'; label: string; numeric: boolean; value: string; maxLength: number }
  | { kind: 'pad' };

/** Menus up to this long get one wide button per item; longer ones get a number pad. */
export const WIDE_BUTTONS_MAX = 6;

export class Controls {
  /** Called whenever the text box changes. */
  onText: (value: string) => void = () => {};
  private entry: HTMLInputElement | null = null;

  constructor(
    private readonly root: HTMLElement,
    private readonly input: Input,
  ) {}

  private button(label: string, cmd: Cmd, cls = '', aria?: string): HTMLButtonElement {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `btn ${cls}`.trim();
    b.textContent = label;
    if (aria) b.setAttribute('aria-label', aria);
    // pointerdown would fire before focus; a click also works for keyboard activation
    b.addEventListener('click', () => this.input.send(cmd));
    return b;
  }

  set(spec: ControlSpec): void {
    this.root.replaceChildren();
    this.entry = null;
    this.root.dataset.kind = spec.kind;
    switch (spec.kind) {
      case 'none':
        return;
      case 'pause':
        this.root.append(this.button(TXT.chrome.enterButton + ': ' + TXT.enter.replace('Press ENTER to ', ''), { type: 'enter' }, 'wide primary'));
        return;
      case 'menu':
        this.menu(spec);
        return;
      case 'ask':
        this.ask(spec);
        return;
      case 'pad':
        this.pad();
        return;
    }
  }

  private menu(spec: Extract<ControlSpec, { kind: 'menu' }>): void {
    const n = spec.labels.length;
    if (n <= WIDE_BUTTONS_MAX) {
      spec.labels.forEach((label, i) => {
        const b = this.button(`${i + 1}. ${label}`, { type: 'pick', index: i }, 'wide' + (i === spec.highlight ? ' on' : ''));
        b.disabled = spec.disabled[i];
        b.dataset.choice = String(i + 1);
        this.root.append(b);
      });
    } else {
      const grid = document.createElement('div');
      grid.className = 'numpad';
      for (let i = 0; i < n; i++) {
        const b = this.button(String(i + 1), { type: 'pick', index: i }, 'num' + (i === spec.highlight ? ' on' : ''), `Choice ${i + 1}: ${spec.labels[i]}`);
        b.disabled = spec.disabled[i];
        b.dataset.choice = String(i + 1);
        grid.append(b);
      }
      this.root.append(grid);
      const row = document.createElement('div');
      row.className = 'row';
      row.append(this.button('Up', { type: 'up' }, 'nav'), this.button('Down', { type: 'down' }, 'nav'), this.button(TXT.chrome.enterButton, { type: 'enter' }, 'nav primary'));
      this.root.append(row);
    }
    if (spec.canCancel) this.root.append(this.button(TXT.chrome.backButton + ': ' + TXT.back, { type: 'back' }, 'wide quiet'));
  }

  private ask(spec: Extract<ControlSpec, { kind: 'ask' }>): void {
    const form = document.createElement('form');
    form.className = 'entry';
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      this.input.send({ type: 'enter' });
    });
    const label = document.createElement('label');
    label.textContent = spec.label;
    label.htmlFor = 'entry-text';
    const field = document.createElement('input');
    field.id = 'entry-text';
    field.type = 'text';
    field.autocomplete = 'off';
    field.spellcheck = false;
    field.maxLength = spec.maxLength;
    field.value = spec.value;
    if (spec.numeric) field.inputMode = 'numeric';
    field.addEventListener('input', () => this.onText(field.value));
    const go = document.createElement('button');
    go.type = 'submit';
    go.className = 'btn primary';
    go.textContent = TXT.chrome.submit;
    form.append(label, field, go);
    this.root.append(form);
    this.entry = field;
    field.focus();
  }

  private pad(): void {
    const pad = document.createElement('div');
    pad.className = 'dpad';
    const mk = (label: string, cmd: Cmd, cls: string) => {
      const b = this.button(label, cmd, `pad ${cls}`);
      pad.append(b);
    };
    mk('^', { type: 'up' }, 'up');
    mk('<', { type: 'left' }, 'left');
    mk('v', { type: 'down' }, 'down');
    mk('>', { type: 'right' }, 'right');
    mk(TXT.chrome.actionButton, { type: 'space' }, 'act');
    this.root.append(pad);
  }

  get text(): string {
    return this.entry?.value ?? '';
  }

  /** Put the text box back in focus (after a tap elsewhere). */
  focusEntry(): void {
    this.entry?.focus();
  }
}
