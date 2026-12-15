/**
 * The Supply Store price list (perks are in perks.ts). Prices move from stop to stop with the
 * state's price index. Unspent cash is your runway buffer: there is no "runway" item to buy.
 */
import type { HireTemplate, StoreItem } from '../engine/types';

export const STORE_ITEMS: StoreItem[] = [
  { id: 'laptops', category: 'equipment', name: 'Laptop set', text: 'Fresh machines. Equipment wears out a little every week.', price: 1800, amount: 15, maxUnits: 7 },
  { id: 'desks', category: 'equipment', name: 'Desks and monitors', text: 'A comfortable chair is a morale perk you can sit on.', price: 900, amount: 8, maxUnits: 12 },
  { id: 'cloud', category: 'cloud', name: 'Cloud credits (one month)', text: 'Covers server costs while the credits last.', price: 1000, amount: 1500, maxUnits: 30 },
  { id: 'marketing', category: 'marketing', name: 'Marketing budget block', text: 'Spent on pitches and the conference booth.', price: 2000, amount: 2500, maxUnits: 20 },
  { id: 'repair', category: 'repair', name: 'Repair fund block', text: 'Pays for outages and keeps tech debt down.', price: 1500, amount: 1500, maxUnits: 20 },
];

/** First hires after the seed round. */
export const HIRE_TEMPLATES: HireTemplate[] = [
  { kind: 'engineer', title: 'First engineer', skills: { engineering: 4, product: 1, sales: 0, financeOps: 0, designCraft: 1 }, salary: 3000, grant: 0.8 },
  { kind: 'designer', title: 'First designer', skills: { engineering: 1, product: 2, sales: 0, financeOps: 0, designCraft: 4 }, salary: 2700, grant: 0.7 },
  { kind: 'salesperson', title: 'First salesperson', skills: { engineering: 0, product: 1, sales: 4, financeOps: 1, designCraft: 0 }, salary: 2800, grant: 0.7 },
  { kind: 'generalist', title: 'Generalist', skills: { engineering: 1, product: 2, sales: 1, financeOps: 3, designCraft: 1 }, salary: 2400, grant: 0.5 },
];

/** Invented first names and surnames for hires and sample cofounders. */
export const FIRST_NAMES = ['Ada', 'Bruno', 'Cato', 'Delphine', 'Emeka', 'Farrah', 'Gus', 'Hana', 'Ivo', 'Juno', 'Kofi', 'Lena', 'Mateo', 'Noor', 'Olek', 'Pia', 'Quill', 'Rosa', 'Sasha', 'Tomas'];
export const LAST_NAMES = ['Alder', 'Birch', 'Calloway', 'Dunmore', 'Ellery', 'Fenwick', 'Grafton', 'Hollis', 'Ingram', 'Jessop', 'Kestrel', 'Lowell', 'Marlow', 'Northcott', 'Ormsby', 'Pennant'];
