/** The weekly screen and what hangs off it: stores report, map, pace, rations, rest, pitches, talking and hiring. */
import { playMusic, playSfx, setPaceTempo } from '../../audio/manager';
import {
  BURN_DISPLAY,
  HEALTH_DISPLAY,
  HIRE_KIND_DISPLAY,
  HIRE_TEMPLATES,
  LANDMARKS,
  PACE_DISPLAY,
  PERK_BY_ID,
  PITCH_DISPLAY,
  ROLE_DISPLAY,
  ROUND_DISPLAY,
  SUPPLY_DISPLAY,
  WEATHER_DISPLAY,
  WORDS,
  rationLine,
} from '../../content';
import {
  T,
  availableRounds,
  bestSkill,
  canPitch,
  distanceToNext,
  headcount,
  healthWord,
  hireChance,
  hireFee,
  moneyOf,
  nextLandmark,
  weeklyCosts,
} from '../../engine';
import type { BurnRate, GameState, LogEntry, Pace, Person, PitchKind, RoundKind } from '../../engine';
import { stripKey } from '../art';
import { nameOf, withPlain } from '../display';
import { bar, dateWords, kv, money, pct, weeks } from '../format';
import type { Line, MenuItem, StatusLine, View } from '../layout';
import { TXT } from '../text';
import { act, items, message, rejectedText } from './common';
import type { Game } from './common';
import { perksScreen, tradeScreen } from './store';

const S = TXT.trail;

export type TrailChoice = 'travel' | 'stores' | 'map' | 'pace' | 'rations' | 'perks' | 'rest' | 'trade' | 'pitch' | 'talk' | 'hire' | 'leave';

export const date = (g: Pick<Game, 'meta'>, state: GameState): string => dateWords(state.week, g.meta.startQuarter, T.weeksPerQuarter);

/** "Alex, Expedition leader: Good": a person, their role in expedition words and their spirits. */
export function personRow(p: Person): string {
  const role = p.role === 'hire' && p.hireKind ? HIRE_KIND_DISPLAY[p.hireKind].name : ROLE_DISPLAY[p.role].name;
  return TXT.talk.row(p.name, role, HEALTH_DISPLAY[healthWord(p.morale)].name);
}

/** The weekly menu: a strip of picture, a few facts, the choices. Pure. */
export function trailView(g: Pick<Game, 'meta' | 'news' | 'state'>): { view: View; items: MenuItem[]; ids: TrailChoice[] } {
  const s = g.state;
  const m = moneyOf(s);
  const next = nextLandmark(s);
  const low = m.runwayWeeks < T.lowRunwayStress;
  const L = TXT.labels;
  const status: StatusLine[] = [
    { label: L.sea, value: WEATHER_DISPLAY[s.weather].name },
    { label: L.pace, value: PACE_DISPLAY[s.pace].name },
    { label: L.rations, value: `${BURN_DISPLAY[s.burn].name.split(' ')[0]} (burn ${money(m.burnPerWeek)} a week)` },
    { label: L.cash, value: `${money(s.cash)}, ${weeks(m.runwayWeeks)} of runway`, warn: low },
    { label: L.nextShort, value: next ? `${nameOf(next)}, ${Math.round(distanceToNext(s))} ${L.points}` : S.stuck },
  ];
  const body: Line[] = g.news.map((n) => ({ text: n, color: 'ice' as const }));
  const entries: [TrailChoice, string][] = [
    ['travel', S.travel],
    ['stores', S.stores],
    ['map', S.map],
    ['pace', S.pace],
    ['rations', S.rations],
    ['perks', S.perks],
    ['rest', S.rest],
    ['trade', S.trade],
    ['pitch', S.pitch],
    ['talk', S.talk],
  ];
  if (s.hiringOpen) entries.push(['hire', S.hire]);
  entries.push(['leave', S.save]);
  return {
    view: { title: date(g, s), art: { key: stripKey(s.weather), rows: 6 }, body, status, columns: 2 },
    items: items(entries.map((e) => e[1])),
    ids: entries.map((e) => e[0]),
  };
}

/** The long "ship's stores" report. Pure. */
export function storesView(g: Pick<Game, 'meta' | 'state'>): View {
  const s = g.state;
  const m = moneyOf(s);
  const next = nextLandmark(s);
  const L = TXT.labels;
  const body: Line[] = [];
  body.push(kv(L.company, s.companyName, 'amber'));
  body.push(kv(L.conditions, WEATHER_DISPLAY[s.weather].name, 'white'));
  body.push({ text: WEATHER_DISPLAY[s.weather].plain, color: 'ice' });
  body.push(kv(L.pace, PACE_DISPLAY[s.pace].name, 'white'));
  body.push({ text: PACE_DISPLAY[s.pace].plain, color: 'ice' });
  body.push(rationLine(s.burn, m.burnPerWeek));
  body.push({ text: BURN_DISPLAY[s.burn].plain, color: 'ice' });
  body.push('');
  body.push(kv(L.cash, money(s.cash), 'amber'));
  body.push(kv(L.burn, money(m.burnPerWeek), 'white'));
  body.push(kv(L.revenue, money(m.revenuePerWeek), 'white'));
  body.push(kv(L.runway, weeks(m.runwayWeeks), m.runwayWeeks < T.lowRunwayStress ? 'orange' : 'green'));
  body.push('');
  for (const k of ['equipment', 'cloud', 'marketing', 'repair'] as const) {
    body.push(kv(SUPPLY_DISPLAY[k].name, k === 'equipment' ? pct(s.supplies[k]) : money(s.supplies[k]), 'white'));
  }
  body.push(kv(L.perks, s.perks.length === 0 ? L.none : String(s.perks.length), 'white'));
  if (s.perks.length > 0) body.push({ text: s.perks.map((p) => nameOf(PERK_BY_ID[p])).join(', '), color: 'ice', indent: 2 });
  body.push('');
  body.push(kv(L.product, pct(s.product), 'white'));
  body.push(kv(L.debt, pct(s.techDebt), s.techDebt > 50 ? 'orange' : 'white'));
  body.push(kv(L.customers, String(Math.round(s.customers)), 'white'));
  body.push(kv(L.reputation, pct(s.reputation), 'white'));
  body.push(kv(L.equity, `${Math.round(s.team[0].equity * 10) / 10}%`, 'white'));
  if (s.valuation > 0) body.push(kv(L.valuation, money(s.valuation), 'white'));
  body.push('');
  body.push(kv(L.progress, `${bar(s.traction, T.trailLength, 14)} ${pct((s.traction / T.trailLength) * 100)}`, 'green'));
  if (next) body.push(kv(L.next, `${Math.round(distanceToNext(s))} ${L.points}`, 'white'), { text: nameOf(next), color: 'amber' });
  body.push('');
  body.push({ text: WORDS.team.name, color: 'amber' });
  for (const p of s.team.filter((x) => x.active)) {
    body.push({ text: personRow(p), color: p.morale < 35 ? 'orange' : 'white', indent: 2 });
  }
  const staff = Object.entries(s.staff).filter(([, n]) => n > 0);
  if (staff.length > 0) body.push({ text: staff.map(([k, n]) => `${n} ${HIRE_KIND_DISPLAY[k as keyof typeof HIRE_KIND_DISPLAY].name}`).join(', '), color: 'ice', indent: 2 });
  return { title: S.statusTitle, body };
}

/**
 * Where a distance sits on the voyage chart, 0 (home port) to 1 (the far shore). The chart is drawn on a square-root scale:
 * most voyages end (an offer, a shutdown) well short of the far shore, typically a tenth of the way or less, so a true-to-scale
 * chart left the ship in port for months. The stops are placed on the same scale, so the ship is always between the right two.
 */
export function chartAt(points: number): number {
  return Math.sqrt(Math.min(1, Math.max(0, points / T.trailLength)));
}

/** The map: picture of the voyage and the stops in order. Pure. */
export function mapView(state: GameState): View {
  const stops = LANDMARKS.filter((l) => (l.routes ?? ['main']).includes(state.route));
  const marks = stops.map((l) => ({ at: chartAt(l.at), done: state.visited.includes(l.id) }));
  const next = nextLandmark(state);
  const body: Line[] = [];
  for (const l of stops) {
    const done = state.visited.includes(l.id);
    const isNext = next?.id === l.id;
    body.push({ text: `${done ? TXT.map.done : TXT.map.todo}${nameOf(l)}${isNext ? TXT.map.next : ''}`, color: done ? 'green' : isNext ? 'amber' : 'white', indent: 4 });
  }
  return { title: TXT.map.title, art: { key: 'map', progress: chartAt(state.traction), marks }, body };
}

function weekNews(log: LogEntry[]): string[] {
  const news: string[] = [];
  const wk = [...log].reverse().find((e) => e.type === 'week');
  if (wk?.type === 'week') news.push(S.last(Math.round(wk.tractionGain), money(wk.revenue), money(wk.costs)));
  for (const e of log) if (e.type === 'weather') news.push(TXT.weekNews.weather(WEATHER_DISPLAY[e.from].name, WEATHER_DISPLAY[e.to].name));
  return news;
}

export async function paceScreen(g: Game): Promise<void> {
  const paces: Pace[] = ['sustainable', 'crunch', 'death-march'];
  const labels = paces.map((p) => `${PACE_DISPLAY[p].name}${p === g.state.pace ? ' (current)' : ''}. ${PACE_DISPLAY[p].plain}`);
  const i = await g.ui.menu({ title: TXT.paceTitle, body: [TXT.paceAsk] }, items([...labels, TXT.back]), { cancel: paces.length, initial: paces.indexOf(g.state.pace) });
  if (i < paces.length) act(g, { type: 'setPace', pace: paces[i] });
}

export async function rationsScreen(g: Game): Promise<void> {
  const burns: BurnRate[] = ['lavish', 'normal', 'lean'];
  const labels = burns.map((b) => {
    const cost = weeklyCosts({ ...g.state, burn: b }).total;
    return `${rationLine(b, cost)}${b === g.state.burn ? ' (current)' : ''}. ${BURN_DISPLAY[b].plain}`;
  });
  const i = await g.ui.menu({ title: TXT.rationsTitle, body: [TXT.rationsAsk] }, items([...labels, TXT.back]), { cancel: burns.length, initial: burns.indexOf(g.state.burn) });
  if (i < burns.length) act(g, { type: 'setBurn', burn: burns[i] });
}

export async function mapScreen(g: Game): Promise<void> {
  await g.ui.pause(mapView(g.state));
}

/** Lines that describe what a log says happened (for pitches, hires, rounds and the like). */
export function describe(log: LogEntry[]): Line[] {
  const out: Line[] = [];
  for (const e of log) {
    switch (e.type) {
      case 'pitch':
        out.push(TXT.pitch.outcome[e.outcome] ?? e.outcome);
        if (e.capped) out.push({ text: TXT.pitch.capped, color: 'ice' });
        break;
      case 'round-closed':
        out.push({ text: TXT.logSentences.roundClosed(ROUND_DISPLAY[e.round].name, money(e.amount), `${Math.round(e.dilution * 10) / 10}%`), color: 'green' });
        break;
      case 'hired':
        out.push({ text: TXT.talk.hired(HIRE_KIND_DISPLAY[e.kind].name), color: 'green' });
        break;
      case 'hire-failed':
        out.push({ text: TXT.talk.hireFailed(HIRE_KIND_DISPLAY[e.kind].name), color: 'orange' });
        break;
    }
  }
  return out;
}

const PITCH_ART: Record<PitchKind, string> = { investor: 'dinner-hall', enterprise: 'lecture-hall' };

function seaOf(w: GameState['weather']): 'open' | 'steady' | 'heavy' | 'winter' {
  return w === 'bull-run' ? 'open' : w === 'steady' ? 'steady' : w === 'rough' ? 'heavy' : 'winter';
}

export async function pitchScreen(g: Game): Promise<void> {
  const kinds: PitchKind[] = ['investor', 'enterprise'];
  const checks = kinds.map((k) => canPitch(g.state, k));
  const body: Line[] = [TXT.pitch.ask];
  checks.forEach((c, i) => {
    if (!c.ok) body.push({ text: `${PITCH_DISPLAY[kinds[i]].name}: ${TXT.pitch.reasons[c.reason ?? 'phase'] ?? ''}`, color: 'violet' });
  });
  const labels: MenuItem[] = [
    { label: withPlain(PITCH_DISPLAY.investor), disabled: !checks[0].ok },
    { label: withPlain(PITCH_DISPLAY.enterprise), disabled: !checks[1].ok },
    { label: TXT.back },
  ];
  const k = await g.ui.menu({ title: TXT.pitch.title, body }, labels, { cancel: 2 });
  if (k === 2) return;
  const kind = kinds[k];
  let round: RoundKind | undefined;
  if (kind === 'investor') {
    const rounds = availableRounds(g.state);
    const r = await g.ui.menu({ title: TXT.pitch.title, body: [TXT.pitch.roundAsk] }, items([...rounds.map((x) => withPlain(ROUND_DISPLAY[x])), TXT.back]), { cancel: rounds.length });
    if (r === rounds.length) return;
    round = rounds[r];
    if (!canPitch(g.state, 'investor', round).ok) return;
  }
  await g.ui.pause({ title: TXT.pitch.title, art: PITCH_ART[kind], body: [kind === 'investor' ? TXT.pitch.investorIntro : TXT.pitch.enterpriseIntro, '', TXT.pitch.ready] });
  playMusic('pitch');
  const s = g.state;
  const skill = kind === 'investor' ? (bestSkill(s, 'financeOps') + bestSkill(s, 'sales')) / 10 : bestSkill(s, 'sales') / 5;
  const result = await g.ui.pitch({
    kind,
    skill: Math.max(0, Math.min(1, skill)),
    product: Math.max(0, Math.min(1, s.product / 100)),
    traction: Math.max(0, Math.min(1, s.traction / T.trailLength)),
    conditions: seaOf(s.weather),
    seconds: 35,
    seed: (s.seed + s.week * 7919) >>> 0,
  });
  playSfx('pitch-result');
  const r = act(g, { type: 'pitch', kind, performance: result.performance, round });
  const lines: Line[] = [TXT.pitch.summary(result.summary), '', ...(r.ok ? describe(r.log) : [rejectedText(r.log)])];
  await g.ui.pause({ title: TXT.pitch.title, body: lines });
}

export async function talkScreen(g: Game): Promise<void> {
  const people = g.state.team.filter((p) => p.active);
  const labels = people.map(personRow);
  const i = await g.ui.menu({ title: TXT.talk.title, body: [TXT.talk.ask] }, items([...labels, TXT.back]), { cancel: people.length });
  if (i === people.length) return;
  const r = act(g, { type: 'talk', personId: people[i].id });
  if (r.ok) await message(g, undefined, [TXT.talk.talked(people[i].name)]);
  else await message(g, undefined, [rejectedText(r.log)]);
}

export async function hireScreen(g: Game, source: 'open' | 'board' | 'crowd' = 'open'): Promise<void> {
  const s = g.state;
  const labels = HIRE_TEMPLATES.map((h) => `${withPlain(HIRE_KIND_DISPLAY[h.kind])}: ${TXT.talk.fee(money(hireFee(s, h.kind, source)))}, ${TXT.talk.chance(Math.round(hireChance(s, source) * 100))}`);
  const body: Line[] = [TXT.talk.hireAsk, kv(TXT.labels.cash, money(s.cash), 'amber'), kv(TXT.labels.team, String(headcount(s)), 'white')];
  const i = await g.ui.menu({ title: TXT.talk.hireTitle, body }, items([...labels, TXT.back]), { cancel: HIRE_TEMPLATES.length });
  if (i === HIRE_TEMPLATES.length) return;
  const r = act(g, { type: 'hire', kind: HIRE_TEMPLATES[i].kind, source });
  await message(g, undefined, r.ok ? describe(r.log) : [rejectedText(r.log)]);
}

/** The weekly menu. Returns 'leave' if the player asks to go back to the title screen. */
export async function trailScreen(g: Game): Promise<'leave' | 'continue'> {
  const { view, items: its, ids } = trailView(g);
  g.news = [];
  const i = await g.ui.menu(view, its);
  switch (ids[i]) {
    case 'travel':
    case 'rest': {
      // the music slows while a rest week is resolved; the game loop sets the pace tempo again afterwards
      if (ids[i] === 'rest') setPaceTempo('rest');
      const r = act(g, { type: ids[i] === 'travel' ? 'travel' : 'rest' });
      if (r.ok) g.news = weekNews(r.log);
      else await message(g, undefined, [rejectedText(r.log)]);
      return 'continue';
    }
    case 'stores':
      await g.ui.pause(storesView(g));
      return 'continue';
    case 'map':
      await mapScreen(g);
      return 'continue';
    case 'pace':
      await paceScreen(g);
      return 'continue';
    case 'rations':
      await rationsScreen(g);
      return 'continue';
    case 'perks':
      await perksScreen(g);
      return 'continue';
    case 'trade':
      await tradeScreen(g);
      return 'continue';
    case 'pitch':
      await pitchScreen(g);
      return 'continue';
    case 'talk':
      await talkScreen(g);
      return 'continue';
    case 'hire':
      await hireScreen(g, 'open');
      return 'continue';
    case 'leave':
      return 'leave';
  }
  return 'continue';
}
