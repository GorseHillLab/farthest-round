/** Small helpers over the content's display text (`src/content/display.ts`): the screens never hardcode a game word. */
import { EPITAPHS } from '../content/epitaphs';
import { DEPARTURE_DISPLAY, EXIT_DISPLAY } from '../content/display';
import type { DisplayText } from '../content/display';
import type { DepartureReason, ExitKind, GameState } from '../engine/types';
import { fill, pick } from './format';
import { humanize } from './text';

/** The expedition name of a content item. */
export const nameOf = (x: { name: string }): string => x.name;

/** "Name (what it means in startup terms)". */
export const withPlain = (d: DisplayText): string => `${d.name} (${d.plain})`;

/** The same, for items that carry `plain` (landmarks, perks, store items) and may lack it. */
export const namedPlain = (x: { name: string; plain?: string }): string => (x.plain ? `${x.name} (${x.plain})` : x.name);

/** An ending's name; an id an old save holds that the content no longer knows is made readable instead of crashing. */
export const exitName = (exit: string): string => EXIT_DISPLAY[exit as ExitKind]?.name ?? humanize(exit);
export const exitPlain = (exit: string): string => EXIT_DISPLAY[exit as ExitKind]?.plain ?? '';

/** The sentence for a person leaving, from the content (`{name}` filled in). */
export function departureLine(reason: DepartureReason, name: string): string {
  return fill(DEPARTURE_DISPLAY[reason].line ?? '{name} has left the company.', { name });
}

/** An epitaph line for an ending, chosen by the seed; null if the content has none for this ending. */
export function epitaphFor(state: GameState, exit: string, founder: string): string | null {
  const set = EPITAPHS.find((e) => e.exit === exit) ?? null;
  if (!set || set.lines.length === 0) return null;
  return fill(pick(set.lines, state.seed + state.week), { company: state.companyName, founder });
}
