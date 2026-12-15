/** What every game screen shares: the session, taking a step with autosave, and little menu helpers. */
import { moneyOf, step } from '../../engine';
import { playSfx } from '../../audio/manager';
import type { Action, GameState, LogEntry } from '../../engine';
import type { Line, MenuItem } from '../layout';
import type { Meta, SaveStore } from '../save';
import { TXT, humanize } from '../text';
import type { UI } from '../ui';

export interface Game {
  ui: UI;
  saves: SaveStore;
  meta: Meta;
  state: GameState;
  /** Short news lines for the next weekly menu (what changed last week). */
  news: string[];
  /** The landmark whose arrival picture has been shown (so it is shown once). */
  arrivedAt: string | null;
  /** Log entries waiting to be shown as screens (departures), flushed by the game loop. */
  reports: LogEntry[];
}

export const items = (labels: string[]): MenuItem[] => labels.map((label) => ({ label }));

/** Save the voyage in the browser (called after every step). */
export function autosave(g: Game): void {
  g.saves.write({ state: g.state, meta: g.meta });
}

export interface Acted {
  ok: boolean;
  log: LogEntry[];
}

/** Take one engine step, keep the new state and autosave. A rejected action leaves the state alone. */
export function act(g: Game, action: Action): Acted {
  const r = step(g.state, action);
  const rejected = r.log.some((e) => e.type === 'rejected');
  if (rejected) playSfx('error');
  else if (action.type === 'buy' || action.type === 'sell') playSfx(action.type);
  if (!rejected) {
    g.state = r.state;
    g.reports.push(...r.log.filter((e) => e.type === 'departed'));
    autosave(g);
  }
  return { ok: !rejected, log: r.log };
}

export function rejectedText(log: LogEntry[]): string {
  const r = log.find((e) => e.type === 'rejected');
  if (!r || r.type !== 'rejected') return TXT.logSentences.rejected;
  return `${TXT.logSentences.rejected} (${humanize(r.reason)})`;
}

/** A message screen: a title, some lines, ENTER. */
export async function message(g: Game, title: string | undefined, lines: Line[], art?: string): Promise<void> {
  await g.ui.pause({ title, art, body: lines });
}

/** A yes/no question; the first item is "yes". */
export async function confirm(g: Game, title: string | undefined, lines: Line[], yes: string, no: string): Promise<boolean> {
  return (await g.ui.menu({ title, body: lines }, items([yes, no]), { cancel: 1 })) === 0;
}

/** Cash and runway words used on several screens. */
export function runwayOf(state: GameState): { weeks: number; low: boolean } {
  const m = moneyOf(state);
  return { weeks: m.runwayWeeks, low: m.runwayWeeks < 8 };
}
