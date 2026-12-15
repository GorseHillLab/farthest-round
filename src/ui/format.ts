/** Pure formatting helpers for the text screens. */
import { TEXT_COLS } from './layout';
import type { Seg } from './layout';
import { TXT } from './text';

export function money(n: number): string {
  const r = Math.round(n);
  const s = Math.abs(r).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return (r < 0 ? '-$' : '$') + s;
}

/** A whole number with thousands separators. */
export const num = (n: number): string => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');

/** Compact money for tight columns: $1.2M, $85K, $900. */
export function moneyShort(n: number): string {
  const a = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  if (a >= 1_000_000) return `${sign}$${(a / 1_000_000).toFixed(a >= 10_000_000 ? 0 : 1)}M`;
  if (a >= 10_000) return `${sign}$${Math.round(a / 1000)}K`;
  return money(n);
}

export const pct = (n: number): string => `${Math.round(n)}%`;
export const pct1 = (n: number): string => `${Math.round(n * 10) / 10}%`;

export function weeks(n: number): string {
  if (n >= 999) return 'no limit';
  const w = Math.round(n);
  return `${w} week${w === 1 ? '' : 's'}`;
}

/** Label in one colour, value in another, padded with dots to the width. */
export function kv(label: string, value: string, valueColor: Seg['c'] = 'white', width: number = TEXT_COLS): Seg[] {
  const gap = Math.max(2, width - label.length - value.length);
  return [
    { t: label + ' ' + '.'.repeat(gap - 2) + ' ', c: 'ice' },
    { t: value, c: valueColor },
  ];
}

/** A bar of `value` out of `max` in `width` characters. */
export function bar(value: number, max: number, width: number): string {
  const filled = Math.max(0, Math.min(width, Math.round((value / max) * width)));
  return '#'.repeat(filled) + '-'.repeat(width - filled);
}

export function padRight(s: string, n: number): string {
  return s.length >= n ? s.slice(0, n) : s + ' '.repeat(n - s.length);
}

export function padLeft(s: string, n: number): string {
  return s.length >= n ? s.slice(-n) : ' '.repeat(n - s.length) + s;
}

export function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

/** Pick an item deterministically from a number. */
export function pick<T>(list: readonly T[], n: number): T {
  return list[Math.abs(Math.floor(n)) % list.length];
}

/** The date of a game week: "Year 2, quarter 3 (summer), week 5". `startQuarter` (0..3) only shifts the season words. */
export function dateWords(week: number, startQuarter: number, weeksPerQuarter: number): string {
  const q = Math.floor(week / weeksPerQuarter) + startQuarter;
  const year = Math.floor(q / 4) + 1;
  const quarter = q % 4;
  const wk = (week % weeksPerQuarter) + 1;
  return TXT.date.text(year, quarter + 1, TXT.date.seasons[quarter], wk);
}
