// Runs whole battles with AI on both sides. Used by the in-app battle log,
// the command-line simulator, and balance checks.

import { createBattle, resolveRound, summary } from './battle.js';
import { aiPlan } from './ai.js';
import { hatchSeed } from './seeds.js';
import { CLASSES } from '../data/classes.js';
import { createRng } from './rng.js';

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
