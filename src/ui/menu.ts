/**
 * The model behind a numbered menu: which item is highlighted, what a typed number does.
 * Pure, so it is unit-tested; the canvas UI just forwards keys to it.
 */
export type MenuOutcome = { type: 'none' } | { type: 'choose'; index: number };

export class MenuModel {
  index: number;
  /** Digits typed so far (for menus of ten or more items). */
  typed = '';

  constructor(
    readonly count: number,
    readonly disabled: boolean[] = [],
    initial = 0,
  ) {
    this.index = Math.max(0, Math.min(count - 1, initial));
    if (this.isDisabled(this.index)) this.move(1);
  }

  isDisabled(i: number): boolean {
    return !!this.disabled[i];
  }

  /** Move the highlight by `dir` (+1 or -1), skipping disabled items and wrapping around. */
  move(dir: 1 | -1): void {
    this.typed = '';
    if (this.count === 0) return;
    for (let k = 1; k <= this.count; k++) {
      const i = (((this.index + dir * k) % this.count) + this.count) % this.count;
      if (!this.isDisabled(i)) {
        this.index = i;
        return;
      }
    }
  }

  /** A digit key. Menus of up to nine items choose at once; longer ones wait for ENTER unless the number is unambiguous. */
  digit(d: number): MenuOutcome {
    const n = Number(this.typed + String(d));
    if (n < 1 || n > this.count) {
      this.typed = '';
      return d >= 1 && d <= this.count ? this.digit(d) : { type: 'none' };
    }
    this.index = n - 1;
    if (this.isDisabled(n - 1)) {
      this.typed = '';
      return { type: 'none' };
    }
    if (n * 10 > this.count) {
      this.typed = '';
      return { type: 'choose', index: n - 1 };
    }
    this.typed += String(d);
    return { type: 'none' };
  }

  /** ENTER: choose what is highlighted (or what was typed). */
  enter(): MenuOutcome {
    this.typed = '';
    if (this.count === 0 || this.isDisabled(this.index)) return { type: 'none' };
    return { type: 'choose', index: this.index };
  }

  /** A tap or click on an item. */
  tap(i: number): MenuOutcome {
    if (i < 0 || i >= this.count || this.isDisabled(i)) return { type: 'none' };
    this.index = i;
    this.typed = '';
    return { type: 'choose', index: i };
  }
}
