/** The Supply Store, trading and perks. Functions mutate the draft state and return a reason string on refusal. */
import { PERK_BY_ID } from '../content/perks';
import { STORE_ITEMS } from '../content/store';
import { dilute } from './people';
import { T } from './tuning';
import type { GameState, LogEntry, PerkId, SupplyKey } from './types';

type Log = LogEntry[];

function item(id: string) {
  return STORE_ITEMS.find((i) => i.id === id);
}

/** Price of `qty` units of an item at the current stop. */
export function itemPrice(s: GameState, id: string, qty = 1): number {
  const it = item(id);
  return it ? Math.round(it.price * s.priceIndex * qty) : 0;
}

function capOf(key: SupplyKey, maxUnits: number, amount: number): number {
  return key === 'equipment' ? 100 : maxUnits * amount;
}

export function buy(s: GameState, id: string, qty: number, log: Log): string | null {
  const it = item(id);
  if (!it || !Number.isInteger(qty) || qty < 1) return 'bad-item';
  const cost = itemPrice(s, id, qty);
  if (cost > s.cash) return 'cash';
  const cap = capOf(it.category, it.maxUnits, it.amount);
  if (s.supplies[it.category] + it.amount * qty > cap + 1e-9) return 'full';
  s.cash -= cost;
  s.supplies[it.category] += it.amount * qty;
  log.push({ type: 'bought', item: id, qty, cost });
  return null;
}

export function sell(s: GameState, id: string, qty: number, log: Log): string | null {
  const it = item(id);
  if (!it || !Number.isInteger(qty) || qty < 1) return 'bad-item';
  const need = it.amount * qty;
  if (s.supplies[it.category] < need) return 'not-enough';
  const value = Math.round(itemPrice(s, id, qty) * T.sellBack);
  s.supplies[it.category] -= need;
  s.cash += value;
  log.push({ type: 'sold', item: id, qty, value });
  return null;
}

/** Swap one supply pool for another at a loss. */
export function trade(s: GameState, from: SupplyKey, to: SupplyKey, amount: number, log: Log): string | null {
  if (from === to || !(amount > 0)) return 'bad-trade';
  if (s.supplies[from] < amount) return 'not-enough';
  const got = Math.floor(amount * (1 - T.tradeLoss));
  if (to === 'equipment' && s.supplies.equipment + got > 100) return 'full';
  s.supplies[from] -= amount;
  s.supplies[to] += got;
  log.push({ type: 'traded', from, to, amount, got });
  return null;
}

export function setPerks(s: GameState, perks: PerkId[], log: Log): string | null {
  const set = Array.from(new Set(perks));
  if (set.some((p) => !PERK_BY_ID[p])) return 'bad-perk';
  s.perks = set;
  log.push({ type: 'perks', perks: set });
  return null;
}

/** Friends and family chip in, once, before the trail starts. */
export function raiseFriendsFamily(s: GameState, log: Log): string | null {
  if (s.friendsFamilyRaised) return 'already';
  s.friendsFamilyRaised = true;
  s.cash += T.friendsFamilyAmount;
  dilute(s, T.friendsFamilyDilution);
  s.capTable.investors += T.friendsFamilyDilution;
  log.push({ type: 'friends-family', amount: T.friendsFamilyAmount });
  return null;
}
