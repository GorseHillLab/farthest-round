import { describe, expect, it } from 'vitest';
import { LANDMARKS } from '../src/content';
import { KNOWN, SCENES, artKeyFor, pictureKnown } from '../src/ui/art';

describe('pictures', () => {
  it('every landmark picture key resolves to a real picture', () => {
    for (const l of LANDMARKS) {
      expect(l.picture, `${l.id} has no picture`).toBeTruthy();
      expect(pictureKnown(l.picture!), `unknown picture key "${l.picture}" on ${l.id}`).toBe(true);
      expect(SCENES[artKeyFor(l.picture, l.kind)], `${l.id} resolves to no scene`).toBeTypeOf('function');
    }
  });

  it('every alias points at a real scene', () => {
    for (const [k, v] of Object.entries(KNOWN)) expect(SCENES[v], `${k} -> ${v}`).toBeTypeOf('function');
  });

  it('the voyage pictures have scenes of their own', () => {
    for (const key of ['ship-crushed', 'ice-camp', 'boat-journey', 'rescue', 'home-again']) expect(SCENES[key]).toBeTypeOf('function');
  });
});
