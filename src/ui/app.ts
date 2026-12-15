/** Wires the page: canvas, buttons, keyboard, live region, scanlines, scaling, and starts the game. */
import { CanvasUI } from './canvas-ui';
import { Controls } from './controls';
import { Input } from './input';
import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from './minigames/types';
import { launchPitch } from './pitch';
import { Renderer } from './renderer';
import { SaveStore, browserStorage } from './save';
import { runApp } from './screens/title';
import { TXT } from './text';

const SCAN_KEY = 'farthest-round.scanlines';

function byId<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing element #${id}`);
  return el as T;
}

/** Whole-number scale on big screens; a fitted fraction on phones. */
export function fitScale(availW: number, availH: number): number {
  const base = Math.min(availW / LOGICAL_WIDTH, availH / LOGICAL_HEIGHT);
  return base >= 2 ? Math.floor(base) : Math.max(0.5, base);
}

export async function start(): Promise<void> {
  const canvas = byId<HTMLCanvasElement>('game');
  const screen = byId('screen');
  const live = byId('live');
  const controlsRoot = byId('controls');
  const scanBtn = byId<HTMLButtonElement>('scan');
  canvas.setAttribute('aria-label', TXT.chrome.canvasLabel);
  controlsRoot.setAttribute('aria-label', TXT.chrome.keys);
  live.setAttribute('aria-label', TXT.chrome.liveLabel);
  scanBtn.textContent = TXT.chrome.scanlines;
  byId('keys').textContent = TXT.chrome.helpKeys;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const storage = browserStorage();

  // scanlines: a faint CRT touch, off by default when the player asked for less motion
  const saved = storage.getItem(SCAN_KEY);
  let scan = saved === null ? !reduced : saved === 'on';
  const applyScan = () => {
    screen.classList.toggle('scan', scan);
    scanBtn.setAttribute('aria-pressed', String(scan));
  };
  applyScan();
  scanBtn.addEventListener('click', () => {
    scan = !scan;
    storage.setItem(SCAN_KEY, scan ? 'on' : 'off');
    applyScan();
  });

  try {
    // the screens and both mini-games draw in VT323: have it ready before the first frame
    await document.fonts.load('16px VT323', 'AaMg0123');
    await document.fonts.ready;
  } catch {
    /* the font stays on its fallback; the grid still works */
  }
  const renderer = new Renderer(canvas);
  const input = new Input();
  input.attachKeyboard(window);
  input.attachCanvas(canvas);
  const controls = new Controls(controlsRoot, input);
  const ui = new CanvasUI(renderer, controls, input, live, launchPitch, reduced);

  const fit = () => {
    const wide = window.matchMedia('(min-width: 900px) and (min-aspect-ratio: 13/10)').matches;
    const availW = document.documentElement.clientWidth - 12 - (wide ? 340 : 0);
    const availH = window.innerHeight - 16;
    const scale = fitScale(availW - 4, wide ? availH - 4 : Math.max(availH * 0.62, 200));
    canvas.style.width = `${Math.floor(LOGICAL_WIDTH * scale)}px`;
    canvas.style.height = `${Math.floor(LOGICAL_HEIGHT * scale)}px`;
    renderer.fit(LOGICAL_WIDTH * scale, window.devicePixelRatio || 1);
  };
  fit();
  window.addEventListener('resize', fit);

  await runApp({ ui, saves: new SaveStore(storage), seed: () => Math.floor(Math.random() * 2 ** 31) });
}
