// Story progress: which stages are open and cleared, the enemy team for a stage, and its rewards.
// A stage opens once the one before it is cleared. The first clear pays the big reward.

import { STAGES, STAGE_LOSS_DEW, getStage } from '../data/story.js';
import { randomTeam } from '../data/starters.js';
import { createRng } from './rng.js';

export const clearedStages = (profile) => (profile.story && profile.story.cleared) || [];
export const isCleared = (profile, id) => clearedStages(profile).includes(id);
export const isUnlocked = (profile, id) => id === STAGES[0].id || isCleared(profile, id - 1);
// The furthest stage the player can play now.
export const currentStage = (profile) => STAGES.find((s) => !isCleared(profile, s.id)) || STAGES[STAGES.length - 1];

// The same Cosmi every time a stage is played.
export function stageTeam(stage) {
  const name = stage.boss ? `${stage.name} Guardians` : `${stage.name} Wilds`;
  return randomTeam(stage.foes.tier, createRng(stage.foes.seed), { classes: stage.foes.classes, name });
}

export function stageReward(profile, id, result) {
  const stage = getStage(id);
  if (result !== 'win') return result === 'draw' ? Math.round(STAGE_LOSS_DEW * 1.5) : STAGE_LOSS_DEW;
  return isCleared(profile, id) ? stage.reward.again : stage.reward.first;
}

// Records a finished stage battle. Returns { profile, dew, firstClear }.
export function finishStage(profile, id, result) {
  if (!getStage(id) || !isUnlocked(profile, id)) return { profile, dew: 0, firstClear: false };
  const dew = stageReward(profile, id, result);
  const firstClear = result === 'win' && !isCleared(profile, id);
  const key = result === 'win' ? 'wins' : result === 'loss' ? 'losses' : 'draws';
  const cleared = firstClear ? [...clearedStages(profile), id] : clearedStages(profile);
  return {
    dew, firstClear,
    profile: { ...profile, dew: profile.dew + dew, record: { ...profile.record, [key]: profile.record[key] + 1 }, story: { ...profile.story, cleared } },
  };
}
