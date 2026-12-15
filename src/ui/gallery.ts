/** A page of every picture (open the game with #gallery in the address). For checking the art. The loops run unless reduced motion is set. */
import { GALLERY, drawArt } from './art';
import { Gfx, Pixels } from './art/gfx';
import { LOGICAL_WIDTH } from './minigames/types';

export async function showGallery(): Promise<void> {
  const app = document.getElementById('app');
  if (!app) return;
  document.body.classList.add('gallery-page');
  app.replaceChildren();
  app.removeAttribute('id');
  const wrap = document.createElement('div');
  wrap.className = 'gallery';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pics: { key: string; strip: boolean; ctx: CanvasRenderingContext2D; px: Pixels; img: ImageData }[] = [];
  for (const key of GALLERY) {
    const strip = key.startsWith('strip-');
    const fig = document.createElement('figure');
    const c = document.createElement('canvas');
    c.width = LOGICAL_WIDTH;
    c.height = strip ? 48 : 120;
    c.style.height = `${(c.height / c.width) * 560}px`;
    const ctx = c.getContext('2d');
    const cap = document.createElement('figcaption');
    cap.textContent = key;
    fig.append(c, cap);
    wrap.append(fig);
    if (ctx) pics.push({ key, strip, ctx, px: new Pixels(c.width, c.height), img: ctx.createImageData(c.width, c.height) });
  }
  app.append(wrap);
  const t0 = performance.now();
  const paint = (now: number) => {
    const t = reduced ? 0 : (now - t0) / 1000;
    for (const p of pics) {
      drawArt(new Gfx(p.px, 0, 0, p.px.w, p.px.h, t), { key: p.key, rows: p.strip ? 6 : undefined, progress: 0.45, marks: [{ at: 0.2, done: true }, { at: 0.6, done: false }] });
      p.px.toRGBA(p.img.data);
      p.ctx.putImageData(p.img, 0, 0);
    }
    if (!reduced) setTimeout(() => requestAnimationFrame(paint), 90);
  };
  requestAnimationFrame(paint);
}
