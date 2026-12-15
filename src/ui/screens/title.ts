/** The title menu, "Learn about the voyage", and the start of a new or saved voyage. */
import { newGame } from '../../engine';
import { playMusic } from '../../audio/manager';
import { GAME_TAGLINE, GAME_TITLE, HISTORY } from '../../content';
import type { Line } from '../layout';
import type { SaveStore } from '../save';
import { TXT } from '../text';
import type { UI } from '../ui';
import { items } from './common';
import { shipLogScreen } from './end';
import { newSession, playGame } from './game';
import { runSetup } from './setup';

export type TitleChoice = 'begin' | 'learn' | 'log' | 'continue' | 'quit';
const ORDER: TitleChoice[] = ['begin', 'learn', 'log', 'continue', 'quit'];

export async function titleMenu(ui: UI): Promise<TitleChoice> {
  const T = TXT.title;
  playMusic('title');
  const body: Line[] = [{ text: GAME_TAGLINE, color: 'ice', center: true }, { text: TXT.byline, color: 'violet', center: true }, { text: T.soundHint, color: 'amber', center: true }];
  // the picture carries the title in big letters, so there is no name plate
  const i = await ui.menu({ title: GAME_TITLE.toUpperCase(), hideTitle: true, art: 'title', body }, items([T.begin, T.learn, T.log, T.cont, T.quit]));
  return ORDER[i];
}

export async function learnScreen(ui: UI): Promise<void> {
  const arts = ['ship-sail', 'pack-ice', 'boat-journey', 'rescue', 'penguins', 'log-page'];
  await ui.pause({ title: HISTORY.title, art: 'ship-sail', body: [TXT.learn.intro, '', { text: TXT.learn.keys, color: 'ice' }] });
  for (const [i, page] of HISTORY.pages.entries()) {
    await ui.pause({ title: page.title, art: arts[i % arts.length], body: page.text.flatMap((t) => [t, '']) });
  }
  await ui.pause({ title: TXT.learn.leadership, art: 'ice-camp', body: HISTORY.leadership.flatMap((l) => [{ text: l.title, color: 'amber' as const }, l.text, '']) });
  await ui.pause({ body: [{ text: HISTORY.sources, color: 'ice' }] });
}

export interface AppOptions {
  ui: UI;
  saves: SaveStore;
  /** A fresh seed for a new voyage (the browser uses Math.random; tests pass a fixed one). */
  seed: () => number;
}

/** Offer a saved voyage, then loop on the title screen forever (a browser tab has no real "quit"). */
export async function runApp(app: AppOptions): Promise<void> {
  const { ui, saves } = app;
  const resume = async (): Promise<void> => {
    const data = saves.load();
    if (!data) {
      await ui.pause({ body: [TXT.title.noSave] });
      return;
    }
    await playGame(newSession(ui, saves, data.state, data.meta));
  };

  const existing = saves.load();
  if (existing) {
    const yes = (await ui.menu(
      { title: TXT.save.resumeTitle, art: 'title', body: [TXT.save.resumeText(existing.state.companyName, existing.state.week), TXT.save.resumeAsk] },
      items([TXT.save.yes, TXT.save.no]),
      { cancel: 1 },
    )) === 0;
    if (yes) await resume();
  } else if (saves.hasSave()) {
    await ui.pause({ body: [TXT.save.broken] });
  }

  for (;;) {
    switch (await titleMenu(ui)) {
      case 'begin': {
        const seed = app.seed();
        const { setup, meta } = await runSetup(ui, seed);
        const state = newGame(setup, seed);
        saves.write({ state, meta });
        await playGame(newSession(ui, saves, state, meta));
        break;
      }
      case 'learn':
        await learnScreen(ui);
        break;
      case 'log':
        await shipLogScreen({ ui, saves });
        break;
      case 'continue':
        await resume();
        break;
      case 'quit':
        await ui.pause({ body: [TXT.title.quitText] });
        break;
    }
  }
}
