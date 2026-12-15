/** Wires the page: canvas, buttons, keyboard, live region, scanlines, scaling, and starts the game. */
import { audio } from '../audio/manager';
import { CanvasUI } from './canvas-ui';
import { Controls, pixelLabel } from './controls';
import { Input } from './input';
import { LOGICAL_HEIGHT, LOGICAL_WIDTH, PALETTE } from './minigames/types';
import { launchPitch } from './pitch';
import { Renderer } from './renderer';
import { SaveStore, browserStorage } from './save';
import { runApp } from './screens/title';
import { setupSound } from './sound-button';
import { TXT } from './text';

const SCAN_KEY = 'farthest-round.scanlines';

function byId<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing element #${id}`);
  return el as T;
}

/**
 * The scale for the 280 x 192 screen in a space of `availW` x `availH` CSS pixels: the largest whole number that
 * fits; below 2x (a narrow phone) a fraction, so the game still fills the width (drawn with pixelated scaling).
 */
export function fitScale(availW: number, availH: number): number {
  const base = Math.min(availW / LOGICAL_WIDTH, availH / LOGICAL_HEIGHT);
  return base >= 2 ? Math.floor(base) : Math.max(0.5, Math.floor(base * 100) / 100);
}

export type Arrangement = 'compact' | 'side' | 'bottom';

/** Room the bezel takes around the canvas (both sides together). */
export const BEZEL = 20;
/** Room the on-screen buttons need beside or under the screen. */
export const SIDE_W = 230;
export const BOTTOM_MIN = 180;

/**
 * Where the buttons go and how big the screen is. With a mouse the canvas itself is clickable and the keys do
 * everything, so a big window gives the whole space to the screen (`compact`) unless the buttons fit beside it for
 * free. On a touch screen the buttons always get room: beside the screen when the window is wide, under it otherwise.
 */
export function arrange(w: number, h: number, touch: boolean): { scale: number; place: Arrangement } {
  const side = fitScale(w - BEZEL - SIDE_W, h - BEZEL);
  const bottom = fitScale(w - BEZEL, h - BEZEL - Math.max(BOTTOM_MIN, h * 0.3));
  const full = fitScale(w - BEZEL, h - BEZEL);
  if (!touch) {
    if (side >= full) return { scale: side, place: 'side' };
    return { scale: full, place: 'compact' };
  }
  if (w > h * 1.15 && side >= bottom) return { scale: side, place: 'side' };
  // a portrait phone: the screen takes the full width, the buttons fill the rest
  return { scale: Math.max(bottom, fitScale(w - 12, h * 0.5)), place: 'bottom' };
}

export async function start(): Promise<void> {
  const canvas = byId<HTMLCanvasElement>('game');
  const app = byId('app');
  const screen = byId('screen');
  const live = byId('live');
  const controlsRoot = byId('controls');
  const scanBtn = byId<HTMLButtonElement>('scan');
  canvas.setAttribute('aria-label', TXT.chrome.canvasLabel);
  controlsRoot.setAttribute('aria-label', TXT.chrome.keys);
  live.setAttribute('aria-label', TXT.chrome.liveLabel);
  // the page chrome is drawn in the pixel font too; the words stay in the markup for screen readers
  const labelled = (el: HTMLElement, words: string, cols: number, color: string) => {
    const span = document.createElement('span');
    span.className = 'sr-only';
    span.textContent = words;
    el.replaceChildren(pixelLabel(words, cols, color), span);
  };
  labelled(scanBtn, TXT.chrome.scanlines, 12, PALETTE.ice);
  labelled(byId('keys'), TXT.chrome.helpKeys, 22, '#6f7fb8');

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

  // sound: off until the player turns it on; the audio context is only made after a first key or tap
  audio.unlockOnFirstGesture();
  setupSound(byId<HTMLButtonElement>('sound'), byId('sound-live'), audio, window);

  const renderer = new Renderer(canvas, reduced);
  const input = new Input();
  input.attachKeyboard(window);
  input.attachCanvas(canvas);
  const controls = new Controls(controlsRoot, input);
  const ui = new CanvasUI(renderer, controls, input, live, launchPitch, reduced);

  const fit = () => {
    const touch = window.matchMedia('(pointer: coarse)').matches;
    const w = document.documentElement.clientWidth;
    const h = window.innerHeight;
    const { scale, place } = arrange(w, h, touch);
    app.dataset.place = place;
    canvas.style.width = `${Math.floor(LOGICAL_WIDTH * scale)}px`;
    canvas.style.height = `${Math.floor(LOGICAL_HEIGHT * scale)}px`;
    renderer.fit(LOGICAL_WIDTH * scale, window.devicePixelRatio || 1);
    controls.refit();
  };
  fit();
  window.addEventListener('resize', fit);

  await runApp({ ui, saves: new SaveStore(storage), seed: () => Math.floor(Math.random() * 2 ** 31) });
}
