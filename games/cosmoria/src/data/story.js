// The first 10 story stages: a walk through the Hollowlands toward the crater where the star-seeds fell.
// Each stage has a fixed enemy team (same Cosmi every time), an AI level and Dew rewards.
// Stages 5 and 10 are boss fights. Seeds were picked so a fresh team wins about 85% of stage 1
// down to about 25% of stage 10 (check with tools in the README: npm run sim -- --story).

export const STAGES = [
  {
    id: 1, name: 'Sprout Hollow', region: 'Hollowlands',
    text: 'A star-seed has hatched near your camp. Three wild sprouts want to see what it can do.',
    foes: { classes: ['root', 'tide', 'gale'], tier: 'rookie', seed: 118 }, level: 'easy',
    reward: { first: 60, again: 20 }, x: 8, y: 78,
  },
  {
    id: 2, name: 'Mossy Path', region: 'Hollowlands',
    text: 'The trail is overgrown, and its keepers do not like visitors.',
    foes: { classes: ['root', 'stone', 'solar'], tier: 'rookie', seed: 229 }, level: 'easy',
    reward: { first: 70, again: 20 }, x: 20, y: 60,
  },
  {
    id: 3, name: 'Brook Crossing', region: 'Hollowlands',
    text: 'Slippery stones, fast water, and Cosmi who know every ripple.',
    foes: { classes: ['tide', 'gale', 'spark'], tier: 'rookie', seed: 303 }, level: 'normal',
    reward: { first: 80, again: 25 }, x: 32, y: 74,
  },
  {
    id: 4, name: 'Cinder Ridge', region: 'Hollowlands',
    text: 'Old fire scars mark the ridge. Something still smoulders up here.',
    foes: { classes: ['ember', 'spark', 'stone'], tier: 'rookie', seed: 416 }, level: 'normal',
    reward: { first: 90, again: 25 }, x: 44, y: 52,
  },
  {
    id: 5, name: 'Elderwick Gate', region: 'Elderwick', boss: true,
    text: 'The great tree\'s guardians stand at the gate. Only Wardens with strong bonds may pass.',
    foes: { classes: ['root', 'stone', 'lunar'], tier: 'veteran', seed: 506 }, level: 'normal',
    reward: { first: 200, again: 40 }, x: 54, y: 30,
  },
  {
    id: 6, name: 'Whisper Grove', region: 'Elderwick',
    text: 'Leaves hum with starlight. The grove\'s Cosmi move before you see them.',
    foes: { classes: ['gale', 'lunar', 'tide'], tier: 'rookie', seed: 601 }, level: 'hard',
    reward: { first: 110, again: 30 }, x: 64, y: 50,
  },
  {
    id: 7, name: 'Sunken Library', region: 'Elderwick',
    text: 'Roots have swallowed an old archive. Its keepers guard what the first Wardens wrote.',
    foes: { classes: ['tide', 'solar', 'stone'], tier: 'veteran', seed: 726 }, level: 'normal',
    reward: { first: 130, again: 30 }, x: 74, y: 72,
  },
  {
    id: 8, name: 'Ashfall Steps', region: 'Starfall Rim',
    text: 'The sky grows strange. Ash and stardust drift down together.',
    foes: { classes: ['ember', 'gale', 'solar'], tier: 'veteran', seed: 801 }, level: 'normal',
    reward: { first: 150, again: 35 }, x: 82, y: 50,
  },
  {
    id: 9, name: 'Comet Scar', region: 'Starfall Rim',
    text: 'A long burn across the land points to where the dying star broke apart. Its guardians are hard as the rock they sleep on.',
    foes: { classes: ['spark', 'stone', 'lunar'], tier: 'veteran', seed: 903 }, level: 'hard',
    reward: { first: 170, again: 40 }, x: 88, y: 28,
  },
  {
    id: 10, name: 'Starfall Crater', region: 'Starfall Rim', boss: true,
    text: 'At the crater\'s heart, the oldest Cosmi wait. They hatched from the first seeds that fell.',
    foes: { classes: ['solar', 'lunar', 'stone'], tier: 'veteran', seed: 1017 }, level: 'hard',
    reward: { first: 400, again: 60 }, x: 94, y: 10,
  },
];

export const STAGE_LOSS_DEW = 10;
export const getStage = (id) => STAGES.find((s) => s.id === id);
