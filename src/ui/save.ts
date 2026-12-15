/** Saves and the ship's log of past voyages, in the browser's localStorage. Nothing leaves the browser. */
import type { GameState } from '../engine/types';

export const SAVE_KEY = 'farthest-round.save.v1';
export const LOG_KEY = 'farthest-round.log.v1';
export const MAX_LOG = 200;

/** UI-only facts kept beside the engine state. */
export interface Meta {
  /** 0..3: the quarter the voyage began in (it only changes the season words; the engine counts weeks). */
  startQuarter: number;
  founderName: string;
}

export interface SaveData {
  state: GameState;
  meta: Meta;
}

export interface LogRecord {
  company: string;
  founder: string;
  background: string;
  exit: string;
  cause: string;
  week: number;
  score: number;
  epitaph: string;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** An in-memory storage, for tests and for browsers that block localStorage. */
export class MemoryStorage implements StorageLike {
  private data = new Map<string, string>();
  getItem(k: string): string | null {
    return this.data.get(k) ?? null;
  }
  setItem(k: string, v: string): void {
    this.data.set(k, v);
  }
  removeItem(k: string): void {
    this.data.delete(k);
  }
}

export function browserStorage(): StorageLike {
  try {
    const s = window.localStorage;
    s.setItem('farthest-round.probe', '1');
    s.removeItem('farthest-round.probe');
    return s;
  } catch {
    return new MemoryStorage();
  }
}

function looksLikeState(x: unknown): x is GameState {
  const s = x as GameState | null;
  return !!s && typeof s === 'object' && s.version === 1 && Array.isArray(s.team) && typeof s.phase === 'string' && typeof s.week === 'number';
}

export class SaveStore {
  constructor(private readonly storage: StorageLike) {}

  /** The saved voyage, or null if none (or if it cannot be read). */
  load(): SaveData | null {
    try {
      const text = this.storage.getItem(SAVE_KEY);
      if (!text) return null;
      const data = JSON.parse(text) as SaveData;
      if (!looksLikeState(data.state)) return null;
      return { state: data.state, meta: { startQuarter: data.meta?.startQuarter ?? 0, founderName: data.meta?.founderName ?? '' } };
    } catch {
      return null;
    }
  }

  hasSave(): boolean {
    return this.storage.getItem(SAVE_KEY) !== null;
  }

  write(data: SaveData): void {
    try {
      this.storage.setItem(SAVE_KEY, JSON.stringify(data));
    } catch {
      /* storage full or blocked: the game goes on without saving */
    }
  }

  clear(): void {
    this.storage.removeItem(SAVE_KEY);
  }

  log(): LogRecord[] {
    try {
      const text = this.storage.getItem(LOG_KEY);
      const list = text ? (JSON.parse(text) as LogRecord[]) : [];
      return Array.isArray(list) ? list.filter((r) => r && typeof r.company === 'string') : [];
    } catch {
      return [];
    }
  }

  addLog(r: LogRecord): void {
    const list = [r, ...this.log()].slice(0, MAX_LOG);
    try {
      this.storage.setItem(LOG_KEY, JSON.stringify(list));
    } catch {
      /* ignore */
    }
  }

  clearLog(): void {
    this.storage.removeItem(LOG_KEY);
  }
}
