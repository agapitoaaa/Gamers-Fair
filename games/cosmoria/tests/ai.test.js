import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBattle, resolveRound, validatePlan, summary } from '../src/engine/battle.js';
import { aiPlan, smartPlan, randomPlan, cloneBattle, candidatePlans, evaluate } from '../src/engine/ai.js';
import { createRng } from '../src/engine/rng.js';
import { hatchSeed } from '../src/engine/seeds.js';
import { CLASSES } from '../src/data/classes.js';
import { AI_TEAMS, teamRoster } from '../src/data/starters.js';
import { rewardFor, rewardBattle, newProfile, setAiLevel } from '../src/engine/profile.js';

const classes = Object.keys(CLASSES);
const hatchedTeam = (seed) => {
  const rng = createRng(seed);
  return [0, 1, 2].map((i) => ({ cosmi: hatchSeed(rng.pick(classes), rng, { id: `t${seed}-${i}`, name: `T${i}` }), row: ['front', 'middle', 'back'][i] }));
};

function play(levelA, levelB, seed) {
  const s = createBattle({ teamA: hatchedTeam(seed), teamB: hatchedTeam(seed + 5000), seed });
  const brain = createRng(seed * 3 + 1);
  while (!s.over) {
    const a = aiPlan(s, 'A', brain, levelA), b = aiPlan(s, 'B', brain, levelB);
    assert.equal(validatePlan(s, 'A', a), null);
    assert.equal(validatePlan(s, 'B', b), null);
    resolveRound(s, a, b);
  }
  return s;
}

test('the smart AI only makes legal plans and leaves the real battle untouched', () => {
  const s = createBattle({ teamA: hatchedTeam(1), teamB: teamRoster(AI_TEAMS[3]), seed: 9 });
  const before = JSON.stringify(summary(s)) + s.sides.B.hand.map((c) => c.iid).join() + s.sides.A.energy;
  const rng = createRng(4);
  for (let i = 0; i < 5; i++) {
    const plan = smartPlan(s, 'B', rng, 'hard');
    assert.equal(validatePlan(s, 'B', plan), null);
  }
  assert.equal(JSON.stringify(summary(s)) + s.sides.B.hand.map((c) => c.iid).join() + s.sides.A.energy, before);
  assert.equal(s.events.length, 0);
});

test('a cloned battle plays out on its own', () => {
  const s = createBattle({ teamA: hatchedTeam(2), teamB: hatchedTeam(3), seed: 2 });
  const copy = cloneBattle(s, 7);
  const rng = createRng(1);
  resolveRound(copy, randomPlan(copy, 'A', rng), randomPlan(copy, 'B', rng));
  assert.equal(s.round, 1);
  assert.equal(copy.round, 2);
  assert.ok(s.sides.A.units.every((u) => u.hp === u.maxHp));
});

test('candidate plans are distinct and include saving energy', () => {
  const s = createBattle({ teamA: hatchedTeam(4), teamB: hatchedTeam(5), seed: 4 });
  const plans = candidatePlans(s, 'A', createRng(2), 20);
  const keys = plans.map((p) => p.flatMap((x) => x.cards).sort().join());
  assert.equal(new Set(keys).size, keys.length);
  assert.ok(keys.includes(''));
});

test('winning scores highest, losing lowest', () => {
  const s = createBattle({ teamA: hatchedTeam(6), teamB: hatchedTeam(7), seed: 6 });
  s.over = true;
  s.winner = 'A';
  assert.ok(evaluate(s, 'A') > 5000);
  assert.ok(evaluate(s, 'B') < -5000);
});

test('difficulty levels are ordered: Normal and Hard beat Easy most of the time', () => {
  let normal = 0, hard = 0;
  const n = 24;
  for (let i = 0; i < n; i++) {
    const mine = i % 2 ? 'B' : 'A';
    const sN = mine === 'A' ? play('normal', 'easy', 100 + i) : play('easy', 'normal', 100 + i);
    const sH = mine === 'A' ? play('hard', 'easy', 200 + i) : play('easy', 'hard', 200 + i);
    if (sN.winner === mine) normal++;
    if (sH.winner === mine) hard++;
  }
  assert.ok(normal >= n * 0.6, `normal won ${normal}/${n}`);
  assert.ok(hard >= n * 0.7, `hard won ${hard}/${n}`);
});

test('rewards scale with difficulty and veteran opponents', () => {
  assert.ok(rewardFor('win', 'easy') < rewardFor('win', 'normal'));
  assert.ok(rewardFor('win', 'normal') < rewardFor('win', 'hard'));
  assert.equal(rewardFor('win', 'normal'), 50);
  assert.equal(rewardFor('win', 'normal', 'veteran'), 60);
  const p = rewardBattle(newProfile(), 'win', 'hard', 'veteran');
  assert.equal(p.dew, newProfile().dew + rewardFor('win', 'hard', 'veteran'));
  assert.equal(setAiLevel(newProfile(), 'hard').aiLevel, 'hard');
  assert.equal(setAiLevel(newProfile(), 'nightmare').aiLevel, 'normal');
});
