import type { Track } from '../track';
import { departure } from './departure';
import { gameover } from './gameover';
import { home } from './home';
import { ice } from './ice';
import { ipo } from './ipo';
import { outpost } from './outpost';
import { pitch } from './pitch';
import { sailing } from './sailing';
import { steady } from './steady';
import { stingLose, stingWin } from './stings';
import { title } from './title';

export const TRACKS = { title, sailing, outpost, ice, departure, pitch, ipo, steady, home, gameover, 'sting-win': stingWin, 'sting-lose': stingLose } as const;
export type MusicId = keyof typeof TRACKS;
export const MUSIC_IDS = Object.keys(TRACKS) as MusicId[];
export const trackOf = (id: MusicId): Track => TRACKS[id];
