/** The game loop: shows the right screen for the engine's phase until the voyage ends or the player leaves. */
import type { GameState } from '../../engine';
import { playMusic, playSting, setPaceTempo } from '../../audio/manager';
import { musicForScene, stingForExit } from '../../audio/scenes';
import { endScreen } from './end';
import { departureScreen, eventScreen, flushReports, offerScreen } from './events';
import { forkScreen, landmarkScreen, riverScreen } from './stops';
import { storeScreen } from './store';
import { trailScreen } from './trail';
import type { Game } from './common';
import { TXT } from '../text';
import type { Meta, SaveStore } from '../save';
import type { UI } from '../ui';

export function newSession(ui: UI, saves: SaveStore, state: GameState, meta: Meta): Game {
  return { ui, saves, meta, state, news: [], arrivedAt: null, reports: [] };
}

/** Play until the voyage ends ('ended') or the player leaves the ship ('left'; the save stays). */
export async function playGame(g: Game): Promise<'ended' | 'left'> {
  for (;;) {
    await flushReports(g);
    // an ending opens with its sting; the ending music waits until the sting has finished
    if (g.state.phase === 'ended') playSting(stingForExit(g.state.result?.exit));
    playMusic(musicForScene({ phase: g.state.phase, exit: g.state.result?.exit }));
    setPaceTempo(g.state.pace);
    switch (g.state.phase) {
      case 'store':
        await storeScreen(g, true);
        break;
      case 'trail':
        if ((await trailScreen(g)) === 'leave') {
          await g.ui.pause({ body: [TXT.save.saved] });
          return 'left';
        }
        break;
      case 'landmark':
        await landmarkScreen(g);
        break;
      case 'river':
        await riverScreen(g);
        break;
      case 'fork':
        await forkScreen(g);
        break;
      case 'event':
        await eventScreen(g);
        break;
      case 'departure':
        await departureScreen(g);
        break;
      case 'offer':
        await offerScreen(g);
        break;
      case 'ended':
        await endScreen(g);
        return 'ended';
    }
  }
}
