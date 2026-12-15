/** Which music goes with which scene: pure, so it is tested. */
import type { MusicId } from './music';

export interface SceneInfo {
  phase: string;
  /** How the voyage ended, once `phase` is 'ended'. */
  exit?: string;
}

const ENDING: Record<string, MusicId> = {
  ipo: 'ipo',
  'everyone-home': 'home',
  acquisition: 'steady',
  'ramen-profitable': 'steady',
  zombie: 'gameover',
  shutdown: 'gameover',
};

/** The music for the game loop's current phase. */
export function musicForScene(s: SceneInfo): MusicId {
  switch (s.phase) {
    case 'trail':
      return 'sailing';
    case 'river':
    case 'fork':
    case 'event':
      return 'ice';
    case 'departure':
      return 'departure';
    case 'ended':
      return ENDING[s.exit ?? ''] ?? 'gameover';
    default:
      // the store, landmarks and outposts, offers
      return 'outpost';
  }
}
