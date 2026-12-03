// Runs whole battles with AI on both sides. Used by the in-app battle log,
// the command-line simulator, and balance checks.

import { createBattle, resolveRound, summary } from './battle.js';
import { randomPlan } from './ai.js';
import { createRng } from './rng.js';

export function simulateBattle({ teamA, teamB, seed = 1, names = { A: 'Player', B: 'Opponent' } }) {
  const state = createBattle({ teamA, teamB, seed, names });
  const brain = createRng(seed * 7919 + 17);
  while (!state.over) {
    resolveRound(state, randomPlan(state, 'A', brain), randomPlan(state, 'B', brain));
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
