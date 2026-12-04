// Starter Cosmi, starter teams and AI teams for the first playable.

import { SLOTS } from './parts.js';
import { createCosmi, genesFor } from '../engine/cosmi.js';
import { hatchSeed } from '../engine/seeds.js';
import { cosmiStats } from '../engine/cosmi.js';
import { CLASSES } from './classes.js';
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
  { id: 'hearth', name: 'Hearth Trio', members: [['cobblepup', 'front'], ['mossnub', 'middle'], ['cindermew', 'back']] },
  { id: 'tidewatch', name: 'Tidewatch', members: [['puddlewisp', 'front'], ['zephling', 'middle'], ['voltbit', 'back']] },
  { id: 'starfall', name: 'Starfall', members: [['fernlet', 'front'], ['halopip', 'middle'], ['mothlune', 'back']] },
];

// tier: rookie teams are about as strong as a fresh hatch; veteran teams have every part in class.
export const AI_TEAMS = [
  { id: 'meadow-sprouts', name: 'Meadow Sprouts', tier: 'rookie', members: [['sprigbean', 'front'], ['ripplekit', 'middle'], ['dawnpip', 'back']] },
  { id: 'dust-runners', name: 'Dust Runners', tier: 'rookie', members: [['gravelnub', 'front'], ['flickermew', 'middle'], ['gustlet', 'back']] },
  { id: 'rootways-scouts', name: 'Rootways Scouts', tier: 'veteran', members: [['pebblet', 'front'], ['drizzle', 'middle'], ['duskmite', 'back']] },
  { id: 'cinder-gang', name: 'Cinder Gang', tier: 'veteran', members: [['emberkit', 'front'], ['buzzle', 'middle'], ['gustling', 'back']] },
];

export const ALL_TEAMS = [...STARTER_TEAMS, ...AI_TEAMS];

export function teamRoster(team) {
  return team.members.map(([id, row]) => ({ cosmi: getCosmi(id), row }));
}

// ---------- Random opponents ----------
// The player picks a tier, and a fresh team is rolled at battle start.
// Rookie: hatched by the same rules as a player's seeds. Veteran: every shown part in class.
export const FOE_TIERS = {
  rookie: { name: 'Rookie', blurb: 'Three fresh hatches, about as strong as a new team.' },
  veteran: { name: 'Veteran', blurb: 'Every part matches its class. Tougher, and pays 20% more Dew.' },
};

const TEAM_WORDS = [
  ['Wandering', 'Hollow', 'Mossy', 'Starlit', 'Rowdy', 'Drifting', 'Thorny', 'Quiet', 'Rusty', 'Misty', 'Brave', 'Sly'],
  ['Sprouts', 'Runners', 'Scouts', 'Gang', 'Wardens', 'Drifters', 'Band', 'Pack', 'Crew', 'Rangers', 'Nomads', 'Seekers'],
];

// classes and name can be fixed (story stages); otherwise both are rolled.
export function randomTeam(tier, rng, { classes: fixed, name: fixedName } = {}) {
  if (!FOE_TIERS[tier]) throw new Error(`Unknown tier: ${tier}`);
  const classes = fixed || rng.shuffle(Object.keys(CLASSES)).slice(0, 3);
  const opts = tier === 'veteran' ? { shownMatch: 1 } : {};
  const cosmi = classes.map((cls, i) => hatchSeed(cls, rng, { ...opts, id: `foe-${i}` }));
  // The sturdiest Cosmi stands in front, the next sturdiest in the middle.
  cosmi.sort((a, b) => cosmiStats(b).vigor - cosmiStats(a).vigor);
  const name = fixedName || `${rng.pick(TEAM_WORDS[0])} ${rng.pick(TEAM_WORDS[1])}`;
  return {
    name, tier,
    roster: cosmi.map((c, i) => ({ cosmi: c, row: ['front', 'middle', 'back'][i] })),
  };
}
