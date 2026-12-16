/** The browser implementation of `UI`: canvas, on-screen buttons, text box and a hidden live region for screen readers. */
import { playSfx } from '../audio/manager';
import type { Controls, ControlSpec } from './controls';
import type { Cmd, Input } from './input';
import { choiceAnnouncement, pageCapacity, paginate, plainText, windowRows } from './layout';
import type { MenuItem, Page, Seg, View } from './layout';
import { MenuModel } from './menu';
import type { AskOptions, MenuOptions, UI } from './ui';
import type { LaunchPitch, PitchParams, PitchResult } from './minigames/types';
import type { Renderer } from './renderer';
import { TXT } from './text';

/** How long a typed digit waits for a second digit in menus of ten or more items. */
export const DIGIT_COMMIT_MS = 700;
/** A short pause after a mini-game, while nobody listens, so the last key presses are not read as menu choices. */
export const PITCH_COOLDOWN_MS = 800;

export class CanvasUI implements UI {
  readonly reducedMotion: boolean;

  constructor(
    private readonly renderer: Renderer,
    private readonly controls: Controls,
    private readonly input: Input,
    private readonly live: HTMLElement,
    private readonly choiceLive: HTMLElement | null,
    private readonly launch: LaunchPitch,
    reducedMotion: boolean,
  ) {
    this.reducedMotion = reducedMotion;
  }

  private announce(view: View, items: MenuItem[] = []): void {
    this.live.textContent = plainText(view, items);
    if (this.choiceLive) this.choiceLive.textContent = '';
  }

  private lastPage: Page | null = null;

  private draw(view: View, page: Page, prompt: Seg[], highlight?: number, cursor = false): void {
    const rows = windowRows(page, pageCapacity(view, page), highlight ?? -1);
    const fresh = page !== this.lastPage;
    this.lastPage = page;
    this.renderer.show({ view, page, rows, highlight, prompt, cursor }, fresh);
  }

  /**
   * Wait for a command that satisfies `pick`; resolves with its result. While the typewriter is running, ENTER,
   * space or a tap only finish it; any other key finishes it and then counts.
   */
  private wait<T>(pick: (c: Cmd) => T | undefined): Promise<T> {
    return new Promise((resolve) => {
      const off = this.input.onCommand((c) => {
        if (this.renderer.revealing()) {
          this.renderer.finishReveal();
          if (c.type === 'enter' || c.type === 'space' || c.type === 'tap') return;
        }
        const r = pick(c);
        if (r !== undefined) {
          off();
          resolve(r);
        }
      });
    });
  }

  private async showPages(view: View, pages: Page[]): Promise<void> {
    for (const page of pages) {
      this.draw(view, page, [{ t: TXT.enter, c: 'ice' }]);
      this.controls.set({ kind: 'pause' });
      await this.wait((c) => (c.type === 'enter' || c.type === 'space' || c.type === 'tap' ? true : undefined));
    }
  }

  async pause(view: View): Promise<void> {
    this.announce(view);
    await this.showPages(view, paginate(view));
  }

  async menu(view: View, items: MenuItem[], opts: MenuOptions = {}): Promise<number> {
    this.announce(view, items);
    const pages = paginate(view, items);
    await this.showPages(view, pages.slice(0, -1));
    const page = pages[pages.length - 1];
    const model = new MenuModel(items.length, items.map((i) => !!i.disabled), opts.initial);
    const spec = (): ControlSpec => ({
      kind: 'menu',
      labels: items.map((i) => i.label),
      disabled: items.map((i) => !!i.disabled),
      highlight: model.index,
      canCancel: opts.cancel !== undefined,
      columns: view.columns,
    });
    let announced = model.index;
    const render = () => {
      // the screen text was read when the menu opened; later only the selected choice is spoken
      if (model.index !== announced && this.choiceLive) {
        announced = model.index;
        this.choiceLive.textContent = choiceAnnouncement(items, model.index);
      }
      this.draw(view, page, [{ t: TXT.choice + model.typed, c: 'white' }], model.index, true);
      this.controls.set(spec());
    };
    render();
    if (opts.instant) this.renderer.finishReveal();
    let commit: ReturnType<typeof setTimeout> | undefined;
    for (;;) {
      const cmd = await this.wait((c) => c);
      clearTimeout(commit);
      let out: { type: 'none' } | { type: 'choose'; index: number } = { type: 'none' };
      const before = model.index;
      let refused = false;
      switch (cmd.type) {
        case 'digit':
          out = model.digit(cmd.n);
          break;
        case 'up':
        case 'left':
          model.move(-1);
          break;
        case 'down':
        case 'right':
          model.move(1);
          break;
        case 'enter':
        case 'space':
          out = model.enter();
          refused = out.type === 'none';
          break;
        case 'pick':
          out = model.tap(cmd.index);
          refused = out.type === 'none';
          break;
        case 'back':
          if (opts.cancel !== undefined) out = { type: 'choose', index: opts.cancel };
          break;
        case 'tap': {
          const item = this.renderer.itemAt(cmd.x, cmd.y);
          if (item !== undefined) {
            out = model.tap(item);
            refused = out.type === 'none';
          }
          break;
        }
      }
      if (out.type === 'choose') {
        playSfx(cmd.type === 'back' ? 'back' : 'menu-choose');
        return out.index;
      }
      if (refused) playSfx('error');
      else if (model.index !== before) playSfx('menu-move');
      // in a long menu a lone digit may be the start of a two-digit number: commit it after a short pause
      if (model.typed) commit = setTimeout(() => this.input.send({ type: 'enter' }), DIGIT_COMMIT_MS);
      render();
    }
  }

  async ask(view: View, opts: AskOptions): Promise<string> {
    this.announce(view);
    const pages = paginate(view);
    await this.showPages(view, pages.slice(0, -1));
    const page = pages[pages.length - 1];
    const maxLength = opts.maxLength ?? 24;
    let value = opts.initial ?? '';
    const render = () => {
      this.draw(view, page, [{ t: `${opts.label}: `, c: 'ice' }, { t: value, c: 'white' }], undefined, true);
    };
    this.controls.onText = (v) => {
      value = opts.numeric ? v.replace(/[^0-9]/g, '') : v;
      render();
    };
    this.controls.set({ kind: 'ask', label: opts.label, numeric: !!opts.numeric, value, maxLength });
    render();
    await this.wait((c) => (c.type === 'enter' ? true : undefined));
    value = this.controls.text || value;
    if (opts.numeric) value = value.replace(/[^0-9]/g, '');
    this.controls.onText = () => {};
    return value.trim();
  }

  async pitch(params: Omit<PitchParams, 'reducedMotion'>): Promise<PitchResult> {
    this.live.textContent = 'A pitch is in progress. Use the arrow keys, number keys and space.';
    this.controls.set({ kind: 'pad' });
    const ctx = this.renderer.logicalContext();
    let result: PitchResult;
    try {
      result = await this.launch(ctx, this.input, { ...params, reducedMotion: this.reducedMotion });
    } catch {
      result = { performance: 0.4, summary: TXT.pitch.failedSummary };
    }
    // keys still being hammered in the mini-game must not skip the result screens
    await new Promise((resolve) => setTimeout(resolve, PITCH_COOLDOWN_MS));
    return result;
  }
}
