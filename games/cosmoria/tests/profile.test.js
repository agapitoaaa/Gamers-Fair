import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newProfile, buySeed, toggleTeam, setFront, teamRosterOf, teamReady, rewardBattle, upgradeProfile, renameCosmi, REWARDS } from '../src/engine/profile.js';
import { hatchSeed, SEED_PRICE, STARTER_DEW } from '../src/engine/seeds.js';
import { createBattle, resolveRound, RULES } from '../src/engine/battle.js';
import { randomPlan } from '../src/engine/ai.js';
import { createRng } from '../src/engine/rng.js';
import { AI_TEAMS, teamRoster } from '../src/data/starters.js';
import { getPart, SLOTS, PARTS } from '../src/data/parts.js';
import { CLASSES } from '../src/data/classes.js';

test('starter Dew buys exactly 3 seeds', () => {
  let p = newProfile();
  assert.equal(p.dew, STARTER_DEW);
  const rng = createRng(1);
  for (const cls of ['root', 'tide', 'solar']) {
    const r = buySeed(p, cls, rng);
    assert.ok(!r.error, r.error);
    p = r.profile;
  }
  assert.equal(p.dew, STARTER_DEW - 3 * SEED_PRICE);
  assert.equal(p.collection.length, 3);
  assert.ok(buySeed(p, 'lunar', rng).error);
  assert.ok(teamReady(p));
  assert.equal(p.team.filter((m) => m.row === 'front').length, 1);
});

test('a seed hatches a Cosmi of its class with mostly matching, random parts', () => {
  const rng = createRng(7);
  for (const cls of Object.keys(CLASSES)) {
    let matching = 0;
    const seen = new Set();
    for (let i = 0; i < 200; i++) {
      const c = hatchSeed(cls, rng, { id: `t${i}` });
      assert.equal(c.body, cls);
      for (const slot of SLOTS) {
        const part = getPart(c.genes[slot].d);
        assert.equal(part.slot, slot);
        if (part.class === cls) matching++;
        seen.add(part.id);
      }
    }
    const share = matching / (200 * SLOTS.length);
    assert.ok(share > 0.55 && share < 0.75, `${cls}: ${share}`);
    assert.ok(seen.size > 30, 'parts vary between hatches');
  }
});

test('team: 3 at most, exactly one in front, roster puts the front Cosmi first', () => {
  let p = newProfile();
  const rng = createRng(3);
  for (let i = 0; i < 4; i++) { p.dew = 1000; p = buySeed(p, 'stone', rng).profile; }
  assert.equal(p.team.length, 3);
  const fourth = p.collection[3].id;
  assert.equal(toggleTeam(p, fourth), p, 'full team refuses a 4th');
  const front = p.team.find((m) => m.row === 'front').id;
  p = toggleTeam(p, front);
  assert.equal(p.team.length, 2);
  assert.equal(p.team.filter((m) => m.row === 'front').length, 1, 'someone else moves up');
  p = toggleTeam(p, fourth);
  p = setFront(p, fourth);
  assert.equal(p.team.filter((m) => m.row === 'front').length, 1);
  assert.equal(teamRosterOf(p)[0].cosmi.id, fourth);
});

test('a hatched team can fight a full battle', () => {
  let p = newProfile();
  const rng = createRng(9);
  for (const cls of ['ember', 'gale', 'lunar']) p = buySeed(p, cls, rng).profile;
  const s = createBattle({ teamA: teamRosterOf(p), teamB: teamRoster(AI_TEAMS[0]), seed: 5 });
  const brain = createRng(5);
  while (!s.over) resolveRound(s, randomPlan(s, 'A', brain), randomPlan(s, 'B', brain));
  assert.ok(['A', 'B', 'draw'].includes(s.winner));
});

test('battle rewards, renaming and save upgrades', () => {
  let p = rewardBattle(newProfile(), 'win');
  assert.equal(p.dew, STARTER_DEW + REWARDS.win);
  assert.equal(p.record.wins, 1);
  p = buySeed(p, 'root', createRng(2)).profile;
  p = renameCosmi(p, p.collection[0].id, '  Sir   Moss  ');
  assert.equal(p.collection[0].name, 'Sir Moss');
  const old = { ...p, version: 0, record: undefined, team: [...p.team, { id: 'gone', row: 'back' }] };
  const up = upgradeProfile(JSON.parse(JSON.stringify(old)));
  assert.equal(up.version, 1);
  assert.deepEqual(up.record, { wins: 1, losses: 0, draws: 0 }.wins ? { wins: 0, losses: 0, draws: 0 } : up.record);
  assert.ok(!up.team.some((m) => m.id === 'gone'));
  assert.equal(upgradeProfile('garbage').dew, STARTER_DEW);
});

test('energy cards add energy, capped at the maximum', () => {
  const energyParts = Object.values(PARTS).filter((x) => x.card && x.card.effect && x.card.effect.gainEnergy);
  assert.ok(energyParts.length >= 4);
  const spark = energyParts.find((x) => x.id === 'spark-back-3');
  // A Cosmi whose back part is Dynamo Shell (Overcharge: cost 0, +1 energy).
  let p = newProfile();
  p = buySeed(p, 'spark', createRng(4)).profile;
  const c = { ...p.collection[0], genes: { ...p.collection[0].genes, back: { d: spark.id, r1: spark.id, r2: spark.id } } };
  const team = [{ cosmi: c, row: 'front' }, ...teamRoster(AI_TEAMS[1]).slice(1)];
  const s = createBattle({ teamA: team, teamB: teamRoster(AI_TEAMS[0]), seed: 8 });
  const inst = { iid: 'x1', cardId: spark.id, owner: 'A0' };
  s.sides.A.hand.push(inst);
  const before = s.sides.A.energy;
  resolveRound(s, [{ uid: 'A0', cards: ['x1'] }], []);
  assert.ok(s.events.some((e) => e.type === 'energy' && e.amount === 1));
  assert.equal(s.sides.A.energy, Math.min(RULES.maxEnergy, before + 1 + RULES.energyPerRound));
});

test('every attack card has an attack move', async () => {
  const { attackMove } = await import('../src/ui/attack-fx.js');
  const { PARTS } = await import('../src/data/parts.js');
  const moves = new Set();
  for (const part of Object.values(PARTS)) {
    if (!part.card || !part.card.damage) continue;
    const move = attackMove(part.class, part.slot);
    assert.ok(['bite', 'whip', 'gore', 'shot'].includes(move), part.id);
    moves.add(move);
  }
  assert.equal(moves.size, 4);
});
