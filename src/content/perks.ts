/**
 * The eight perks, as morale supplies. `name` is the expedition word, `plain` the startup perk it stands for (same effects as ever).
 * Cost is dollars per person per month; `morale` adds to the team's perk score (it needs 5).
 */
import type { PerkDef, PerkId } from '../engine/types';

export const PERKS: PerkDef[] = [
  { id: 'health', name: 'Warm boots', plain: 'Health insurance', text: 'Dry feet, a surgeon\'s kit and fewer 2 a.m. worries.', monthlyCostPerPerson: 400, morale: 2.5 },
  { id: 'flexible', name: 'Letters home', plain: 'Remote and flexible hours', text: 'Time to write, and to work when the work is best done. Cheap and well loved.', monthlyCostPerPerson: 60, morale: 1.6 },
  { id: 'lunch', name: 'Hot meals', plain: 'Free lunch and snacks', text: 'A hot meal from the galley, and the cheapest way to hear "we are a family".', monthlyCostPerPerson: 220, morale: 1 },
  { id: 'learning', name: 'Books', plain: 'Learning budget', text: 'A ship\'s library: books, courses and one lecture a year.', monthlyCostPerPerson: 150, morale: 1.2 },
  { id: 'retirement', name: 'Pay held safe ashore', plain: 'Retirement match', text: 'Part of every wage waits at home. Boring and wise; people notice it later.', monthlyCostPerPerson: 180, morale: 1.1 },
  { id: 'offsites', name: 'Shore leave', plain: 'Team offsites', text: 'A week in port, a long table and fewer grudges.', monthlyCostPerPerson: 250, morale: 1.2 },
  { id: 'office', name: 'The banjo and gramophone', plain: 'Premium office and culture budget', text: 'A warm wardroom with music, lamplight and a plant nobody waters.', monthlyCostPerPerson: 500, morale: 1.3 },
  { id: 'refreshers', name: 'A share of the cargo', plain: 'Equity refreshers', text: 'A little more ownership, a little more reason to stay aboard.', monthlyCostPerPerson: 120, morale: 1.5 },
];

export const PERK_BY_ID: Record<PerkId, PerkDef> = Object.fromEntries(PERKS.map((p) => [p.id, p])) as Record<PerkId, PerkDef>;
