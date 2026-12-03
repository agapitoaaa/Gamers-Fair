import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBattle, resolveRound, cardOf, RULES } from '../src/engine/battle.js';
import { emptyPlan, toggleCard, blockReason, energyLeft, toEnginePlan } from '../src/engine/plan.js';
import { randomPlan } from '../src/engine/ai.js';
import { createRng } from '../src/engine/rng.js';
import { STARTER_TEAMS, AI_TEAMS, teamRoster } from '../src/data/starters.js';
import { cardText } from '../src/ui/cards.js';
import { PARTS } from '../src/data/parts.js';

const newBattle = (seed = 3) => createBattle({ teamA: teamRoster(STARTER_TEAMS[0]), teamB: teamRoster(AI_TEAMS[0]), seed });

test('plan: toggling cards spends and refunds energy', () => {
  const s = newBattle();
  let draft = emptyPlan(s, 'A');
  const inst = s.sides.A.hand.find((c) => cardOf(c).cost === 1);
  draft = toggleCard(s, 'A', draft, inst);
  assert.deepEqual(draft[inst.owner], [inst.iid]);
  assert.equal(energyLeft(s, 'A', draft), RULES.startEnergy - 1);
  draft = toggleCard(s, 'A', draft, inst);
  assert.deepEqual(draft[inst.owner], []);
  assert.equal(energyLeft(s, 'A', draft), RULES.startEnergy);
});

test('plan: cards that cost more than the energy left are blocked', () => {
  const s = newBattle();
  s.sides.A.energy = 0;
  const draft = emptyPlan(s, 'A');
  const inst = s.sides.A.hand.find((c) => cardOf(c).cost > 0);
  assert.equal(blockReason(s, 'A', draft, inst), 'Not enough energy.');
  assert.equal(toggleCard(s, 'A', draft, inst), draft);
});

test('plan: a full battle built with toggleCard is always accepted by the engine', () => {
  for (let seed = 1; seed <= 30; seed++) {
    const s = newBattle(seed);
    const brain = createRng(seed + 100);
    while (!s.over) {
      let draft = emptyPlan(s, 'A');
      for (const inst of brain.shuffle(s.sides.A.hand)) draft = toggleCard(s, 'A', draft, inst);
      assert.ok(energyLeft(s, 'A', draft) >= 0);
      resolveRound(s, toEnginePlan(draft), randomPlan(s, 'B', brain));
    }
  }
});

test('events: every event carries a snapshot that matches the final state', () => {
  const s = newBattle(7);
  const brain = createRng(5);
  while (!s.over) resolveRound(s, randomPlan(s, 'A', brain), randomPlan(s, 'B', brain));
  const last = s.events[s.events.length - 1].after;
  for (const u of [...s.sides.A.units, ...s.sides.B.units]) {
    assert.equal(last.units[u.uid].hp, u.hp);
    assert.equal(last.units[u.uid].fainted, u.fainted);
  }
  for (const ev of s.events.filter((e) => e.type === 'damage')) {
    const after = ev.after.units[ev.uid];
    assert.ok(after.hp >= 0, 'health never shows below zero');
  }
});

test('cards: every card with an effect gets readable text', () => {
  for (const part of Object.values(PARTS).filter((p) => p.card && p.card.effect)) {
    assert.ok(cardText(part.card).length > 5, part.card.name);
  }
});

test('turn order: living Cosmi, fastest first, and the round plays in that order', async () => {
  const { turnOrder, swiftOf } = await import('../src/engine/battle.js');
  const s = newBattle(11);
  const order = turnOrder(s);
  assert.equal(order.length, 6);
  for (let i = 1; i < order.length; i++) assert.ok(swiftOf(order[i - 1]) >= swiftOf(order[i]));
  const brain = createRng(2);
  const start = s.events.length;
  resolveRound(s, randomPlan(s, 'A', brain), randomPlan(s, 'B', brain));
  const played = [...new Set(s.events.slice(start).filter((e) => e.type === 'play').map((e) => e.uid))];
  const expected = order.map((u) => u.uid).filter((uid) => played.includes(uid));
  const swift = Object.fromEntries(order.map((u) => [u.uid, swiftOf(u)]));
  // Same order, except where two Cosmi are exactly as fast (a coin flip decides).
  played.forEach((uid, i) => assert.equal(swift[uid], swift[expected[i]]));
});
