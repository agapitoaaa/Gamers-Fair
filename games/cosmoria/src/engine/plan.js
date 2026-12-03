// Helpers for building a player's plan one card at a time, shared by the battle screen and tests.
// A draft plan is { [uid]: [iid, ...] } in the order the cards will be played.

import { RULES, cardOf, rootedLimit } from './battle.js';

export const emptyPlan = (state, key) => Object.fromEntries(state.sides[key].units.map((u) => [u.uid, []]));

export function planCost(state, key, draft) {
  const hand = state.sides[key].hand;
  let cost = 0;
  for (const iids of Object.values(draft)) {
    for (const iid of iids) {
      const inst = hand.find((c) => c.iid === iid);
      if (inst) cost += cardOf(inst).cost;
    }
  }
  return cost;
}

export const energyLeft = (state, key, draft) => state.sides[key].energy - planCost(state, key, draft);

// Why a card can't be added to the plan right now, or null if it can.
export function blockReason(state, key, draft, inst) {
  const side = state.sides[key];
  const unit = side.units.find((u) => u.uid === inst.owner);
  const card = cardOf(inst);
  if (!unit || unit.fainted) return 'This Cosmi has fainted.';
  const queued = draft[unit.uid] || [];
  if (queued.includes(inst.iid)) return null;
  if (queued.length >= RULES.maxCardsPerCosmi) return `${unit.name} already has ${RULES.maxCardsPerCosmi} cards.`;
  if (card.cost > energyLeft(state, key, draft)) return 'Not enough energy.';
  if (unit.statuses.spooked && card.damage > 0) return `${unit.name} is Spooked and can't attack.`;
  if (unit.statuses.rooted && queued.length >= rootedLimit(unit)) return `${unit.name} is Rooted: ${rootedLimit(unit)} card${rootedLimit(unit) > 1 ? 's' : ''} at most.`;
  return null;
}

// Adds the card if it is allowed, or takes it back out if it is already planned.
export function toggleCard(state, key, draft, inst) {
  const queued = draft[inst.owner] || [];
  if (queued.includes(inst.iid)) return { ...draft, [inst.owner]: queued.filter((i) => i !== inst.iid) };
  if (blockReason(state, key, draft, inst)) return draft;
  return { ...draft, [inst.owner]: [...queued, inst.iid] };
}

export const toEnginePlan = (draft) => Object.entries(draft).filter(([, cards]) => cards.length).map(([uid, cards]) => ({ uid, cards }));
