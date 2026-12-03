import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nest, canNest, nestCost, rollChild, shownOdds, MAX_NESTS } from '../src/engine/breeding.js';
import { resonance, cosmiStats } from '../src/engine/cosmi.js';
import { SLOTS } from '../src/data/parts.js';
import { getCosmi } from '../src/data/starters.js';
import { createRng } from '../src/engine/rng.js';

const mossnub = getCosmi('mossnub');
const puddlewisp = getCosmi('puddlewisp');

test('every child gene comes from one of the parents', () => {
  const rng = createRng(5);
  for (let i = 0; i < 200; i++) {
    const child = rollChild(mossnub, puddlewisp, rng);
    assert.ok([mossnub.body, puddlewisp.body].includes(child.body));
    for (const slot of SLOTS) {
      const pool = [mossnub, puddlewisp].flatMap((p) => Object.values(p.genes[slot]));
      for (const g of Object.values(child.genes[slot])) assert.ok(pool.includes(g), `${slot}: ${g}`);
    }
  }
});

test('shown gene odds are 70% Shown, 20% Hidden I, 10% Hidden II across both parents', () => {
  const odds = shownOdds(mossnub, puddlewisp, 'maw');
  const total = Object.values(odds).reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(total - 1) < 1e-9);
  // Mossnub shows root-maw-1 (35/100) and also carries it as Hidden II (5/100).
  assert.ok(Math.abs(odds['root-maw-1'] - 0.4) < 1e-9);
});

test('rolled odds match the gene weights over many children', () => {
  const rng = createRng(11);
  let shownFromParents = 0;
  const n = 4000;
  for (let i = 0; i < n; i++) {
    const c = rollChild(mossnub, puddlewisp, rng);
    if (c.genes.horn.d === mossnub.genes.horn.d || c.genes.horn.d === puddlewisp.genes.horn.d) shownFromParents++;
  }
  // Shown genes (70%) plus both parents' Hidden II, which repeat their shown horns (+5% each).
  assert.ok(Math.abs(shownFromParents / n - 0.8) < 0.03, `${shownFromParents / n}`);
});

test('nesting counts against both parents and costs Dew', () => {
  const { child, cost, parents } = nest(mossnub, puddlewisp, createRng(1), { dew: 1000, id: 'c1', name: 'Sprout' });
  assert.equal(cost, 100);
  assert.equal(parents[0].nestCount, 1);
  assert.equal(parents[1].nestCount, 1);
  assert.deepEqual(child.parents, ['mossnub', 'puddlewisp']);
  assert.equal(nestCost({ nestCount: 5 }, { nestCount: 0 }), 550);
  assert.throws(() => nest(mossnub, puddlewisp, createRng(1), { dew: 50 }), /Not enough Dew/);
});

test('family and nest limits are enforced', () => {
  const { child } = nest(mossnub, puddlewisp, createRng(1), { id: 'c1', name: 'Kid' });
  const { child: sibling } = nest(mossnub, puddlewisp, createRng(2), { id: 'c2', name: 'Sib' });
  assert.match(canNest(child, mossnub), /parent/);
  assert.match(canNest(child, sibling), /Siblings/);
  assert.match(canNest({ ...mossnub, nestCount: MAX_NESTS }, puddlewisp), /already nested/);
  assert.match(canNest(mossnub, mossnub), /itself/);
});

test('Resonance and stats come from shown parts', () => {
  assert.equal(resonance(mossnub), 6);
  assert.equal(resonance(getCosmi('cobblepup')), 5); // Spark tail from an ancestor
  const s = cosmiStats(mossnub);
  assert.equal(s.vigor + s.swift + s.knack + s.nerve, 140 + 6 * 4);
});
