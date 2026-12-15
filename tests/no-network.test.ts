import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** No analytics, no tracking, no network calls from the game: nothing in the source reaches outside the page's own files. */
function files(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) files(p, out);
    else if (/\.(ts|css|html)$/.test(name)) out.push(p);
  }
  return out;
}

const sources = [...files('src'), 'index.html'];

describe('the game makes no network requests', () => {
  it('uses no network APIs', () => {
    const banned = /\bfetch\s*\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon|navigator\.connection|importScripts|gtag|analytics/i;
    for (const f of sources) expect(readFileSync(f, 'utf8'), f).not.toMatch(banned);
  });

  it('refers to no remote address in markup or styles', () => {
    for (const f of sources.filter((x) => /\.(html|css)$/.test(x))) {
      expect(readFileSync(f, 'utf8'), f).not.toMatch(/(src|href)\s*=\s*["']\s*(https?:)?\/\//i);
      expect(readFileSync(f, 'utf8'), f).not.toMatch(/url\(\s*["']?(https?:)?\/\//i);
      expect(readFileSync(f, 'utf8'), f).not.toMatch(/@import/i);
    }
  });

  it('builds for a sub-path: relative base and relative asset links', () => {
    expect(readFileSync('vite.config.ts', 'utf8')).toMatch(/base:\s*'\.\/'/);
  });
});
