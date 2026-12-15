/** The end screens: the exit, the score, an epitaph and "what the voyage taught you"; then the ship's log. */
import type { GameState, ScoreBreakdown } from '../../engine';
import { epitaphFor, lessonsFor } from '../display';
import { kv, money, num } from '../format';
import type { Line } from '../layout';
import type { LogRecord } from '../save';
import { TXT, exitName, exitWords } from '../text';
import { items } from './common';
import type { Game } from './common';

const S = TXT.end;

const END_ART: Record<string, string> = { ipo: 'flag', acquisition: 'quay', 'ramen-profitable': 'hut', zombie: 'pack-ice', shutdown: 'lifeboat' };

export function scoreLines(sc: ScoreBreakdown): Line[] {
  const R = S.rows;
  return [
    kv(R.exitValue, money(sc.exitValue), 'white'),
    kv(R.equity, `${Math.round(sc.equity * 10) / 10}%`, 'white'),
    kv(R.equityValue, money(sc.equityValue), 'white'),
    kv(R.health, num(sc.health), 'white'),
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

export async function endScreen(g: Game): Promise<void> {
  const s = g.state;
  const res = s.result!;
  const founder = g.meta.founderName || s.team[0].name;
  const cause = (S.causes as Record<string, string>)[res.cause];
  await g.ui.pause({
    title: exitName(res.exit),
    art: END_ART[res.exit] ?? 'ship-sail',
    body: [{ text: exitWords(res.exit), color: 'amber' }, ...(cause ? [cause] : []), S.weeksTaken(res.week)],
  });
  await g.ui.pause({ title: S.scoreTitle, body: scoreLines(res.score) });
  const epitaph = epitaphLine(s, founder);
  await g.ui.pause({ title: S.epitaphTitle, art: 'log-page', body: [{ text: s.companyName, color: 'white', center: true }, { text: epitaph, color: 'ice' }] });
  const lessons = lessonsFor(res.exit);
  await g.ui.pause({ title: S.lessonsTitle, body: lessons.length > 0 ? lessons.flatMap((l) => [l, '']) : [S.noLessons] });
  const rec: LogRecord = { company: s.companyName, founder, background: s.founderBackground, exit: res.exit, cause: res.cause, week: res.week, score: res.score.total, epitaph };
  g.saves.addLog(rec);
  g.saves.clear();
  await g.ui.pause({ body: [S.logged] });
}

/** The ship's log of lost expeditions: a list and a stone for each. */
export async function shipLogScreen(g: Pick<Game, 'ui' | 'saves'>): Promise<void> {
  for (;;) {
    const list = g.saves.log();
    if (list.length === 0) {
      await g.ui.pause({ title: TXT.shipLog.title, art: 'log-page', body: [TXT.shipLog.empty] });
      return;
    }
    const labels = list.map((r, i) => TXT.shipLog.row(i + 1, r.company, exitName(r.exit), num(r.score)));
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
    await g.ui.pause({
      title: TXT.shipLog.entryTitle,
      art: 'log-page',
      body: [
        { text: r.company, color: 'white', center: true },
        { text: `${r.founder}: ${exitName(r.exit)}`, color: 'amber' },
        `${TXT.shipLog.weeks(r.week)}, ${TXT.end.rows.total.toLowerCase()} ${r.score}.`,
        '',
        { text: r.epitaph, color: 'ice' },
      ],
    });
  }
}
