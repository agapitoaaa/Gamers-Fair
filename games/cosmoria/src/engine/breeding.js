// Nesting (breeding) rules from the Cosmoria design doc.
// Two parents make a child. Every gene of the child is rolled from the pooled genes of both parents.

import { SLOTS } from '../data/parts.js';
import { createCosmi } from './cosmi.js';

export const MAX_NESTS = 6;

// Cost in Dew for a parent's 1st, 2nd ... 6th nest. A pairing costs the average of both parents.
export const NEST_COSTS = [100, 150, 250, 400, 650, 1000];

// Chance per parent that a gene comes from Shown, Hidden I or Hidden II (35/10/5 each, 70/20/10 combined).
export const GENE_WEIGHTS = { d: 35, r1: 10, r2: 5 };

export function nestCost(a, b) {
  return (NEST_COSTS[a.nestCount] + NEST_COSTS[b.nestCount]) / 2;
}

// Returns null if the pair can nest, or a reason why not.
export function canNest(a, b) {
  if (a.id === b.id) return 'A Cosmi cannot nest with itself.';
  if (a.nestCount >= MAX_NESTS) return `${a.name} has already nested ${MAX_NESTS} times.`;
  if (b.nestCount >= MAX_NESTS) return `${b.name} has already nested ${MAX_NESTS} times.`;
  if (a.parents && a.parents.includes(b.id)) return `${b.name} is a parent of ${a.name}.`;
  if (b.parents && b.parents.includes(a.id)) return `${a.name} is a parent of ${b.name}.`;
  if (a.parents && b.parents && a.parents.some((p) => b.parents.includes(p))) return 'Siblings cannot nest together.';
  return null;
}

function genePool(a, b, slot) {
  const pool = [];
  for (const parent of [a, b]) {
    for (const key of ['d', 'r1', 'r2']) pool.push({ value: parent.genes[slot][key], weight: GENE_WEIGHTS[key] });
  }
  return pool;
}

// Rolls a child without changing the parents. Used by nest() and by the "preview odds" view.
export function rollChild(a, b, rng, { id = 'child', name = 'Seedpod' } = {}) {
  const genes = {};
  for (const slot of SLOTS) {
    const pool = genePool(a, b, slot);
    genes[slot] = { d: rng.weighted(pool), r1: rng.weighted(pool), r2: rng.weighted(pool) };
  }
  const body = rng.chance(0.5) ? a.body : b.body;
  return createCosmi({ id, name, body, genes, parents: [a.id, b.id] });
}

// Nests two Cosmi: checks the rules, charges Dew, rolls the child, and counts the nest on both parents.
// Returns { child, cost, parents: [a2, b2] } with updated parent copies. Throws if not allowed.
export function nest(a, b, rng, { dew, id, name } = {}) {
  const reason = canNest(a, b);
  if (reason) throw new Error(reason);
  const cost = nestCost(a, b);
  if (dew !== undefined && dew < cost) throw new Error(`Not enough Dew: need ${cost}, have ${dew}.`);
  const child = rollChild(a, b, rng, { id, name });
  return {
    child,
    cost,
    parents: [{ ...a, nestCount: a.nestCount + 1 }, { ...b, nestCount: b.nestCount + 1 }],
  };
}

// Exact chance (0 to 1) that a child shows each part in a slot. Handy for a "nest preview" screen.
export function shownOdds(a, b, slot) {
  const pool = genePool(a, b, slot);
  const total = pool.reduce((s, g) => s + g.weight, 0);
  const odds = {};
  for (const g of pool) odds[g.value] = (odds[g.value] || 0) + g.weight / total;
  return odds;
}

// Odds of each shown part in a slot as a player can see them. A parent whose hidden genes are
// still unknown (no Gene Lens) adds its Hidden I and Hidden II weight to one "unknown" bucket.
// Returns [{ part: partId | null, pct }] sorted by chance, null meaning "a hidden gene".
export function visibleOdds(a, b, slot, isKnown = () => true) {
  const total = 2 * (GENE_WEIGHTS.d + GENE_WEIGHTS.r1 + GENE_WEIGHTS.r2);
  const odds = new Map();
  for (const parent of [a, b]) {
    for (const key of ['d', 'r1', 'r2']) {
      const part = key === 'd' || isKnown(parent) ? parent.genes[slot][key] : null;
      odds.set(part, (odds.get(part) || 0) + GENE_WEIGHTS[key] / total);
    }
  }
  return [...odds].map(([part, pct]) => ({ part, pct })).sort((x, y) => (x.part === null) - (y.part === null) || y.pct - x.pct);
}
