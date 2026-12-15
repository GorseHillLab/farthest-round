/**
 * Outfitting the ship: the price list (perks are in perks.ts). Prices move from stop to stop with the
 * state's price index. Unspent cash is your provisions (runway): there is no "provisions" item to buy.
 */
import type { HireTemplate, StoreItem } from '../engine/types';

export const STORE_ITEMS: StoreItem[] = [
  { id: 'laptops', category: 'equipment', name: 'Sledge set', plain: 'Laptop set', text: 'Fresh sledges, harness and tents. Equipment wears out a little every week.', price: 1800, amount: 15, maxUnits: 7 },
  { id: 'desks', category: 'equipment', name: 'Tents and bunks', plain: 'Desks, monitors and chairs', text: 'A comfortable bunk is a morale perk you can sleep on.', price: 900, amount: 8, maxUnits: 12 },
  { id: 'cloud', category: 'cloud', name: 'Coal (one month)', plain: 'Cloud credits', text: 'Keeps the boilers, and so the servers, running while it lasts.', price: 1000, amount: 1500, maxUnits: 30 },
  { id: 'marketing', category: 'marketing', name: 'Cameras and flags', plain: 'Marketing budget block', text: 'Spent on pitches and the stall at the exhibition. Pictures and flags make an expedition known.', price: 2000, amount: 2500, maxUnits: 20 },
  { id: 'repair', category: 'repair', name: 'Carpenter\'s spares', plain: 'Repair fund block', text: 'Planks, nails and rope: pays for outages and keeps tech debt down.', price: 1500, amount: 1500, maxUnits: 20 },
];

/** First hires after the seed round. */
export const HIRE_TEMPLATES: HireTemplate[] = [
  { kind: 'engineer', title: 'First shipwright', skills: { engineering: 4, product: 1, sales: 0, financeOps: 0, designCraft: 1 }, salary: 3000, grant: 0.8 },
  { kind: 'designer', title: 'First sailmaker', skills: { engineering: 1, product: 2, sales: 0, financeOps: 0, designCraft: 4 }, salary: 2700, grant: 0.7 },
  { kind: 'salesperson', title: 'Quartermaster\'s mate', skills: { engineering: 0, product: 1, sales: 4, financeOps: 1, designCraft: 0 }, salary: 2800, grant: 0.7 },
  { kind: 'generalist', title: 'Able hand', skills: { engineering: 1, product: 2, sales: 1, financeOps: 3, designCraft: 1 }, salary: 2400, grant: 0.5 },
];

/** Invented first names and surnames for hires and sample cofounders. */
export const FIRST_NAMES = ['Ada', 'Bruno', 'Cato', 'Delphine', 'Emeka', 'Farrah', 'Gus', 'Hana', 'Ivo', 'Juno', 'Kofi', 'Lena', 'Mateo', 'Noor', 'Olek', 'Pia', 'Quill', 'Rosa', 'Sasha', 'Tomas'];
export const LAST_NAMES = ['Alder', 'Birch', 'Calloway', 'Dunmore', 'Ellery', 'Fenwick', 'Grafton', 'Hollis', 'Ingram', 'Jessop', 'Kestrel', 'Lowell', 'Marlow', 'Northcott', 'Ormsby', 'Pennant'];
