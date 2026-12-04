// A player's profile: Dew, the Cosmi they own and the team they battle with.
// Plain data, so it can be saved to a file now and moved to a server later.
// Every function returns a new profile instead of changing the old one.

import { CLASSES } from '../data/classes.js';
import { SEED_PRICE, STARTER_DEW, hatchSeed } from './seeds.js';

export const PROFILE_VERSION = 1;
export const TEAM_SIZE = 3;
export const REWARDS = { win: 50, draw: 25, loss: 15 };
// Dew per battle by AI difficulty. Veteran opponents pay 20% more.
export const REWARD_TABLE = { easy: { win: 30, draw: 15, loss: 10 }, normal: REWARDS, hard: { win: 80, draw: 40, loss: 20 } };
export const VETERAN_BONUS = 1.2;
export const AI_LEVELS = ['easy', 'normal', 'hard'];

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
  };
}

// Brings an older or damaged save up to the current shape, or starts fresh if it is unreadable.
export function upgradeProfile(data) {
  if (!data || typeof data !== 'object' || !Array.isArray(data.collection)) return newProfile();
  const fresh = newProfile(data.created || Date.now());
  const p = { ...fresh, ...data, record: { ...fresh.record, ...(data.record || {}) }, version: PROFILE_VERSION };
  const owned = new Set(p.collection.map((c) => c.id));
  p.team = (p.team || []).filter((m) => owned.has(m.id)).slice(0, TEAM_SIZE);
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
  // The first three Cosmi join the team on their own, the first one in front.
  if (team.length < TEAM_SIZE) team = [...team, { id, row: team.some((m) => m.row === 'front') ? 'back' : 'front' }];
  return {
    cosmi,
    profile: { ...profile, dew: profile.dew - SEED_PRICE, nextId: profile.nextId + 1, seedsBought: profile.seedsBought + 1, collection: [...profile.collection, cosmi], team },
  };
}

// Adds a Cosmi to the team or takes it out. The team never has more than one Cosmi in front.
export function toggleTeam(profile, id) {
  if (!findCosmi(profile, id)) return profile;
  if (profile.team.some((m) => m.id === id)) {
    let team = profile.team.filter((m) => m.id !== id);
    if (team.length && !team.some((m) => m.row === 'front')) team = team.map((m, i) => ({ ...m, row: i === 0 ? 'front' : 'back' }));
    return { ...profile, team };
  }
  if (profile.team.length >= TEAM_SIZE) return profile;
  const row = profile.team.some((m) => m.row === 'front') ? 'back' : 'front';
  return { ...profile, team: [...profile.team, { id, row }] };
}

// Moves a team member to the front row; whoever was in front moves to the back.
export function setFront(profile, id) {
  if (!profile.team.some((m) => m.id === id)) return profile;
  return { ...profile, team: profile.team.map((m) => ({ ...m, row: m.id === id ? 'front' : 'back' })) };
}

export function renameCosmi(profile, id, name) {
  const clean = String(name).replace(/\s+/g, ' ').trim().slice(0, 16);
  if (!clean) return profile;
  return { ...profile, collection: profile.collection.map((c) => (c.id === id ? { ...c, name: clean } : c)) };
}

export const teamReady = (profile) => profile.team.length === TEAM_SIZE;

// The team in the shape the battle engine expects: [{ cosmi, row }], front Cosmi first.
export function teamRosterOf(profile) {
  return profile.team
    .map((m) => ({ cosmi: findCosmi(profile, m.id), row: m.row }))
    .filter((m) => m.cosmi)
    .sort((a, b) => (a.row === 'front' ? -1 : 0) - (b.row === 'front' ? -1 : 0));
}

// Dew for finishing a battle. result is 'win', 'loss' or 'draw'.
export function rewardBattle(profile, result, level = 'normal', tier = 'rookie') {
  const key = result === 'win' ? 'wins' : result === 'loss' ? 'losses' : 'draws';
  return { ...profile, dew: profile.dew + rewardFor(result, level, tier), record: { ...profile.record, [key]: profile.record[key] + 1 } };
}

export function setAiLevel(profile, level) {
  return AI_LEVELS.includes(level) && level !== profile.aiLevel ? { ...profile, aiLevel: level } : profile;
}
