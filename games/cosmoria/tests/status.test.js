import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBattle, resolveRound, addStatus, stacksOf, rootedLimit, swiftOf, STATUS_TICKS, RULES } from '../src/engine/battle.js';
import { STARTER_TEAMS, AI_TEAMS, teamRoster } from '../src/data/starters.js';

const newBattle = (seed = 4) => createBattle({ teamA: teamRoster(STARTER_TEAMS[0]), teamB: teamRoster(AI_TEAMS[0]), seed });

test('statuses stack up to 3 and say so in the log', () => {
  const s = newBattle();
  const u = s.sides.A.units[0];
  for (let i = 0; i < 5; i++) addStatus(s, u, 'scorched');
  assert.equal(stacksOf(u, 'scorched'), RULES.maxStacks);
  assert.equal(u.statuses.scorched, STATUS_TICKS.scorched);
  assert.ok(s.log.some((l) => l.includes('Scorched x3')));
});

test('Scorched burns 5% of max health per stack', () => {
  const s = newBattle();
  const u = s.sides.A.units[1];
  addStatus(s, u, 'scorched');
  addStatus(s, u, 'scorched');
  const before = u.hp;
  resolveRound(s, [], []);
  assert.equal(before - u.hp, Math.round(u.maxHp * 0.05 * 2));
});

test('Soaked slows more per stack, Rooted tightens the card limit', () => {
  const s = newBattle();
  const u = s.sides.A.units[0];
  const base = swiftOf(u);
  addStatus(s, u, 'soaked');
  addStatus(s, u, 'soaked');
  assert.ok(Math.abs(swiftOf(u) - base * 0.7) < 1e-9);
  addStatus(s, u, 'rooted');
  assert.equal(rootedLimit(u), 2);
  addStatus(s, u, 'rooted');
  assert.equal(rootedLimit(u), 1);
});

test('Spooked stacks last longer instead of getting stronger', () => {
  const s = newBattle();
  const u = s.sides.B.units[0];
  addStatus(s, u, 'spooked');
  assert.equal(u.statuses.spooked, 2);
  addStatus(s, u, 'spooked');
  assert.equal(u.statuses.spooked, 4);
});

test('stacks clear when the status wears off', () => {
  const s = newBattle();
  const u = s.sides.A.units[0];
  addStatus(s, u, 'rallied');
  addStatus(s, u, 'rallied');
  resolveRound(s, [], []);
  resolveRound(s, [], []);
  assert.equal(stacksOf(u, 'rallied'), 0);
  assert.equal(u.stacks.rallied, undefined);
});
