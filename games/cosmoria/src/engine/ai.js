// Opponent brains. Milestone 1 ships a simple random player so the engine can be
// exercised end to end. Milestone 3 adds a smarter AI with difficulty levels.

import { RULES, cardOf } from './battle.js';

// Spends energy on random affordable cards, respecting every rule the engine checks.
export function randomPlan(state, key, rng) {
  const side = state.sides[key];
  let energy = side.energy;
  const byUnit = new Map();
  for (const inst of rng.shuffle(side.hand)) {
    const card = cardOf(inst);
    const unit = side.units.find((u) => u.uid === inst.owner);
    if (!unit || unit.fainted) continue;
    const list = byUnit.get(unit.uid) || [];
    if (list.length >= RULES.maxCardsPerCosmi) continue;
    if (card.cost > energy) continue;
    if (unit.statuses.spooked && card.damage > 0) continue;
    // Keep a little energy back now and then so plans are not always all-in.
    if (rng.chance(0.15)) continue;
    list.push(inst.iid);
    byUnit.set(unit.uid, list);
    energy -= card.cost;
  }
  return [...byUnit].map(([uid, cards]) => ({ uid, cards }));
}
