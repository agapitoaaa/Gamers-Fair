// Runs whole battles with AI on both sides. Used by the in-app battle log,
// the command-line simulator, and balance checks.

import { createBattle, resolveRound, summary } from './battle.js';
import { aiPlan } from './ai.js';
import { hatchSeed } from './seeds.js';
import { CLASSES } from '../data/classes.js';
import { createRng } from './rng.js';
import { randomTeam } from '../data/starters.js';
import { STAGES } from '../data/story.js';
import { stageTeam } from './story.js';

export function simulateBattle({ teamA, teamB, seed = 1, names = { A: 'Player', B: 'Opponent' }, levels = { A: 'easy', B: 'easy' } }) {
  const state = createBattle({ teamA, teamB, seed, names });
  const brain = createRng(seed * 7919 + 17);
  while (!state.over) {
    resolveRound(state, aiPlan(state, 'A', brain, levels.A), aiPlan(state, 'B', brain, levels.B));
    if (!state.over) state.log.push(`        ${summary(state)}`);
  }
  return state;
}

// Plays many battles and reports win rates and length, to spot balance problems early.
export function balanceReport({ teamA, teamB, battles = 200, seed = 1 }) {
  const result = { A: 0, B: 0, draw: 0, rounds: 0, battles };
  for (let i = 0; i < battles; i++) {
    const s = simulateBattle({ teamA, teamB, seed: seed + i });
    result[s.winner] += 1;
    result.rounds += s.round;
  }
  result.avgRounds = +(result.rounds / battles).toFixed(1);
  return result;
}

// Win rate of each class across battles between random hatched teams, both sides played at one AI level.
// A class far from 50% needs tuning. With 500 battles, anything within about 45% to 55% is noise.
export function classBalance({ battles = 500, level = 'normal', seed = 1 } = {}) {
  const classes = Object.keys(CLASSES);
  const stat = Object.fromEntries(classes.map((c) => [c, { score: 0, count: 0 }]));
  const team = (rng, tag) => [0, 1, 2].map((i) => ({ cosmi: hatchSeed(rng.pick(classes), rng, { id: `${tag}${i}`, name: `${tag}${i}` }), row: ['front', 'middle', 'back'][i] }));
  let rounds = 0;
  for (let i = 0; i < battles; i++) {
    const rng = createRng(seed * 7919 + i * 104729 + 1);
    const teamA = team(rng, 'a'), teamB = team(rng, 'b');
    const s = simulateBattle({ teamA, teamB, seed: seed + i, levels: { A: level, B: level } });
    rounds += s.round;
    for (const [key, t] of [['A', teamA], ['B', teamB]]) {
      for (const m of t) {
        stat[m.cosmi.body].count += 1;
        stat[m.cosmi.body].score += s.winner === key ? 1 : s.winner === 'draw' ? 0.5 : 0;
      }
    }
  }
  return { avgRounds: +(rounds / battles).toFixed(1), classes: Object.fromEntries(classes.map((c) => [c, Math.round((100 * stat[c].score) / stat[c].count)])) };
}

// How often a fresh team (three random seed hatches, played at Normal) beats each story stage.
// The curve should fall from about 75-85% at stage 1 to about 20-25% at stage 10.
export function storyCurve({ players = 60, seed = 900 } = {}) {
  const teams = Array.from({ length: players }, (_, i) => randomTeam('rookie', createRng(seed + i * 7)).roster
    .map((m, j) => ({ ...m, cosmi: { ...m.cosmi, id: `p${j}` } })));
  return STAGES.map((st) => {
    const foe = stageTeam(st);
    let score = 0;
    teams.forEach((teamA, i) => {
      const s = simulateBattle({ teamA, teamB: foe.roster, seed: i + 1, levels: { A: 'normal', B: st.level } });
      score += s.winner === 'A' ? 1 : s.winner === 'draw' ? 0.5 : 0;
    });
    return { id: st.id, name: st.name, level: st.level, tier: st.foes.tier, win: Math.round((100 * score) / players) };
  });
}
