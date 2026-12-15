/** The end screens: the exit, the score, an epitaph and "what the voyage taught you"; then the ship's log. */
import { HISTORY, lessonsFor } from '../../content';
import type { LessonResult } from '../../content';
import { isCrewEnding, runFacts } from '../../engine';
import type { ExitKind, GameState, ScoreBreakdown } from '../../engine';
import { epitaphFor, exitName, exitPlain } from '../display';
import { kv, money, num } from '../format';
import type { Line } from '../layout';
import type { LogRecord } from '../save';
import { TXT } from '../text';
import { items } from './common';
import type { Game } from './common';

const S = TXT.end;

const END_ART: Record<string, string> = {
  ipo: 'flag',
  acquisition: 'quay',
  'ramen-profitable': 'hut',
  'everyone-home': 'home-again',
  zombie: 'pack-ice',
  shutdown: 'lifeboat',
};

/** The score table. The crew ending scores the people, not the valuation. */
export function scoreLines(sc: ScoreBreakdown, crewEnding = false): Line[] {
  const R = S.rows;
  const head: Line[] = crewEnding
    ? [kv(R.crew, num(sc.crew ?? 0), 'green'), kv(R.crewHealth, num(sc.health), 'white')]
    : [kv(R.exitValue, money(sc.exitValue), 'white'), kv(R.equity, `${Math.round(sc.equity * 10) / 10}%`, 'white'), kv(R.equityValue, money(sc.equityValue), 'white'), kv(R.health, num(sc.health), 'white')];
  return [
    ...head,
    kv(R.product, num(sc.product), 'white'),
    kv(R.customers, num(sc.customers), 'white'),
    kv(R.cash, num(sc.cash), 'white'),
    '',
    kv(R.subtotal, num(sc.subtotal), 'white'),
    kv(R.multiplier, `x${sc.multiplier}`, 'green'),
    kv(R.total, num(sc.total), 'amber'),
  ];
}

export function epitaphLine(state: GameState, founder: string): string {
  const exit = state.result?.exit ?? 'shutdown';
  return epitaphFor(state, exit, founder) ?? S.epitaphFallback.replace('{company}', state.companyName);
}

const VERDICT_COLOR = { good: 'green', warn: 'amber', bad: 'orange' } as const;
const VERDICT_WORD = { good: S.lessonGood, warn: S.lessonWarn, bad: S.lessonBad } as const;

/** The lesson cards as text lines: the idea, how it went, why it matters. */
export function lessonLines(cards: LessonResult[]): Line[] {
  return cards.flatMap((c): Line[] => [
    { text: `${c.concept}: ${VERDICT_WORD[c.verdict]}`, color: VERDICT_COLOR[c.verdict] },
    c.headline,
    { text: c.explain, color: 'ice' },
    '',
  ]);
}

export async function endScreen(g: Game): Promise<void> {
  const s = g.state;
  const res = s.result!;
  const crew = isCrewEnding(res.exit);
  const founder = g.meta.founderName || s.team[0].name;
  const cause = (S.causes as Record<string, string>)[res.cause];
  const first: Line[] = crew
    ? [{ text: S.homeWords[0], color: 'amber' }, S.homeWords[1], '', { text: exitPlain(res.exit), color: 'ice' }, S.weeksTaken(res.week)]
    : [{ text: (S.exitWords as Record<string, string>)[res.exit] ?? exitName(res.exit), color: 'amber' }, { text: exitPlain(res.exit), color: 'ice' }, ...(cause ? [cause] : []), S.weeksTaken(res.week)];
  await g.ui.pause({ title: crew ? S.homeTitle : exitName(res.exit), art: END_ART[res.exit] ?? 'ship-sail', body: first });
  await g.ui.pause({ title: S.scoreTitle, body: scoreLines(res.score, crew) });
  const epitaph = epitaphLine(s, founder);
  await g.ui.pause({
    title: crew ? S.homeTitle : S.epitaphTitle,
    art: crew ? 'home-again' : 'log-page',
    body: [{ text: s.companyName, color: 'white', center: true }, { text: epitaph, color: 'ice' }, ...(crew ? ['', { text: S.homeNote, color: 'green' as const }] : [])],
  });
  const cards = lessonsFor(runFacts(s));
  const extra: Line[] = crew ? [{ text: HISTORY.leadership[3].title, color: 'amber' }, S.historyNote, ''] : [];
  await g.ui.pause({
    title: S.lessonsTitle,
    art: crew ? 'rescue' : undefined,
    body: cards.length > 0 ? [...extra, ...lessonLines(cards)] : [...extra, S.noLessons],
  });
  const rec: LogRecord = { company: s.companyName, founder, background: s.founderBackground, exit: res.exit, cause: res.cause, week: res.week, score: res.score.total, epitaph };
  g.saves.addLog(rec);
  g.saves.clear();
  await g.ui.pause({ body: [S.logged] });
}

/** How the ship's log names an ending: a voyage that brought everyone home "came home"; the others keep their ending's name. */
const crewExit = (exit: string): boolean => isCrewEnding(exit as ExitKind);
export const logEnding = (exit: string): string => (crewExit(exit) ? TXT.shipLog.cameHome : exitName(exit));

/** The ship's log of lost expeditions: a list and a stone for each. */
export async function shipLogScreen(g: Pick<Game, 'ui' | 'saves'>): Promise<void> {
  for (;;) {
    const list = g.saves.log();
    if (list.length === 0) {
      await g.ui.pause({ title: TXT.shipLog.title, art: 'log-page', body: [TXT.shipLog.empty] });
      return;
    }
    const labels = list.map((r, i) => TXT.shipLog.row(i + 1, r.company, logEnding(r.exit), num(r.score)));
    const i = await g.ui.menu({ title: TXT.shipLog.title, body: [] }, items([...labels, TXT.shipLog.clear, TXT.back]), { cancel: labels.length + 1 });
    if (i === labels.length + 1) return;
    if (i === labels.length) {
      const yes = (await g.ui.menu({ title: TXT.shipLog.title, body: [TXT.shipLog.confirmClear] }, items([TXT.shipLog.yes, TXT.shipLog.no]), { cancel: 1, initial: 1 })) === 0;
      if (yes) {
        g.saves.clearLog();
        await g.ui.pause({ body: [TXT.shipLog.cleared] });
      }
      continue;
    }
    const r = list[i];
    const home = crewExit(r.exit);
    await g.ui.pause({
      title: home ? TXT.shipLog.homeTitle : TXT.shipLog.entryTitle,
      art: home ? 'home-again' : 'log-page',
      body: [
        { text: r.company, color: 'white', center: true },
        { text: `${r.founder}: ${logEnding(r.exit)}`, color: home ? 'green' : 'amber' },
        `${TXT.shipLog.weeks(r.week)}, ${TXT.end.rows.total.toLowerCase()} ${r.score}.`,
        '',
        { text: r.epitaph, color: 'ice' },
      ],
    });
  }
}
