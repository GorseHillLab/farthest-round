/** Outfitting the ship: the price list, quantities, morale supplies (perks), trading, friends and family. */
import { PERKS, STORE_ITEMS, SUPPLY_DISPLAY } from '../../content';
import { headcount, itemPrice, perkMonthlyCost } from '../../engine';
import type { GameState, PerkId, StoreItem, SupplyKey } from '../../engine';
import { nameOf, namedPlain } from '../display';
import { kv, money, pct } from '../format';
import type { Line } from '../layout';
import { TXT } from '../text';
import { act, items, rejectedText } from './common';
import type { Game } from './common';

const S = TXT.store;

/** The player's stock of one supply, as text. */
export function holding(state: GameState, key: SupplyKey): string {
  return key === 'equipment' ? pct(state.supplies.equipment) : money(state.supplies[key]);
}

/** The price list lines (pure). */
export function priceLines(state: GameState): Line[] {
  const lines: Line[] = [kv(TXT.labels.cash, money(state.cash), 'amber'), S.priceHint(state.priceIndex)];
  for (const key of ['equipment', 'cloud', 'marketing', 'repair'] as SupplyKey[]) {
    lines.push(kv(SUPPLY_DISPLAY[key].name, holding(state, key), 'white'));
  }
  return lines;
}

export function itemLabel(state: GameState, it: StoreItem): string {
  return `${nameOf(it)}: ${money(itemPrice(state, it.id))} each`;
}

/** Toggle one perk in a list. */
export function togglePerk(perks: PerkId[], id: PerkId): PerkId[] {
  return perks.includes(id) ? perks.filter((p) => p !== id) : [...perks, id];
}

export async function perksScreen(g: Game): Promise<void> {
  let chosen = [...g.state.perks];
  let note = '';
  let last = 0;
  for (;;) {
    const people = headcount(g.state);
    const month = perkMonthlyCost(chosen) * people;
    const body: Line[] = [S.perksIntro, kv(S.costPerMonth, money(month), 'amber')];
    if (note) body.push('', { text: note, color: 'ice' });
    const labels = [
      ...PERKS.map((p) => `${chosen.includes(p.id) ? S.perkOn : S.perkOff} ${nameOf(p)} ${money(p.monthlyCostPerPerson)}`),
      S.perksDone,
    ];
    // After a toggle the same screen comes back at once, with the highlight on the item just changed (on a phone a full
    // retype with the highlight back on item 1 looked like the tap had only reloaded the screen).
    const i = await g.ui.menu({ title: S.perksTitle, body }, items(labels), { cancel: PERKS.length, initial: last, instant: note !== '' });
    if (i === PERKS.length) break;
    chosen = togglePerk(chosen, PERKS[i].id);
    last = i;
    note = S.perkToggled(namedPlain(PERKS[i]), chosen.includes(PERKS[i].id), PERKS[i].text);
  }
  const changed = chosen.length !== g.state.perks.length || chosen.some((p) => !g.state.perks.includes(p));
  if (!changed) return;
  const r = act(g, { type: 'setPerks', perks: chosen });
  if (!r.ok) await g.ui.pause({ body: [S.perkRejected] });
}

async function itemScreen(g: Game, it: StoreItem): Promise<string> {
  const s = g.state;
  const price = itemPrice(s, it.id);
  const body: Line[] = [it.text, ...(it.plain ? [{ text: it.plain, color: 'ice' as const }] : []), '', kv(TXT.labels.cash, money(s.cash), 'amber'), kv(S.priceEach, money(price), 'white'), kv(SUPPLY_DISPLAY[it.category].name, holding(s, it.category), 'white')];
  const c = await g.ui.menu({ title: nameOf(it), body }, items([S.buy, S.sell, TXT.back]), { cancel: 2 });
  if (c === 2) return '';
  const q = Number(await g.ui.ask({ title: nameOf(it), body }, { label: c === 0 ? S.howManyBuy : S.howManySell, initial: '1', numeric: true, maxLength: 3 }));
  if (!(q > 0)) return S.nothing;
  const r = act(g, c === 0 ? { type: 'buy', item: it.id, qty: q } : { type: 'sell', item: it.id, qty: q });
  if (!r.ok) return S.notEnough + ' ' + rejectedText(r.log);
  const e = r.log.find((l) => l.type === 'bought' || l.type === 'sold');
  if (e?.type === 'bought') return S.boughtQty(e.qty, nameOf(it), money(e.cost));
  if (e?.type === 'sold') return S.soldQty(e.qty, nameOf(it), money(e.value));
  return S.nothing;
}

/** The store. `atStart` is the pre-voyage shopping (phase 'store'); elsewhere it is a stop's counter. */
export async function storeScreen(g: Game, atStart: boolean): Promise<void> {
  let note = '';
  await g.ui.pause({ title: S.title, art: 'store', body: [atStart ? S.intro : S.stopIntro] });
  for (;;) {
    const s = g.state;
    const body: Line[] = priceLines(s);
    if (note) body.push('', { text: note, color: 'ice' });
    const labels = STORE_ITEMS.map((it) => itemLabel(s, it));
    labels.push(S.perks);
    const canAsk = atStart && !s.friendsFamilyRaised;
    if (canAsk) labels.push(S.friends);
    labels.push(atStart ? S.setSail : S.done);
    const i = await g.ui.menu({ title: S.title, body }, items(labels), { cancel: atStart ? undefined : labels.length - 1 });
    note = '';
    if (i < STORE_ITEMS.length) {
      note = await itemScreen(g, STORE_ITEMS[i]);
    } else if (i === STORE_ITEMS.length) {
      await perksScreen(g);
    } else if (canAsk && i === STORE_ITEMS.length + 1) {
      const before = g.state.cash;
      const r = act(g, { type: 'raiseFriendsFamily' });
      note = r.ok ? S.friendsGot(money(g.state.cash - before)) : S.friendsDone;
    } else {
      if (atStart) {
        const r = act(g, { type: 'finishShopping' });
        if (!r.ok) await g.ui.pause({ body: [rejectedText(r.log)] });
      }
      return;
    }
  }
}

const SUPPLY_KEYS: SupplyKey[] = ['equipment', 'cloud', 'marketing', 'repair'];

/** Swap one supply for another. */
export async function tradeScreen(g: Game): Promise<void> {
  const body = priceLines(g.state);
  const from = await g.ui.menu({ title: TXT.tradeTitle, body: [...body, '', TXT.tradeFrom] }, items([...SUPPLY_KEYS.map((k) => SUPPLY_DISPLAY[k].name), TXT.back]), { cancel: SUPPLY_KEYS.length });
  if (from === SUPPLY_KEYS.length) return;
  const rest = SUPPLY_KEYS.filter((k) => k !== SUPPLY_KEYS[from]);
  const to = await g.ui.menu({ title: TXT.tradeTitle, body: [TXT.tradeTo] }, items([...rest.map((k) => SUPPLY_DISPLAY[k].name), TXT.back]), { cancel: rest.length });
  if (to === rest.length) return;
  const amount = Number(await g.ui.ask({ title: TXT.tradeTitle, body: [TXT.tradeHow(SUPPLY_DISPLAY[SUPPLY_KEYS[from]].name)] }, { label: S.dollars, initial: '1000', numeric: true, maxLength: 7 }));
  if (!(amount > 0)) return;
  const r = act(g, { type: 'trade', from: SUPPLY_KEYS[from], to: rest[to], amount });
  const e = r.log.find((l) => l.type === 'traded');
  if (r.ok && e?.type === 'traded') {
    await g.ui.pause({ body: [TXT.tradeDone(money(e.amount), SUPPLY_DISPLAY[e.from].name, money(e.got), SUPPLY_DISPLAY[e.to].name)] });
  } else {
    await g.ui.pause({ body: [rejectedText(r.log)] });
  }
}
