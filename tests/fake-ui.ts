/** A scripted UI for tests: answers menus by a policy and checks every screen fits the 40 x 24 grid. */
import { TEXT_COLS, pageCapacity, paginate, plainText, rowLength, statusRows } from '../src/ui/layout';
import type { MenuItem, View } from '../src/ui/layout';
import type { PitchParams, PitchResult } from '../src/ui/minigames/types';
import type { AskOptions, MenuOptions, UI } from '../src/ui/ui';

export class EndOfScript extends Error {}

export interface Shown {
  kind: 'pause' | 'menu' | 'ask';
  view: View;
  items: MenuItem[];
}

export type Policy = (shown: Shown, n: number) => number | string | undefined;

/** Throws if the screen would not fit or has junk in it. */
export function checkScreen(view: View, items: MenuItem[] = []): void {
  const pages = paginate(view, items);
  pages.forEach((p, i) => {
    // every row fits inside the box (38 columns between the borders)
    for (const r of p.rows) {
      if (rowLength(r) > TEXT_COLS) throw new Error(`Row too long (${rowLength(r)}): "${r.segs.map((s) => s.t).join('')}"`);
    }
    // the last page may scroll (long menus); other pages must fit their box
    const avail = pageCapacity(view, p);
    if (!p.last && p.rows.length > avail) throw new Error(`Page ${i} has ${p.rows.length} rows, only ${avail} fit`);
  });
  for (const r of statusRows(view.status ?? [])) if (rowLength(r) > TEXT_COLS) throw new Error(`Status row too long: "${r.segs.map((s) => s.t).join('')}"`);
  const text = plainText(view, items);
  if (/undefined|NaN|\[object|\bnull\b/.test(text)) throw new Error(`Junk in screen text: ${text.slice(0, 200)}`);
  for (const it of items) if (!it.label.trim()) throw new Error('Empty menu label');
}

export class FakeUI implements UI {
  readonly reducedMotion = false;
  calls = 0;
  readonly titles = new Set<string>();
  readonly pitches: PitchParams[] = [];

  constructor(
    private readonly policy: Policy,
    private readonly maxCalls = 20000,
  ) {}

  private next(shown: Shown): number | string | undefined {
    this.calls++;
    if (this.calls > this.maxCalls) throw new EndOfScript('too many calls');
    checkScreen(shown.view, shown.items);
    if (shown.view.title) this.titles.add(shown.view.title);
    return this.policy(shown, this.calls);
  }

  async pause(view: View): Promise<void> {
    this.next({ kind: 'pause', view, items: [] });
  }

  async menu(view: View, items: MenuItem[], opts: MenuOptions = {}): Promise<number> {
    const r = this.next({ kind: 'menu', view, items });
    let i = typeof r === 'number' ? r : (opts.initial ?? 0);
    if (items[i]?.disabled) i = Math.max(0, items.findIndex((it) => !it.disabled));
    if (i < 0 || i >= items.length) throw new Error(`Policy chose ${i} of ${items.length}`);
    return i;
  }

  async ask(view: View, opts: AskOptions): Promise<string> {
    const r = this.next({ kind: 'ask', view, items: [] });
    if (typeof r === 'string') return r;
    return opts.numeric ? (opts.initial ?? '1') : (opts.initial ?? 'Test');
  }

  async pitch(params: Omit<PitchParams, 'reducedMotion'>): Promise<PitchResult> {
    this.pitches.push({ ...params, reducedMotion: false });
    return { performance: 0.8, summary: 'Test pitch' };
  }
}
