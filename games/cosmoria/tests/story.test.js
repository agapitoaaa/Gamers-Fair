import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STAGES } from '../src/data/story.js';
import { CLASSES } from '../src/data/classes.js';
import { newProfile, upgradeProfile } from '../src/engine/profile.js';
import { isUnlocked, isCleared, finishStage, stageTeam, currentStage } from '../src/engine/story.js';
import { simulateBattle } from '../src/engine/simulate.js';
import { teamRoster, STARTER_TEAMS } from '../src/data/starters.js';

test('story: 10 stages with valid classes, two bosses, rewards growing', () => {
  assert.equal(STAGES.length, 10);
  assert.deepEqual(STAGES.filter((s) => s.boss).map((s) => s.id), [5, 10]);
  for (const s of STAGES) for (const c of s.foes.classes) assert.ok(CLASSES[c], `${s.name}: ${c}`);
});

test('story: stages open in order, first clear pays more, replays pay less', () => {
  let p = newProfile();
  assert.ok(isUnlocked(p, 1));
  assert.ok(!isUnlocked(p, 2));
  const dew = p.dew;
  let r = finishStage(p, 2, 'win');
  assert.equal(r.profile, p, 'a locked stage does nothing');
  r = finishStage(p, 1, 'loss');
  assert.equal(r.firstClear, false);
  assert.ok(!isCleared(r.profile, 1));
  r = finishStage(r.profile, 1, 'win');
  assert.equal(r.firstClear, true);
  assert.equal(r.dew, STAGES[0].reward.first);
  p = r.profile;
  assert.ok(isUnlocked(p, 2));
  assert.equal(currentStage(p).id, 2);
  r = finishStage(p, 1, 'win');
  assert.equal(r.dew, STAGES[0].reward.again);
  assert.equal(r.profile.dew, dew + 10 + STAGES[0].reward.first + STAGES[0].reward.again);
  assert.deepEqual(upgradeProfile({ ...p, story: undefined }).story.cleared, []);
});

test('story: each stage team is the same every time and can be fought', () => {
  for (const s of STAGES) {
    const a = stageTeam(s), b = stageTeam(s);
    assert.deepEqual(a.roster.map((m) => m.cosmi.genes), b.roster.map((m) => m.cosmi.genes));
    assert.deepEqual(a.roster.map((m) => m.cosmi.body).sort(), [...s.foes.classes].sort());
    const battle = simulateBattle({ teamA: teamRoster(STARTER_TEAMS[0]), teamB: a.roster, seed: s.id });
    assert.ok(battle.over);
  }
});
