// Star-seeds: bought in the shop, one kind per class. A seed hatches into a Cosmi of that class
// with random parts. Most parts match the class, some come from other classes, and the hidden
// genes are random too, so every hatch is a little different.

import { CLASSES } from '../data/classes.js';
import { SLOTS, partsFor } from '../data/parts.js';
import { createCosmi } from './cosmi.js';

export const SEED_PRICE = 100;
export const STARTER_DEW = 3 * SEED_PRICE;
// Chance that a shown part matches the seed's class (otherwise any class), and the same for Hidden I.
export const SHOWN_MATCH = 0.6;
export const HIDDEN_MATCH = 0.5;

const ALL_CLASSES = Object.keys(CLASSES);

const NAME_START = {
  root: ['Moss', 'Fern', 'Sprig', 'Bud', 'Clover', 'Bramble'],
  stone: ['Pebble', 'Cobble', 'Flint', 'Gravel', 'Quartz', 'Slate'],
  tide: ['Puddle', 'Ripple', 'Brook', 'Kelp', 'Drizzle', 'Pearl'],
  gale: ['Zephyr', 'Gust', 'Breeze', 'Plume', 'Wisp', 'Swift'],
  ember: ['Cinder', 'Ember', 'Ash', 'Kindle', 'Smolder', 'Flicker'],
  spark: ['Volt', 'Buzz', 'Zap', 'Static', 'Fizz', 'Jolt'],
  solar: ['Halo', 'Sunny', 'Dawn', 'Ray', 'Glimmer', 'Corona'],
  lunar: ['Moth', 'Dusk', 'Luna', 'Hush', 'Crescent', 'Gloam'],
};
const NAME_END = ['nub', 'pip', 'let', 'ling', 'bit', 'mew', 'puff', 'bean', 'kit', 'doo'];

export function seedName(cls, rng) {
  return rng.pick(NAME_START[cls]) + rng.pick(NAME_END);
}

const randomPart = (cls, slot, rng) => rng.pick(partsFor(cls, slot));
const pickClass = (cls, match, rng) => (rng.chance(match) ? cls : rng.pick(ALL_CLASSES));

// shownMatch: chance each shown part matches the class (1 = every part in class, for Veteran foes).
export function hatchSeed(cls, rng, { id, name, shownMatch = SHOWN_MATCH } = {}) {
  if (!CLASSES[cls]) throw new Error(`Unknown class: ${cls}`);
  const genes = {};
  for (const slot of SLOTS) {
    genes[slot] = {
      d: randomPart(pickClass(cls, shownMatch, rng), slot, rng),
      r1: randomPart(pickClass(cls, HIDDEN_MATCH, rng), slot, rng),
      r2: randomPart(rng.pick(ALL_CLASSES), slot, rng),
    };
  }
  return createCosmi({ id: id || `seed-${cls}`, name: name || seedName(cls, rng), body: cls, genes });
}
