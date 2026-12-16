/**
 * The on-screen buttons (big, for phones) and the text box for names and numbers. Every button sends the same
 * commands the keyboard does. Button labels are drawn in the game's own pixel font (a little canvas in each
 * button), with the words also in the button's text for screen readers and scripts.
 */
import { GLYPH_H, GLYPH_W, glyph } from './font';
import type { Cmd, Input } from './input';
import { wrap } from './layout';
import { PALETTE } from './minigames/types';
import { TXT } from './text';

export type ControlSpec =
  | { kind: 'none' }
  | { kind: 'pause' }
  | { kind: 'menu'; labels: string[]; disabled: boolean[]; highlight: number; canCancel: boolean; columns?: 1 | 2 }
  | { kind: 'ask'; label: string; numeric: boolean; value: string; maxLength: number }
  | { kind: 'pad' };

/** Menus up to this long get one labelled button per item; longer ones get a number pad. */
export const WIDE_BUTTONS_MAX = 12;

/** CSS pixels per font pixel for button labels. */
const LABEL_PX = 1.5;

/** A label in the pixel font, wrapped to `cols` columns, as a crisp canvas. */
export function pixelLabel(text: string, cols: number, color: string): HTMLCanvasElement {
  const dpr = window.devicePixelRatio || 1;
  const k = Math.max(1, Math.round(LABEL_PX * dpr));
  const lines = wrap(text, Math.max(8, cols));
  const width = Math.max(...lines.map((l) => l.length)) * GLYPH_W - 1;
  const c = document.createElement('canvas');
  c.width = width * k;
  c.height = (lines.length * (GLYPH_H + 2) - 2) * k;
  c.style.width = `${c.width / dpr}px`;
  c.style.height = `${c.height / dpr}px`;
  c.setAttribute('aria-hidden', 'true');
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = color;
    lines.forEach((line, li) => {
      for (let n = 0; n < line.length; n++) {
        const g = glyph(line[n]);
        for (let r = 0; r < GLYPH_H; r++) {
          for (let b = 0; b < GLYPH_W; b++) if (g[r] & (1 << (GLYPH_W - 1 - b))) ctx.fillRect((n * GLYPH_W + b) * k, (li * (GLYPH_H + 2) + r) * k, k, k);
        }
      }
    });
  }
  return c;
}

export class Controls {
  /** Called whenever the text box changes. */
  onText: (value: string) => void = () => {};
  private entry: HTMLInputElement | null = null;
  private spec: ControlSpec = { kind: 'none' };

  constructor(
    private readonly root: HTMLElement,
    private readonly input: Input,
  ) {}

  /** Columns of label text that fit a button `share` of the panel wide. */
  private cols(share = 1): number {
    const w = this.root.clientWidth || 320;
    const dpr = window.devicePixelRatio || 1;
    const px = Math.max(1, Math.round(LABEL_PX * dpr)) / dpr;
    return Math.floor((w * share - (share < 1 ? 22 : 28)) / (GLYPH_W * px));
  }

  private button(label: string, cmd: Cmd, cls = '', opts: { aria?: string; cols?: number; color?: string; drawn?: string } = {}): HTMLButtonElement {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `btn ${cls}`.trim();
    const words = document.createElement('span');
    words.className = 'sr-only';
    words.textContent = label;
    b.append(pixelLabel(opts.drawn ?? label, opts.cols ?? this.cols(), opts.color ?? PALETTE.white), words);
    if (opts.aria) b.setAttribute('aria-label', opts.aria);
    // pointerdown would fire before focus; a click also works for keyboard activation
    b.addEventListener('click', () => this.input.send(cmd));
    return b;
  }

  /** Draw the buttons again (the panel changed size). */
  refit(): void {
    if (this.spec.kind !== 'ask') this.set(this.spec);
  }

  set(spec: ControlSpec): void {
    this.spec = spec;
    const keep = this.focusedButton();
    this.root.replaceChildren();
    this.entry = null;
    this.root.dataset.kind = spec.kind;
    switch (spec.kind) {
      case 'none':
        break;
      case 'pause':
        this.root.append(this.button(TXT.chrome.enterButton + ': ' + TXT.enter.replace('Press ENTER to ', ''), { type: 'enter' }, 'wide primary'));
        break;
      case 'menu':
        this.menu(spec);
        break;
      case 'ask':
        this.ask(spec);
        break;
      case 'pad':
        this.pad();
        break;
    }
    if (keep !== null && spec.kind !== 'ask') this.restoreFocus(keep);
  }

  /** Where keyboard focus sits among the buttons now (its place in the list), or null if it is not on one of them. */
  private focusedButton(): number | null {
    const at = document.activeElement;
    if (!(at instanceof HTMLButtonElement) || !this.root.contains(at)) return null;
    return Array.from(this.root.querySelectorAll('button')).indexOf(at);
  }

  /** The buttons were rebuilt: put focus back on the same place (or the first usable button if that one is gone), so it is never lost. */
  private restoreFocus(index: number): void {
    const all = Array.from(this.root.querySelectorAll('button'));
    const target = all[index]?.disabled === false ? all[index] : all.find((b) => !b.disabled);
    target?.focus();
  }

  private menu(spec: Extract<ControlSpec, { kind: 'menu' }>): void {
    const n = spec.labels.length;
    if (n <= WIDE_BUTTONS_MAX) {
      const two = spec.columns === 2 || (n > 6 && spec.labels.every((l) => l.length <= 18));
      const list = document.createElement('div');
      list.className = two ? 'choices two' : 'choices';
      spec.labels.forEach((label, i) => {
        // half-width buttons drop the number from the drawn label (it stays in the words) so short labels fit one line
        const b = this.button(`${i + 1}. ${label}`, { type: 'pick', index: i }, 'wide' + (i === spec.highlight ? ' on' : ''), {
          drawn: two ? label : undefined,
          cols: this.cols(two ? 0.5 : 1),
          color: spec.disabled[i] ? PALETTE.violet : PALETTE.white,
        });
        b.disabled = spec.disabled[i];
        b.dataset.choice = String(i + 1);
        if (i === spec.highlight) b.setAttribute('aria-current', 'true');
        list.append(b);
      });
      this.root.append(list);
    } else {
      const grid = document.createElement('div');
      grid.className = 'numpad';
      for (let i = 0; i < n; i++) {
        const b = this.button(String(i + 1), { type: 'pick', index: i }, 'num' + (i === spec.highlight ? ' on' : ''), { aria: `Choice ${i + 1}: ${spec.labels[i]}` });
        b.disabled = spec.disabled[i];
        b.dataset.choice = String(i + 1);
        if (i === spec.highlight) b.setAttribute('aria-current', 'true');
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
    label.htmlFor = 'entry-text';
    const words = document.createElement('span');
    words.className = 'sr-only';
    words.textContent = spec.label;
    label.append(pixelLabel(spec.label, this.cols(), PALETTE.ice), words);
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
    const goWords = document.createElement('span');
    goWords.className = 'sr-only';
    goWords.textContent = TXT.chrome.submit;
    go.append(pixelLabel(TXT.chrome.submit, 12, PALETTE.white), goWords);
    form.append(label, field, go);
    this.root.append(form);
    this.entry = field;
    field.focus();
  }

  private pad(): void {
    const pad = document.createElement('div');
    pad.className = 'dpad';
    const mk = (label: string, cmd: Cmd, cls: string, aria?: string) => pad.append(this.button(label, cmd, `pad ${cls}`, { aria, cols: 10 }));
    mk('↑', { type: 'up' }, 'up', 'Up');
    mk('←', { type: 'left' }, 'left', 'Left');
    mk('↓', { type: 'down' }, 'down', 'Down');
    mk('→', { type: 'right' }, 'right', 'Right');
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
