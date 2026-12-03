// Body parts for Cosmoria. Four slots give a battle card (maw, horn, back, tail).
// Two slots are looks and stats only (eyes, crest).
// First playable set: 8 classes x 4 card slots x 2 options = 64 card parts,
// plus energy parts as a third option for Root, Tide, Spark and Solar.

export const CARD_SLOTS = ['maw', 'horn', 'back', 'tail'];
export const LOOK_SLOTS = ['eyes', 'crest'];
export const SLOTS = [...CARD_SLOTS, ...LOOK_SLOTS];

// Effect shapes understood by the battle engine:
//   { status: 'scorched', on: 'target' | 'self' | 'ally' | 'allies' }
//   { heal: 30, on: 'self' | 'ally' }            ally = the living ally with the lowest health
//   { shieldTo: 'ally' | 'allies' }              card's shield goes to an ally or all allies instead of self
//   { drainEnergy: 1 }                           enemy loses energy, at most once per side per round
//   { draw: 1, combo: true }                     draw cards (only if part of a combo when combo is true)
//   { bonusVs: 'scorched', pct: 50 }             extra damage if the target has that status
//   { targetBack: true }                         aims at the back row first
//   { pierce: true }                             ignores shields
//   { splash: 20 }                               also hits another enemy for this much
//   { gainEnergy: 1 }                            your side gains energy now (kept for later rounds, up to the max)

// [class, slot, option, part name, card name, energy, damage, shield, effect]
const CARD_ROWS = [
  // Root: healing, shields, outlasting
  ['root', 'maw', 1, 'Sap Lips', 'Sap Sip', 1, 40, 0, { heal: 30, on: 'self' }],
  ['root', 'maw', 2, 'Clover Mouth', 'Clover Chew', 1, 55, 10, null],
  ['root', 'horn', 1, 'Toadstool Cap', 'Toadstool Bonk', 1, 60, 20, null],
  ['root', 'horn', 2, 'Thorn Sprig', 'Thorn Jab', 1, 70, 0, null],
  ['root', 'back', 1, 'Bark Plates', 'Bark Coat', 1, 0, 80, { shieldTo: 'ally' }],
  ['root', 'back', 2, 'Fern Frond', 'Fern Shelter', 1, 0, 20, { heal: 60, on: 'ally' }],
  ['root', 'tail', 1, 'Creeper Vine', 'Vine Snare', 1, 30, 10, { status: 'rooted', on: 'target' }],
  ['root', 'tail', 2, 'Moss Tuft', 'Moss Swipe', 1, 50, 30, null],
  // Stone: tank, protect allies
  ['stone', 'maw', 1, 'Gravel Jaw', 'Gravel Chomp', 1, 70, 10, null],
  ['stone', 'maw', 2, 'Flint Teeth', 'Flint Bite', 1, 50, 0, { pierce: true }],
  ['stone', 'horn', 1, 'Geode Spur', 'Geode Ram', 2, 120, 40, null],
  ['stone', 'horn', 2, 'Quartz Nub', 'Quartz Knock', 1, 50, 30, { status: 'dazed', on: 'target' }],
  ['stone', 'back', 1, 'Shale Ridge', 'Shale Wall', 2, 0, 60, { shieldTo: 'allies' }],
  ['stone', 'back', 2, 'Boulder Shell', 'Boulder Guard', 1, 0, 100, null],
  ['stone', 'tail', 1, 'Pebble Club', 'Pebble Smash', 1, 60, 20, null],
  ['stone', 'tail', 2, 'Slate Tail', 'Slate Sweep', 2, 100, 30, null],
  // Tide: control, Soaked, draining energy
  ['tide', 'maw', 1, 'Bubble Gills', 'Bubble Burp', 1, 40, 20, { status: 'soaked', on: 'target' }],
  ['tide', 'maw', 2, 'Eel Mouth', 'Eel Nip', 1, 60, 0, { heal: 20, on: 'self' }],
  ['tide', 'horn', 1, 'Coral Prong', 'Coral Jab', 1, 70, 0, null],
  ['tide', 'horn', 2, 'Shell Spike', 'Shell Poke', 1, 50, 20, { status: 'dazed', on: 'target' }],
  ['tide', 'back', 1, 'Kelp Sail', 'Undertow', 1, 30, 30, { drainEnergy: 1 }],
  ['tide', 'back', 2, 'Pearl Dome', 'Pearl Ward', 1, 0, 70, { shieldTo: 'ally' }],
  ['tide', 'tail', 1, 'Ripple Fin', 'Mist Veil', 1, 0, 40, { status: 'shrouded', on: 'self' }],
  ['tide', 'tail', 2, 'Wave Fin', 'Wave Slap', 1, 60, 10, null],
  // Gale: fast strikes on the back row
  ['gale', 'maw', 1, 'Beak Snap', 'Peck', 1, 60, 0, null],
  ['gale', 'maw', 2, 'Whistle Beak', 'Shrill Call', 1, 30, 0, { status: 'spooked', on: 'target' }],
  ['gale', 'horn', 1, 'Dive Talon', 'Dive Strike', 1, 60, 0, { targetBack: true }],
  ['gale', 'horn', 2, 'Crest Plume', 'Plume Lance', 2, 110, 0, { targetBack: true }],
  ['gale', 'back', 1, 'Kite Wings', 'Tailwind', 1, 30, 0, { status: 'rallied', on: 'self' }],
  ['gale', 'back', 2, 'Feather Cloak', 'Feather Guard', 1, 0, 60, null],
  ['gale', 'tail', 1, 'Streamer Tail', 'Gust Flick', 0, 30, 0, null],
  ['gale', 'tail', 2, 'Swallow Tail', 'Swoop', 1, 70, 0, null],
  // Ember: burst damage, Scorched
  ['ember', 'maw', 1, 'Ash Fangs', 'Ash Snap', 1, 60, 0, { status: 'scorched', on: 'target' }],
  ['ember', 'maw', 2, 'Cinder Grin', 'Cinder Spit', 1, 70, 0, null],
  ['ember', 'horn', 1, 'Kindle Spike', 'Kindle Strike', 2, 140, 0, null],
  ['ember', 'horn', 2, 'Ember Horn', 'Flare Butt', 1, 65, 10, null],
  ['ember', 'back', 1, 'Ember Mane', 'Stoke', 1, 0, 30, { status: 'rallied', on: 'self' }],
  ['ember', 'back', 2, 'Coal Ridge', 'Coal Wall', 1, 20, 60, null],
  ['ember', 'tail', 1, 'Lantern Tail', 'Lantern Flick', 1, 50, 0, { bonusVs: 'scorched', pct: 50 }],
  ['ember', 'tail', 2, 'Fuse Tail', 'Fuse Whip', 2, 90, 0, { status: 'scorched', on: 'target' }],
  // Spark: combos, card draw, chains
  ['spark', 'maw', 1, 'Static Mandible', 'Zap Bite', 1, 55, 0, { draw: 1, combo: true }],
  ['spark', 'maw', 2, 'Buzz Jaw', 'Buzz Chomp', 1, 65, 0, null],
  ['spark', 'horn', 1, 'Antenna Rod', 'Arc Jolt', 1, 50, 0, { status: 'dazed', on: 'target' }],
  ['spark', 'horn', 2, 'Volt Horn', 'Volt Spear', 2, 110, 0, { draw: 1, combo: true }],
  ['spark', 'back', 1, 'Beetle Shell', 'Charge Shell', 1, 0, 50, { draw: 1 }],
  ['spark', 'back', 2, 'Coil Wings', 'Coil Up', 1, 0, 40, { status: 'rallied', on: 'self' }],
  ['spark', 'tail', 1, 'Static Whip', 'Static Lash', 1, 50, 0, { draw: 1, combo: true }],
  ['spark', 'tail', 2, 'Spark Tail', 'Chain Spark', 1, 40, 0, { splash: 30 }],
  // Solar: strong early, heals and Rallies allies
  ['solar', 'maw', 1, 'Sunny Smile', 'Warm Glow', 1, 0, 30, { heal: 50, on: 'ally' }],
  ['solar', 'maw', 2, 'Flare Mouth', 'Solar Bite', 1, 60, 0, null],
  ['solar', 'horn', 1, 'Ray Crown', 'Dawnburst', 2, 120, 0, null],
  ['solar', 'horn', 2, 'Prism Horn', 'Prism Beam', 1, 60, 10, null],
  ['solar', 'back', 1, 'Halo Ring', 'Halo Guard', 1, 0, 60, { shieldTo: 'ally' }],
  ['solar', 'back', 2, 'Sun Fan', 'Rally Light', 2, 0, 30, { status: 'rallied', on: 'allies' }],
  ['solar', 'tail', 1, 'Star Tail', 'Star Flick', 1, 50, 10, null],
  ['solar', 'tail', 2, 'Comet Plume', 'Sunflare', 1, 40, 0, { status: 'scorched', on: 'target' }],
  // Lunar: strong late, Shrouded and Spooked tricks
  ['lunar', 'maw', 1, 'Hush Mouth', 'Night Whisper', 1, 30, 0, { status: 'spooked', on: 'target' }],
  ['lunar', 'maw', 2, 'Fang Crescent', 'Moon Bite', 1, 65, 0, null],
  ['lunar', 'horn', 1, 'Crescent Horn', 'Crescent Slash', 2, 115, 0, null],
  ['lunar', 'horn', 2, 'Silver Tip', 'Silver Pierce', 1, 55, 0, { pierce: true }],
  ['lunar', 'back', 1, 'Moth Wings', 'Night Veil', 1, 0, 40, { status: 'shrouded', on: 'self' }],
  ['lunar', 'back', 2, 'Dusk Mantle', 'Dusk Shroud', 1, 0, 70, null],
  ['lunar', 'tail', 1, 'Shadow Tail', 'Shade Whip', 1, 50, 0, { status: 'dazed', on: 'target' }],
  ['lunar', 'tail', 2, 'Eclipse Tail', 'Eclipse Lash', 1, 45, 0, { targetBack: true }],
  // Energy parts: these cards give energy back, so a team can save up for big cards.
  ['root', 'back', 3, 'Sapwell Bark', 'Sap Well', 0, 0, 0, { heal: 20, on: 'self', gainEnergy: 1 }],
  ['tide', 'tail', 3, 'Siphon Fin', 'Riptide Siphon', 1, 40, 0, { gainEnergy: 1 }],
  ['spark', 'back', 3, 'Dynamo Shell', 'Overcharge', 0, 0, 20, { gainEnergy: 1 }],
  ['solar', 'horn', 3, 'Sun Antenna', 'Solar Charge', 1, 20, 0, { gainEnergy: 2 }],
];

// [class, slot, option, part name]
const LOOK_ROWS = [
  ['root', 'eyes', 1, 'Dewdrop Eyes'], ['root', 'eyes', 2, 'Sleepy Bud Eyes'],
  ['root', 'crest', 1, 'Sprout Tuft'], ['root', 'crest', 2, 'Leaf Crown'],
  ['stone', 'eyes', 1, 'Pebble Eyes'], ['stone', 'eyes', 2, 'Gem Eyes'],
  ['stone', 'crest', 1, 'Rubble Crest'], ['stone', 'crest', 2, 'Crystal Fringe'],
  ['tide', 'eyes', 1, 'Bubble Eyes'], ['tide', 'eyes', 2, 'Pearl Eyes'],
  ['tide', 'crest', 1, 'Splash Crest'], ['tide', 'crest', 2, 'Foam Curl'],
  ['gale', 'eyes', 1, 'Hawk Eyes'], ['gale', 'eyes', 2, 'Breeze Eyes'],
  ['gale', 'crest', 1, 'Plume Tuft'], ['gale', 'crest', 2, 'Cloud Puff'],
  ['ember', 'eyes', 1, 'Coal Eyes'], ['ember', 'eyes', 2, 'Smolder Eyes'],
  ['ember', 'crest', 1, 'Flicker Crest'], ['ember', 'crest', 2, 'Smoke Curl'],
  ['spark', 'eyes', 1, 'Buzz Eyes'], ['spark', 'eyes', 2, 'Compound Eyes'],
  ['spark', 'crest', 1, 'Antenna Pair'], ['spark', 'crest', 2, 'Static Fuzz'],
  ['solar', 'eyes', 1, 'Sunbeam Eyes'], ['solar', 'eyes', 2, 'Dawn Eyes'],
  ['solar', 'crest', 1, 'Ray Spikes'], ['solar', 'crest', 2, 'Corona'],
  ['lunar', 'eyes', 1, 'Moonlit Eyes'], ['lunar', 'eyes', 2, 'Starry Eyes'],
  ['lunar', 'crest', 1, 'Moth Feelers'], ['lunar', 'crest', 2, 'Night Wisp'],
];

export const partId = (cls, slot, option) => `${cls}-${slot}-${option}`;

export const PARTS = {};
for (const [cls, slot, option, name, cardName, cost, damage, shield, effect] of CARD_ROWS) {
  const id = partId(cls, slot, option);
  PARTS[id] = { id, class: cls, slot, name, card: { id, name: cardName, class: cls, cost, damage, shield, effect: effect || null } };
}
for (const [cls, slot, option, name] of LOOK_ROWS) {
  const id = partId(cls, slot, option);
  PARTS[id] = { id, class: cls, slot, name, card: null };
}

export function getPart(id) {
  const part = PARTS[id];
  if (!part) throw new Error(`Unknown part: ${id}`);
  return part;
}

// All part ids of one class for one slot (used for random hidden genes).
export function partsFor(cls, slot) {
  return Object.values(PARTS).filter((p) => p.class === cls && p.slot === slot).map((p) => p.id);
}
