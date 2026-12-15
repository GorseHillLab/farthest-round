/**
 * Reads game words from the content files, guarding for content that is not there (yet). The content is being
 * re-themed, so optional parts (lessons, history, a `display` object on an item) are looked up defensively.
 */
import * as content from '../content';
import { EPITAPHS } from '../content/epitaphs';
import type { GameState } from '../engine/types';
import { fill, pick } from './format';

const bag = content as unknown as Record<string, unknown>;

/** The player-facing name of a content item: `display.name` if the content has one, else `name`. */
export function nameOf(x: { name: string; display?: { name?: string } }): string {
  return x.display?.name ?? x.name;
}

/** The player-facing text of a content item: `display.text`, else `text`. */
export function textOf(x: { text: string; display?: { text?: string } }): string {
  return x.display?.text ?? x.text;
}

function strings(v: unknown): string[] {
  if (typeof v === 'string') return [v];
  if (Array.isArray(v)) {
    return v.flatMap((item) => {
      if (typeof item === 'string') return [item];
      if (item && typeof item === 'object') {
        const o = item as Record<string, unknown>;
        const title = typeof o.title === 'string' ? o.title : '';
        const text = [o.text, o.body, o.lesson, o.line].find((t) => typeof t === 'string') as string | undefined;
        if (text) return [title ? `${title}. ${text}` : text];
      }
      return [];
    });
  }
  return [];
}

/** The "What the voyage taught you" lessons: an array, or an object keyed by exit kind. Empty if the content has none. */
export function lessonsFor(exit: string): string[] {
  const v = bag.LESSONS ?? bag.lessons;
  if (v && typeof v === 'object' && !Array.isArray(v)) {
    const o = v as Record<string, unknown>;
    return strings(o[exit] ?? o.all ?? o.default);
  }
  return strings(v);
}

/** History text for "Learn about the voyage": paragraphs, or empty if the content has none. */
export function historyText(): string[] {
  return strings(bag.HISTORY ?? bag.history);
}

/** An epitaph line for an ending, chosen by the seed; null if the content has none for this ending. */
export function epitaphFor(state: GameState, exit: string, founder: string): string | null {
  const set = EPITAPHS.find((e) => e.exit === exit) ?? null;
  if (!set || set.lines.length === 0) return null;
  return fill(pick(set.lines, state.seed + state.week), { company: state.companyName, founder });
}
