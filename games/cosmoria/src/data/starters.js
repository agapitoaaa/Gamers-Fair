// Starter Cosmi, starter teams and AI teams for the first playable.

import { SLOTS } from './parts.js';
import { createCosmi, genesFor } from '../engine/cosmi.js';
import { hatchSeed } from '../engine/seeds.js';
import { createRng } from '../engine/rng.js';

// shown: { slot: [class, option] } for slots that differ from the body class (option 1 by default).
// hidden: [Hidden I class, Hidden II class] used for every slot, so breeding has something to find.
function make(id, name, body, { shown = {}, option = 1, hidden = [body, body] } = {}) {
  const spec = {};
  for (const slot of SLOTS) {
    const [dc, dn] = shown[slot] || [body, option];
    spec[slot] = [dc, dn, hidden[0], 2, hidden[1], 1];
  }
  return createCosmi({ id, name, body, genes: genesFor(spec) });
}

export const STARTER_COSMI = [
  make('mossnub', 'Mossnub', 'root', { hidden: ['tide', 'root'] }),
  make('cobblepup', 'Cobblepup', 'stone', { shown: { tail: ['spark', 1], eyes: ['stone', 2] }, hidden: ['stone', 'spark'] }),
  make('puddlewisp', 'Puddlewisp', 'tide', { hidden: ['gale', 'tide'] }),
  make('cindermew', 'Cindermew', 'ember', { shown: { crest: ['gale', 1] }, hidden: ['ember', 'gale'] }),
  make('halopip', 'Halopip', 'solar', { hidden: ['solar', 'root'] }),
  make('mothlune', 'Mothlune', 'lunar', { shown: { maw: ['lunar', 2] }, hidden: ['lunar', 'tide'] }),
  make('zephling', 'Zephling', 'gale', { shown: { back: ['gale', 2], tail: ['gale', 2] }, hidden: ['gale', 'ember'] }),
  make('voltbit', 'Voltbit', 'spark', { shown: { horn: ['spark', 2], eyes: ['spark', 2] }, hidden: ['spark', 'stone'] }),
  make('fernlet', 'Fernlet', 'root', { option: 2, hidden: ['root', 'solar'] }),
];

export const AI_COSMI = [
  make('pebblet', 'Pebblet', 'stone', { option: 2, hidden: ['stone', 'root'] }),
  make('drizzle', 'Drizzle', 'tide', { option: 2, hidden: ['tide', 'lunar'] }),
  make('emberkit', 'Emberkit', 'ember', { option: 2, hidden: ['ember', 'spark'] }),
  make('buzzle', 'Buzzle', 'spark', { option: 2, hidden: ['spark', 'gale'] }),
  make('gustling', 'Gustling', 'gale', { option: 2, hidden: ['gale', 'tide'] }),
  make('duskmite', 'Duskmite', 'lunar', { option: 2, hidden: ['lunar', 'solar'] }),
];

// Rookie opponents are hatched from star-seeds by the same rules as a player's first team,
// so a new Warden meets teams of about their own strength. Fixed seeds keep them the same every game.
const hatched = (id, name, cls, seed) => hatchSeed(cls, createRng(seed), { id, name });
export const ROOKIE_COSMI = [
  hatched('sprigbean', 'Sprigbean', 'root', 11),
  hatched('ripplekit', 'Ripplekit', 'tide', 12),
  hatched('dawnpip', 'Dawnpip', 'solar', 13),
  hatched('gravelnub', 'Gravelnub', 'stone', 21),
  hatched('flickermew', 'Flickermew', 'ember', 22),
  hatched('gustlet', 'Gustlet', 'gale', 23),
];

const byId = Object.fromEntries([...STARTER_COSMI, ...AI_COSMI, ...ROOKIE_COSMI].map((c) => [c.id, c]));
export const getCosmi = (id) => byId[id];

// Each team lists [cosmi id, row]. The first Cosmi stands in front.
export const STARTER_TEAMS = [
  { id: 'hearth', name: 'Hearth Trio', members: [['cobblepup', 'front'], ['mossnub', 'back'], ['cindermew', 'back']] },
  { id: 'tidewatch', name: 'Tidewatch', members: [['puddlewisp', 'front'], ['zephling', 'back'], ['voltbit', 'back']] },
  { id: 'starfall', name: 'Starfall', members: [['fernlet', 'front'], ['halopip', 'back'], ['mothlune', 'back']] },
];

// tier: rookie teams are about as strong as a fresh hatch; veteran teams have every part in class.
export const AI_TEAMS = [
  { id: 'meadow-sprouts', name: 'Meadow Sprouts', tier: 'rookie', members: [['sprigbean', 'front'], ['ripplekit', 'back'], ['dawnpip', 'back']] },
  { id: 'dust-runners', name: 'Dust Runners', tier: 'rookie', members: [['gravelnub', 'front'], ['flickermew', 'back'], ['gustlet', 'back']] },
  { id: 'rootways-scouts', name: 'Rootways Scouts', tier: 'veteran', members: [['pebblet', 'front'], ['drizzle', 'back'], ['duskmite', 'back']] },
  { id: 'cinder-gang', name: 'Cinder Gang', tier: 'veteran', members: [['emberkit', 'front'], ['buzzle', 'back'], ['gustling', 'back']] },
];

export const ALL_TEAMS = [...STARTER_TEAMS, ...AI_TEAMS];

export function teamRoster(team) {
  return team.members.map(([id, row]) => ({ cosmi: getCosmi(id), row }));
}
