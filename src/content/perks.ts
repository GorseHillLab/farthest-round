/** The eight perks. Cost is dollars per person per month; `morale` adds to the team's perk score (it needs 5). */
import type { PerkDef, PerkId } from '../engine/types';

export const PERKS: PerkDef[] = [
  { id: 'health', name: 'Health insurance', text: 'Doctors, dentists and fewer 2 a.m. worries.', monthlyCostPerPerson: 400, morale: 2.5 },
  { id: 'flexible', name: 'Remote and flexible hours', text: 'Work when you think best. Cheap and well loved.', monthlyCostPerPerson: 60, morale: 1.6 },
  { id: 'lunch', name: 'Free lunch and snacks', text: 'The cheapest way to hear "we are a family".', monthlyCostPerPerson: 220, morale: 1 },
  { id: 'learning', name: 'Learning budget', text: 'Books, courses and one conference a year.', monthlyCostPerPerson: 150, morale: 1.2 },
  { id: 'retirement', name: 'Retirement match', text: 'Boring and wise. People notice it later.', monthlyCostPerPerson: 180, morale: 1.1 },
  { id: 'offsites', name: 'Team offsites', text: 'A cabin, a whiteboard and fewer grudges.', monthlyCostPerPerson: 250, morale: 1.2 },
  { id: 'office', name: 'Premium office', text: 'Natural light and a plant nobody waters.', monthlyCostPerPerson: 500, morale: 1.3 },
  { id: 'refreshers', name: 'Equity refreshers', text: 'A little more ownership, a little more reason to stay.', monthlyCostPerPerson: 120, morale: 1.5 },
];

export const PERK_BY_ID: Record<PerkId, PerkDef> = Object.fromEntries(PERKS.map((p) => [p.id, p])) as Record<PerkId, PerkDef>;
