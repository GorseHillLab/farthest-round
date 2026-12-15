/** The sound button (a small speaker drawn in the pixel style) and the M key. Sound is off until the player turns it on. */
import type { AudioManager } from '../audio/manager';
import { pixelLabel } from './controls';
import { PALETTE } from './minigames/types';
import { TXT } from './text';

// the speaker: a 13 x 9 picture, `#` white, `w` ice (sound on), `x` orange (sound off)
const ON = ['.............', '.....#.......', '....##..w....', '###.##...w...', '###.##.w.w...', '###.##...w...', '....##..w....', '.....#.......', '.............'];
const OFF = ['.............', '.....#.......', '....##.x...x.', '###.##..x.x..', '###.##...x...', '###.##..x.x..', '....##.x...x.', '.....#.......', '.............'];

/** The speaker icon as a crisp canvas: waves when sound is on, a cross when it is off. */
export function speakerIcon(on: boolean): HTMLCanvasElement {
  const dpr = window.devicePixelRatio || 1;
  const k = Math.max(1, Math.round(2 * dpr));
  const rows = on ? ON : OFF;
  const c = document.createElement('canvas');
  c.width = 13 * k;
  c.height = rows.length * k;
  c.style.width = `${c.width / dpr}px`;
  c.style.height = `${c.height / dpr}px`;
  c.setAttribute('aria-hidden', 'true');
  const ctx = c.getContext('2d');
  if (!ctx) return c;
  const color: Record<string, string> = { '#': PALETTE.white, w: PALETTE.ice, x: PALETTE.orange };
  rows.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (ch in color) {
        ctx.fillStyle = color[ch];
        ctx.fillRect(x * k, y * k, k, k);
      }
    }),
  );
  return c;
}

/** Wire the button and the M key to the audio manager; announce the change in the hidden live region. */
export function setupSound(btn: HTMLButtonElement, live: HTMLElement, audio: AudioManager, win: Window): void {
  const draw = () => {
    const on = !audio.isMuted();
    const words = document.createElement('span');
    words.className = 'sr-only';
    words.textContent = TXT.chrome.sound;
    btn.replaceChildren(speakerIcon(on), pixelLabel(on ? TXT.chrome.soundOn : TXT.chrome.soundOff, 10, PALETTE.ice), words);
    btn.setAttribute('aria-pressed', String(on));
  };
  draw();
  audio.onChange(draw);
  const flip = () => {
    live.textContent = '';
    live.textContent = audio.toggle();
  };
  btn.addEventListener('click', flip);
  win.addEventListener('keydown', (e) => {
    if (e.key !== 'm' && e.key !== 'M') return;
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    const t = e.target as HTMLElement | null;
    if (t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement) return;
    e.preventDefault();
    flip();
  });
}
