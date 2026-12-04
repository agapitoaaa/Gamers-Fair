import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBattle, resolveRound, validatePlan, pickTarget, cardOf, RULES } from '../src/engine/battle.js';
import { classMultiplier, starlightMultiplier } from '../src/data/classes.js';
import { PARTS, CARD_SLOTS } from '../src/data/parts.js';
import { STARTER_TEAMS, AI_TEAMS, ALL_TEAMS, teamRoster, randomTeam } from '../src/data/starters.js';
import { simulateBattle } from '../src/engine/simulate.js';
import { createRng } from '../src/engine/rng.js';

const newBattle = (seed = 1) => createBattle({ teamA: teamRoster(STARTER_TEAMS[0]), teamB: teamRoster(AI_TEAMS[1]), seed });

test('data: 64 core card parts (2 per class per card slot) plus energy parts', () => {
  const cards = Object.values(PARTS).filter((p) => p.card);
  const core = cards.filter((p) => !p.id.endsWith('-3'));
  assert.equal(core.length, 64);
  for (const cls of ['root', 'stone', 'tide', 'gale', 'ember', 'spark', 'solar', 'lunar']) {
    for (const slot of CARD_SLOTS) assert.equal(core.filter((p) => p.class === cls && p.slot === slot).length, 2, `${cls} ${slot}`);
  }
  assert.ok(cards.filter((p) => p.card.effect && p.card.effect.gainEnergy).length >= 4);
});

test('class loop: Grove > Current > Blaze > Grove, Cosmic neutral, Solar and Lunar rivals', () => {
  assert.equal(classMultiplier('root', 'tide'), 1.15);
  assert.equal(classMultiplier('tide', 'ember'), 1.15);
  assert.equal(classMultiplier('ember', 'stone'), 1.15);
  assert.equal(classMultiplier('tide', 'root'), 0.85);
  assert.equal(classMultiplier('root', 'stone'), 1);
  assert.equal(classMultiplier('solar', 'root'), 1);
  assert.equal(classMultiplier('ember', 'lunar'), 1);
  assert.equal(classMultiplier('solar', 'lunar'), 1.15);
  assert.equal(classMultiplier('lunar', 'solar'), 1.15);
  assert.equal(starlightMultiplier('solar', 2), 1.1);
  assert.equal(starlightMultiplier('solar', 4), 1);
  assert.equal(starlightMultiplier('lunar', 5), 1.1);
});

test('setup: 24-card decks, opening hand 6, start energy 3', () => {
  const s = newBattle();
  for (const key of ['A', 'B']) {
    const side = s.sides[key];
    assert.equal(side.hand.length, RULES.openingHand);
    assert.equal(side.hand.length + side.deck.length, 24);
    assert.equal(side.energy, RULES.startEnergy);
  }
});

test('plans that break the rules are refused', () => {
  const s = newBattle();
  const side = s.sides.A;
  const inst = side.hand[0];
  assert.match(validatePlan(s, 'A', [{ uid: 'B0', cards: [] }]), /not on side/);
  const wrongOwner = side.units.find((u) => u.uid !== inst.owner).uid;
  assert.match(validatePlan(s, 'A', [{ uid: wrongOwner, cards: [inst.iid] }]), /belongs to another/);
  assert.match(validatePlan(s, 'A', [{ uid: inst.owner, cards: [inst.iid, inst.iid] }]), /twice/);
  side.energy = 0;
  if (cardOf(inst).cost > 0) assert.match(validatePlan(s, 'A', [{ uid: inst.owner, cards: [inst.iid] }]), /energy/);
});

test('energy grows by 2 per round up to 10, and 3 cards are drawn', () => {
  const s = newBattle();
  resolveRound(s, [], []);
  assert.equal(s.round, 2);
  assert.equal(s.sides.A.energy, 5);
  assert.equal(s.sides.A.hand.length, 9);
  for (let i = 0; i < 4; i++) if (!s.over) resolveRound(s, [], []);
  assert.ok(s.sides.A.energy <= RULES.maxEnergy);
  assert.ok(s.sides.A.hand.length <= RULES.handLimit);
});

test('the front row is targeted first, and Shrouded is skipped while others can be hit', () => {
  const s = newBattle();
  const actor = s.sides.A.units[0];
  const card = { damage: 50, effect: null };
  const front = s.sides.B.units.find((u) => u.row === 'front');
  assert.equal(pickTarget(s, actor, card).uid, front.uid);
  front.statuses.shrouded = 2;
  assert.notEqual(pickTarget(s, actor, card).uid, front.uid);
  assert.equal(pickTarget(s, actor, { damage: 50, effect: { targetBack: true } }).row, 'back');
});

test('three rows: front, then middle, then back; targetBack goes the other way', () => {
  const s = newBattle();
  assert.deepEqual(s.sides.B.units.map((u) => u.row), ['front', 'middle', 'back']);
  const actor = s.sides.A.units[0];
  const [front, middle, back] = s.sides.B.units;
  const hit = { damage: 50, effect: null }, lob = { damage: 50, effect: { targetBack: true } };
  front.fainted = true;
  assert.equal(pickTarget(s, actor, hit).uid, middle.uid);
  back.fainted = true;
  assert.equal(pickTarget(s, actor, lob).uid, middle.uid);
});

test('old one-front, two-back teams become front, middle, back', () => {
  const s = createBattle({ teamA: teamRoster(STARTER_TEAMS[0]), teamB: teamRoster(AI_TEAMS[0]), seed: 1 });
  assert.deepEqual(s.sides.B.units.map((u) => u.row), ['front', 'middle', 'back']);
});

test('the same seed replays the same battle', () => {
  const run = () => simulateBattle({ teamA: teamRoster(STARTER_TEAMS[1]), teamB: teamRoster(AI_TEAMS[0]), seed: 99 }).log.join('\n');
  assert.equal(run(), run());
});

test('every pair of teams finishes a battle with a result', () => {
  for (const a of ALL_TEAMS) {
    for (const b of ALL_TEAMS) {
      for (let seed = 1; seed <= 5; seed++) {
        const s = simulateBattle({ teamA: teamRoster(a), teamB: teamRoster(b), seed });
        assert.ok(s.over, `${a.id} vs ${b.id} seed ${seed} did not finish`);
        assert.ok(['A', 'B', 'draw'].includes(s.winner));
        assert.ok(s.round <= RULES.maxRounds);
        for (const u of [...s.sides.A.units, ...s.sides.B.units]) assert.ok(u.hp >= 0 && u.hp <= u.maxHp);
      }
    }
  }
});

test('overtime guarantees battles end even when nobody plays', () => {
  const s = newBattle(3);
  while (!s.over) resolveRound(s, [], []);
  assert.ok(s.round < RULES.maxRounds);
});

test('shield lasts the round it was gained and all of the next, then fades', () => {
  const s = newBattle();
  const card = Object.values(PARTS).map((p) => p.card).find((c) => c && c.shield > 0 && c.cost <= RULES.startEnergy && !(c.effect || {}).shieldTo && !c.damage);
  const owner = s.sides.A.units[0];
  s.sides.A.hand.push({ iid: 'test-shield', cardId: card.id, owner: owner.uid });
  resolveRound(s, [{ uid: owner.uid, cards: ['test-shield'] }], []);
  assert.equal(owner.shield, card.shield, 'shield is still up in the next round');
  resolveRound(s, [], []);
  assert.equal(owner.shield, 0, 'shield fades after the next round');
});

test('random opponents: 3 different classes, sturdiest in front, veterans fully in class', () => {
  for (let i = 1; i <= 20; i++) {
    for (const tier of ['rookie', 'veteran']) {
      const t = randomTeam(tier, createRng(i));
      assert.equal(t.roster.length, 3);
      assert.equal(new Set(t.roster.map((m) => m.cosmi.body)).size, 3);
      assert.deepEqual(t.roster.map((m) => m.row), ['front', 'middle', 'back']);
      assert.ok(t.name.length > 0);
      if (tier === 'veteran') {
        for (const { cosmi } of t.roster) for (const slot of CARD_SLOTS) assert.equal(PARTS[cosmi.genes[slot].d].class, cosmi.body);
      }
      const s = simulateBattle({ teamA: teamRoster(STARTER_TEAMS[0]), teamB: t.roster, seed: i });
      assert.ok(s.over);
    }
  }
});
