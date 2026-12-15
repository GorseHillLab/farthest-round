/** A page of every picture (open the game with #gallery in the address). For checking the art. */
import { GALLERY, drawArt } from './art';
import { LOGICAL_WIDTH } from './minigames/types';

export async function showGallery(): Promise<void> {
  const app = document.getElementById('app');
  if (!app) return;
  app.replaceChildren();
  const wrap = document.createElement('div');
  wrap.className = 'gallery';
  for (const key of GALLERY) {
    const fig = document.createElement('figure');
    const c = document.createElement('canvas');
    c.width = LOGICAL_WIDTH;
    c.height = 88;
    const ctx = c.getContext('2d');
    if (ctx) drawArt(ctx, { key });
    const cap = document.createElement('figcaption');
    cap.textContent = key;
    fig.append(c, cap);
    wrap.append(fig);
  }
  app.append(wrap);
}
