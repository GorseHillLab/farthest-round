/**
 * Every picture, by key. Scenes are 280 x 120, the travel strips 280 x 48, drawn from code in the 8-colour palette
 * (see `kit.ts`). Keys are stable: landmarks name them (see `index.ts`), and a test checks they all resolve.
 */
import type { ArtSpec } from '../layout';
import type { Gfx } from './gfx';
import {
  articles,
  dinnerHall,
  homeAgain,
  homePort,
  hutScene,
  lectureHall,
  logPage,
  penguins,
  plantFlag,
  quay,
  signpost,
  sledge,
  storeCounter,
  whalingStation,
} from './scenes-places';
import { besetNight, boatJourney, floes, iceCamp, lifeboat, packIce, rescue, shipCrushed, shipSail, titleArt } from './scenes-sea';
import { mapArt, strip } from './scenes-travel';

export type Scene = (g: Gfx, spec: ArtSpec) => void;

export const SCENES: Record<string, Scene> = {
  title: titleArt,
  'home-port': homePort,
  quay,
  articles,
  'ship-sail': shipSail,
  'pack-ice': packIce,
  'beset-night': besetNight,
  sledge,
  hut: hutScene,
  'whaling-station': whalingStation,
  'dinner-hall': dinnerHall,
  'lecture-hall': lectureHall,
  store: storeCounter,
  'ship-crushed': shipCrushed,
  'ice-camp': iceCamp,
  'boat-journey': boatJourney,
  lifeboat,
  rescue,
  penguins,
  flag: plantFlag,
  floes,
  signpost,
  'log-page': logPage,
  'home-again': homeAgain,
  map: mapArt,
  'strip-open': strip('open'),
  'strip-steady': strip('steady'),
  'strip-heavy': strip('heavy'),
  'strip-winter': strip('winter'),
};

/** Scenes shown in the picture gallery: all of them but the map. */
export const GALLERY: string[] = Object.keys(SCENES).filter((k) => k !== 'map');
