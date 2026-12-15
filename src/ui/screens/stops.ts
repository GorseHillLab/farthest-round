/** Landmarks, the three kinds of outpost, ice crossings and forks. */
import { playSfx } from '../../audio/manager';
import { ADVICE, FORT_OPTION_DISPLAY, LANDMARK_BY_ID, RIVER_METHOD_DISPLAY, STOP_KIND_DISPLAY } from '../../content';
import { check, fortOptions, moneyOf, riverOptions } from '../../engine';
import type { FortOption, Landmark } from '../../engine';
import { artKeyFor } from '../art';
import { nameOf, withPlain } from '../display';
import { kv, money, weeks } from '../format';
import type { Line, MenuItem } from '../layout';
import { TXT } from '../text';
import { act, items, message, rejectedText } from './common';
import type { Game } from './common';
import { storeScreen, perksScreen } from './store';
import { describe, hireScreen, pitchScreen, storesView, talkScreen } from './trail';

const S = TXT.stop;

/** Show a landmark's picture and text the first time we are here. */
async function arrival(g: Game, l: Landmark): Promise<void> {
  if (g.arrivedAt === l.id) return;
  g.arrivedAt = l.id;
  playSfx('arrive');
  await g.ui.pause({ title: nameOf(l), art: artKeyFor(l.picture, l.kind), body: [l.text, ...(l.plain ? ['', { text: l.plain, color: 'ice' as const }] : [])] });
}

type StopChoice = FortOption | 'supplies' | 'advice' | 'hire' | 'perks' | 'pitch' | 'talk' | 'stores' | 'continue';

/** The menu at a landmark. Pure apart from reading the engine. */
export function stopMenu(g: Pick<Game, 'state'>): { title: string; body: Line[]; items: MenuItem[]; ids: StopChoice[] } {
  const s = g.state;
  const l = LANDMARK_BY_ID[s.stop!.landmarkId];
  const entries: [StopChoice, string][] = [];
  for (const o of fortOptions(s)) entries.push([o, withPlain(FORT_OPTION_DISPLAY[o])]);
  entries.push(['supplies', S.supplies]);
  if (l.kind.startsWith('fort-') && !s.stop!.advised && (ADVICE[l.kind]?.length ?? 0) > 0) entries.push(['advice', S.advice]);
  if (s.hiringOpen) entries.push(['hire', S.hire]);
  entries.push(['perks', S.perks], ['pitch', S.pitch], ['talk', S.talk], ['stores', S.stores], ['continue', S.continue]);
  const m = moneyOf(s);
  const kindLine = l.kind.startsWith('fort-') ? withPlain(STOP_KIND_DISPLAY[l.kind]) : undefined;
  const body: Line[] = [...(kindLine ? [kindLine] : []), kv(TXT.labels.cash, money(s.cash), 'amber'), kv(TXT.labels.runway, weeks(m.runwayWeeks), 'white'), '', S.here];
  return { title: nameOf(l), body, items: items(entries.map((e) => e[1])), ids: entries.map((e) => e[0]) };
}

export async function landmarkScreen(g: Game): Promise<void> {
  const l = LANDMARK_BY_ID[g.state.stop!.landmarkId];
  await arrival(g, l);
  const m = stopMenu(g);
  const i = await g.ui.menu({ title: m.title, body: m.body }, m.items);
  const id = m.ids[i];
  switch (id) {
    case 'supplies':
      await storeScreen(g, false);
      return;
    case 'advice': {
      const r = act(g, { type: 'advice' });
      const e = r.log.find((x) => x.type === 'advice');
      await message(g, TXT.adviceTitle, [e?.type === 'advice' ? e.text : rejectedText(r.log)]);
      return;
    }
    case 'hire':
      await hireScreen(g, l.kind === 'fort-coworking' ? 'board' : l.kind === 'fort-conference' ? 'crowd' : 'open');
      return;
    case 'perks':
      await perksScreen(g);
      return;
    case 'pitch':
      await pitchScreen(g);
      return;
    case 'talk':
      await talkScreen(g);
      return;
    case 'stores':
      await g.ui.pause(storesView(g));
      return;
    case 'continue': {
      const r = act(g, { type: 'continue' });
      if (!r.ok) await message(g, undefined, [rejectedText(r.log)]);
      return;
    }
    default: {
      const r = act(g, { type: 'fort', option: id });
      const e = r.log.find((x) => x.type === 'fort');
      const lines: Line[] = r.ok ? [e?.type === 'fort' && e.success ? TXT.fortResult.yes : TXT.fortResult.no, ...describe(r.log)] : [rejectedText(r.log)];
      await message(g, FORT_OPTION_DISPLAY[id].name, lines);
    }
  }
}

export async function riverScreen(g: Game): Promise<void> {
  const s = g.state;
  const l = LANDMARK_BY_ID[s.river!.landmarkId];
  await arrival(g, l);
  const opts = riverOptions(s);
  const entries: MenuItem[] = opts.map((o) => {
    const m = RIVER_METHOD_DISPLAY[o.method];
    const bits = [o.cost > 0 ? money(o.cost) : TXT.river.free];
    if (o.method !== 'wait') bits.push(TXT.river.chance(Math.round(o.failChance * 100)));
    return { label: `${m.name} (${m.plain}): ${bits.join('; ')}`, disabled: !o.affordable };
  });
  const body: Line[] = [kv(TXT.labels.cash, money(s.cash), 'amber'), TXT.river.ask];
  const i = await g.ui.menu({ title: nameOf(l), art: artKeyFor(l.picture, l.kind), mode: 'strip', body }, entries);
  const method = opts[i].method;
  const r = act(g, { type: 'cross', method });
  if (!r.ok) {
    await message(g, undefined, [rejectedText(r.log)]);
    return;
  }
  const e = r.log.find((x) => x.type === 'river');
  if (method === 'wait') await message(g, undefined, [TXT.river.waited]);
  else if (e?.type === 'river') await message(g, undefined, [e.success ? { text: TXT.river.success, color: 'green' } : { text: TXT.river.failure, color: 'orange' }], artKeyFor(l.picture, 'river'));
}

export async function forkScreen(g: Game): Promise<void> {
  const s = g.state;
  const l = LANDMARK_BY_ID[s.stop!.landmarkId];
  await arrival(g, l);
  const opts = l.fork ?? [];
  const entries: MenuItem[] = opts.map((o) => {
    const ok = check(s, o.requires);
    return { label: `${o.label}. ${o.text}${ok ? '' : ` (${TXT.fork.needs})`}`, disabled: !ok };
  });
  const i = await g.ui.menu({ title: nameOf(l), art: artKeyFor(l.picture, l.kind), mode: 'strip', body: [TXT.fork.ask] }, entries);
  const r = act(g, { type: 'chooseFork', option: opts[i].id });
  if (!r.ok) await message(g, undefined, [rejectedText(r.log)]);
}
