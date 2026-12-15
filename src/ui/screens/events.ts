/** Events, departures (and the counter-offer), offers (funding and acquisition). */
import { check, eventById } from '../../engine';
import { playSfx } from '../../audio/manager';
import type { LogEntry } from '../../engine';
import { DEPARTURE_DISPLAY, DEPARTURE_PARTING, ROUND_DISPLAY } from '../../content';
import { departureLine } from '../display';
import { hash } from '../art/gfx';
import { money, pick } from '../format';
import type { Line, MenuItem } from '../layout';
import { TXT } from '../text';
import { act, message, rejectedText } from './common';
import type { Game } from './common';
import { describe } from './trail';

const EVENT_ART = ['hut', 'sledge', 'penguins', 'lifeboat', 'whaling-station', 'dinner-hall', 'pack-ice', 'quay', 'lecture-hall', 'beset-night'];

export function eventArt(id: string): string {
  let n = 0;
  for (const ch of id) n = (n * 31 + ch.charCodeAt(0)) | 0;
  return EVENT_ART[Math.floor(hash(n) * EVENT_ART.length)];
}

export async function eventScreen(g: Game): Promise<void> {
  const s = g.state;
  const ev = s.event ? eventById(s.event.id) : undefined;
  if (!ev) {
    // an event the content no longer has: skip it by taking the first choice is impossible, so report and stop
    await message(g, undefined, [TXT.logSentences.rejected]);
    return;
  }
  playSfx('event');
  const entries: MenuItem[] = ev.choices.map((c) => {
    const ok = check(s, c.requires);
    return { label: ok ? c.label : `${c.label} ${TXT.event.notAvailable}`, disabled: !ok };
  });
  const i = await g.ui.menu({ title: ev.title, art: eventArt(ev.id), body: [ev.text, '', TXT.event.choose] }, entries);
  const r = act(g, { type: 'chooseEvent', choice: i });
  const e = r.log.find((x) => x.type === 'event-result');
  if (!r.ok || e?.type !== 'event-result') {
    await message(g, undefined, [rejectedText(r.log)]);
    return;
  }
  const lines: Line[] = [e.text];
  if (e.outcome !== 'plain') lines.push({ text: e.outcome === 'win' ? TXT.event.outcomeWin : TXT.event.outcomeLose, color: e.outcome === 'win' ? 'green' : 'orange' });
  lines.push('', { text: TXT.event.why, color: 'amber' }, e.lesson);
  await message(g, ev.title, lines);
}

/** Departure screens: "[Name] has collapsed from exhaustion." then a short epitaph. */
export async function reportDeparted(g: Game, entries: LogEntry[]): Promise<void> {
  for (const e of entries) {
    if (e.type !== 'departed') continue;
    const d = DEPARTURE_DISPLAY[e.reason];
    playSfx('leave');
    await g.ui.pause({ title: TXT.departure.screenTitle, art: 'quay', body: [{ text: departureLine(e.reason, e.name), color: 'amber' }, { text: d.plain, color: 'ice' }] });
    await g.ui.pause({ title: TXT.departure.epitaphTitle, art: 'log-page', body: [{ text: e.name, color: 'white', center: true }, { text: pick(DEPARTURE_PARTING[e.reason], g.state.seed + g.state.week + e.name.length), color: 'ice' }] });
  }
}

export async function flushReports(g: Game): Promise<void> {
  const list = g.reports;
  g.reports = [];
  await reportDeparted(g, list);
}

export async function departureScreen(g: Game): Promise<void> {
  const s = g.state;
  const d = s.departure!;
  const who = s.team.find((p) => p.id === d.personId);
  const name = who?.name ?? '?';
  const why = DEPARTURE_DISPLAY[d.reason];
  const entries: MenuItem[] = [
    { label: TXT.departure.cash(money(d.cashOffer)), disabled: s.cash < d.cashOffer },
    { label: TXT.departure.equity(`${d.equityOffer}%`) },
    { label: TXT.departure.none },
  ];
  const i = await g.ui.menu({ title: TXT.departure.warnTitle, art: 'quay', body: [TXT.departure.warn(name), TXT.departure.risk(why.name, why.plain), '', TXT.departure.ask] }, entries, { initial: 2 });
  const offer = (['cash', 'equity', 'none'] as const)[i];
  const r = act(g, { type: 'counterOffer', offer });
  if (!r.ok) {
    await message(g, undefined, [rejectedText(r.log)]);
    return;
  }
  const e = r.log.find((x) => x.type === 'counter-offer');
  if (e?.type === 'counter-offer') await message(g, undefined, [e.success ? { text: TXT.departure.kept, color: 'green' } : TXT.departure.notKept]);
}

export async function offerScreen(g: Game): Promise<void> {
  const o = g.state.offer!;
  const body: Line[] = [];
  if (o.kind === 'term-sheet') body.push(TXT.offer.termText(money(o.amount), money(o.preMoney), `${Math.round(o.dilution * 10) / 10}%`));
  else body.push(TXT.offer.acqText(money(o.amount)));
  if (o.round) body.push({ text: ROUND_DISPLAY[o.round].name, color: 'ice' });
  if (o.forced) body.push('', { text: TXT.offer.forced, color: 'orange' });
  const entries: MenuItem[] = [{ label: TXT.offer.accept }, { label: TXT.offer.decline }];
  if (!o.negotiated) entries.push({ label: TXT.offer.negotiate });
  const i = await g.ui.menu({ title: o.kind === 'term-sheet' ? TXT.offer.termTitle : TXT.offer.acqTitle, art: o.kind === 'term-sheet' ? 'dinner-hall' : 'quay', body }, entries);
  const action = i === 0 ? 'acceptOffer' : i === 1 ? 'declineOffer' : 'negotiate';
  const r = act(g, { type: action });
  if (!r.ok) {
    await message(g, undefined, [rejectedText(r.log)]);
    return;
  }
  if (i === 0) playSfx('accept');
  const lines: Line[] = [i === 0 ? TXT.offer.accepted : i === 1 ? TXT.offer.declined : TXT.offer.negotiated, ...describe(r.log)];
  if (i !== 2 || r.log.length > 0) await message(g, undefined, lines);
}
