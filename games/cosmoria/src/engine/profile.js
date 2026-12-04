// A player's profile: Dew, the Cosmi they own and the team they battle with.
// Plain data, so it can be saved to a file now and moved to a server later.
// Every function returns a new profile instead of changing the old one.

import { CLASSES } from '../data/classes.js';
import { SEED_PRICE, STARTER_DEW, hatchSeed, seedName } from './seeds.js';
import { canNest, nestCost, nest } from './breeding.js';
import { ROWS, arrangeRows } from './battle.js';

export const PROFILE_VERSION = 1;
export const TEAM_SIZE = 3;
export const REWARDS = { win: 50, draw: 25, loss: 15 };
// Dew per battle by AI difficulty. Veteran opponents pay 20% more.
export const REWARD_TABLE = { easy: { win: 30, draw: 15, loss: 10 }, normal: REWARDS, hard: { win: 80, draw: 40, loss: 20 } };
export const VETERAN_BONUS = 1.2;
export const AI_LEVELS = ['easy', 'normal', 'hard'];
// A Gene Lens reveals one Cosmi's hidden genes for good. New Wardens get one free.
export const GENE_LENS_PRICE = 60;

export function rewardFor(result, level = 'normal', tier = 'rookie') {
  const base = (REWARD_TABLE[level] || REWARDS)[result];
  return Math.round((base * (tier === 'veteran' ? VETERAN_BONUS : 1)) / 5) * 5;
}

export function newProfile(now = Date.now()) {
  return {
    version: PROFILE_VERSION,
    created: now,
    dew: STARTER_DEW,
    nextId: 1,
    collection: [],
    team: [],
    record: { wins: 0, losses: 0, draws: 0 },
    seedsBought: 0,
    aiLevel: 'normal',
    inventory: { geneLens: 1 },
    nestsMade: 0,
    story: { cleared: [] },
    // Sound starts off; the player turns it on with the speaker button.
    settings: { sound: false },
  };
}

// Brings an older or damaged save up to the current shape, or starts fresh if it is unreadable.
export function upgradeProfile(data) {
  if (!data || typeof data !== 'object' || !Array.isArray(data.collection)) return newProfile();
  const fresh = newProfile(data.created || Date.now());
  const p = { ...fresh, ...data, record: { ...fresh.record, ...(data.record || {}) }, inventory: { ...fresh.inventory, ...(data.inventory || {}) }, story: { ...fresh.story, ...(data.story || {}) }, settings: { ...fresh.settings, ...(data.settings || {}) }, version: PROFILE_VERSION };
  const owned = new Set(p.collection.map((c) => c.id));
  p.team = arrangeRows((p.team || []).filter((m) => owned.has(m.id)).slice(0, TEAM_SIZE));
  return p;
}

export const findCosmi = (profile, id) => profile.collection.find((c) => c.id === id);

// Buys one star-seed of a class and hatches it. Returns { profile, cosmi } or { error }.
export function buySeed(profile, cls, rng, now = Date.now()) {
  if (!CLASSES[cls]) return { error: 'Unknown seed.' };
  if (profile.dew < SEED_PRICE) return { error: `Not enough Dew. A seed costs ${SEED_PRICE}.` };
  const id = `cosmi-${profile.nextId}`;
  const cosmi = { ...hatchSeed(cls, rng, { id }), born: now };
  let team = profile.team;
  // The first three Cosmi join the team on their own: front, then middle, then back.
  team = addToTeam(team, id);
  return {
    cosmi,
    profile: { ...profile, dew: profile.dew - SEED_PRICE, nextId: profile.nextId + 1, seedsBought: profile.seedsBought + 1, collection: [...profile.collection, cosmi], team },
  };
}

// Adds a Cosmi to the team or takes it out. Each row holds one Cosmi; the others close up.
export function toggleTeam(profile, id) {
  if (!findCosmi(profile, id)) return profile;
  if (profile.team.some((m) => m.id === id)) {
    return { ...profile, team: arrangeRows(profile.team.filter((m) => m.id !== id)) };
  }
  if (profile.team.length >= TEAM_SIZE) return profile;
  return { ...profile, team: addToTeam(profile.team, id) };
}

// Moves a team member to a row; whoever stood there swaps into its old row.
export function setRow(profile, id, row) {
  const me = profile.team.find((m) => m.id === id);
  if (!me || !ROWS.includes(row) || me.row === row) return profile;
  const from = me.row;
  return { ...profile, team: arrangeRows(profile.team.map((m) => (m.id === id ? { ...m, row } : m.row === row ? { ...m, row: from } : m))) };
}

export const setFront = (profile, id) => setRow(profile, id, 'front');

// Puts a Cosmi in a row (drag and drop). A team member swaps rows with whoever stands there;
// a Cosmi from the collection takes the row, and whoever stood there leaves the team.
export function placeInTeam(profile, id, row) {
  if (!findCosmi(profile, id) || !ROWS.includes(row)) return profile;
  if (profile.team.some((m) => m.id === id)) {
    const free = !profile.team.some((m) => m.row === row);
    return free ? { ...profile, team: arrangeRows(profile.team.map((m) => (m.id === id ? { ...m, row } : m))) } : setRow(profile, id, row);
  }
  const team = profile.team.filter((m) => m.row !== row);
  if (team.length >= TEAM_SIZE) return profile;
  return { ...profile, team: arrangeRows([...team, { id, row }]) };
}

export function renameCosmi(profile, id, name) {
  const clean = String(name).replace(/\s+/g, ' ').trim().slice(0, 16);
  if (!clean) return profile;
  return { ...profile, collection: profile.collection.map((c) => (c.id === id ? { ...c, name: clean } : c)) };
}

export const teamReady = (profile) => profile.team.length === TEAM_SIZE;

// The team in the shape the battle engine expects: [{ cosmi, row }], front Cosmi first.
export function teamRosterOf(profile) {
  return arrangeRows(profile.team.map((m) => ({ cosmi: findCosmi(profile, m.id), row: m.row })).filter((m) => m.cosmi));
}

// Dew for finishing a battle. result is 'win', 'loss' or 'draw'.
export function rewardBattle(profile, result, level = 'normal', tier = 'rookie') {
  const key = result === 'win' ? 'wins' : result === 'loss' ? 'losses' : 'draws';
  return { ...profile, dew: profile.dew + rewardFor(result, level, tier), record: { ...profile.record, [key]: profile.record[key] + 1 } };
}

export function setAiLevel(profile, level) {
  return AI_LEVELS.includes(level) && level !== profile.aiLevel ? { ...profile, aiLevel: level } : profile;
}

// ---------- Nesting ----------

// New members take the first free row.
function addToTeam(team, id) {
  if (team.length >= TEAM_SIZE) return team;
  const free = ROWS.find((r) => !team.some((m) => m.row === r)) || 'back';
  return arrangeRows([...team, { id, row: free }]);
}

// Why this pair can't nest right now (rules or Dew), or null.
export function nestBlock(profile, idA, idB) {
  const a = findCosmi(profile, idA), b = findCosmi(profile, idB);
  if (!a || !b) return 'Pick two Cosmi.';
  const rule = canNest(a, b);
  if (rule) return rule;
  const cost = nestCost(a, b);
  if (profile.dew < cost) return `Not enough Dew: this pair costs ${cost}, you have ${profile.dew}.`;
  return null;
}

// Nests two Cosmi from the collection. The child hatches at once in this build.
// Returns { profile, child, cost } or { error }.
export function nestPair(profile, idA, idB, rng, now = Date.now()) {
  const error = nestBlock(profile, idA, idB);
  if (error) return { error };
  const a = findCosmi(profile, idA), b = findCosmi(profile, idB);
  const id = `cosmi-${profile.nextId}`;
  const { child, cost, parents: [a2, b2] } = nest(a, b, rng, { id });
  const baby = { ...child, name: seedName(child.body, rng), born: now };
  const collection = [...profile.collection.map((c) => (c.id === a.id ? a2 : c.id === b.id ? b2 : c)), baby];
  return {
    child: baby,
    cost,
    profile: { ...profile, dew: profile.dew - cost, nextId: profile.nextId + 1, nestsMade: (profile.nestsMade || 0) + 1, collection, team: addToTeam(profile.team, id) },
  };
}

export function buyGeneLens(profile) {
  if (profile.dew < GENE_LENS_PRICE) return profile;
  return { ...profile, dew: profile.dew - GENE_LENS_PRICE, inventory: { ...profile.inventory, geneLens: (profile.inventory.geneLens || 0) + 1 } };
}

// Uses a Gene Lens on a Cosmi so its hidden genes show from now on.
export function useGeneLens(profile, id) {
  const c = findCosmi(profile, id);
  if (!c || c.lensed || !(profile.inventory.geneLens > 0)) return profile;
  return {
    ...profile,
    inventory: { ...profile.inventory, geneLens: profile.inventory.geneLens - 1 },
    collection: profile.collection.map((x) => (x.id === id ? { ...x, lensed: true } : x)),
  };
}
