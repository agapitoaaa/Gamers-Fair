// Opponent brains.
//
// randomPlan: spends energy on random affordable cards (the milestone 1 and 2 opponent).
// smartPlan: looks one round ahead. It builds many candidate plans (attack-heavy, shield-heavy,
// save energy, random mixes), plays each one out on a copy of the battle against a few guesses
// of what the player might do, and keeps the plan that leaves its team best off.
// Because it scores the real result, it finishes weak targets, shields when a hit would hurt,
// and holds energy back when a bigger card is worth waiting for, without special rules for each.
//
// The AI never peeks at hidden cards: it guesses the player's hand from the player's whole deck,
// and reshuffles both decks in its copies so it can't see what will be drawn.

import { RULES, cardOf, resolveRound, stacksOf } from './battle.js';
import { createRng } from './rng.js';

export const DIFFICULTIES = {
  easy: { name: 'Easy', blurb: 'Plays cards at random.' },
  normal: { name: 'Normal', blurb: 'Plans ahead, sometimes picks a weaker play.', candidates: 14, samples: 2, slack: 0.25 },
  hard: { name: 'Hard', blurb: 'Plans every round to win.', candidates: 36, samples: 4, slack: 0 },
};

const otherKey = (key) => (key === 'A' ? 'B' : 'A');

// Fills a plan with affordable cards in the given order, respecting every rule the engine checks.
// skip: chance of passing on a playable card, so plans are not always all-in.
function fillPlan(state, key, cards, rng, skip = 0) {
  const side = state.sides[key];
  let energy = side.energy;
  const byUnit = new Map();
  const used = new Set();
  for (const inst of cards) {
    if (used.has(inst.iid)) continue;
    const card = cardOf(inst);
    const unit = side.units.find((u) => u.uid === inst.owner);
    if (!unit || unit.fainted) continue;
    const list = byUnit.get(unit.uid) || [];
    if (list.length >= RULES.maxCardsPerCosmi) continue;
    if (card.cost > energy) continue;
    if (unit.statuses.spooked && card.damage > 0) continue;
    if (skip && rng.chance(skip)) continue;
    list.push(inst.iid);
    used.add(inst.iid);
    byUnit.set(unit.uid, list);
    energy -= card.cost;
  }
  return [...byUnit].map(([uid, ids]) => ({ uid, cards: ids }));
}

export function randomPlan(state, key, rng) {
  return fillPlan(state, key, rng.shuffle(state.sides[key].hand), rng, 0.15);
}

// ---------- Copying a battle cheaply ----------

// Units, hands and statuses are copied; Cosmi, stats and card instances never change, so they are shared.
export function cloneBattle(state, seed) {
  const sides = {};
  for (const key of ['A', 'B']) {
    const s = state.sides[key];
    sides[key] = {
      ...s,
      hand: s.hand.slice(), deck: s.deck.slice(), discard: s.discard.slice(),
      units: s.units.map((u) => ({ ...u, statuses: { ...u.statuses }, stacks: { ...u.stacks } })),
    };
  }
  return { ...state, sides, log: [], events: [], _rng: createRng(seed) };
}

// The AI's view: its own hand as it is, the player's hand guessed from the player's unseen cards,
// and both decks reshuffled.
function imagine(state, key, rng) {
  const copy = cloneBattle(state, 1 + rng.int(2147483000));
  const me = copy.sides[key];
  me.deck = rng.shuffle(me.deck);
  const foe = copy.sides[otherKey(key)];
  const unseen = rng.shuffle([...foe.hand, ...foe.deck]);
  foe.hand = unseen.slice(0, foe.hand.length);
  foe.deck = unseen.slice(foe.hand.length);
  return copy;
}

// ---------- Judging a position ----------

// Scoring weights, in points where a full-health Cosmi is worth alive + 100.
export const AI_WEIGHTS = { alive: 70, energy: 7, card: 2 };

const STATUS_WEIGHT = { scorched: -7, soaked: -4, rooted: -6, spooked: -6, dazed: -5, rallied: 6, shrouded: 4 };

function sideValue(state, key) {
  const side = state.sides[key];
  let v = 0;
  for (const u of side.units) {
    if (u.fainted) continue;
    v += AI_WEIGHTS.alive + 100 * (u.lastBreath ? 0.04 * u.lastBreath : u.hp / u.maxHp);
    for (const s of Object.keys(u.statuses)) v += (STATUS_WEIGHT[s] || 0) * stacksOf(u, s);
  }
  // Energy and cards are worth something, so the AI only spends them when the hit is worth it.
  v += AI_WEIGHTS.energy * side.energy + AI_WEIGHTS.card * Math.min(side.hand.length, RULES.handLimit);
  return v;
}

export function evaluate(state, key) {
  if (state.over) return state.winner === key ? 10000 : state.winner === 'draw' ? 0 : -10000;
  return sideValue(state, key) - sideValue(state, otherKey(key));
}

// ---------- Candidate plans ----------

// How much a card does on its own, for sorting greedy plans.
function cardPunch(card) {
  const fx = card.effect || {};
  return card.damage + 0.8 * card.shield + (fx.heal || 0) + (fx.splash || 0) * 0.7 + (fx.status ? 25 : 0) + (fx.gainEnergy || 0) * 30 + (fx.drainEnergy || 0) * 25 + (fx.draw || 0) * 20;
}

function planKey(plan) {
  return plan.flatMap((p) => p.cards).sort().join(',');
}

export function candidatePlans(state, key, rng, count) {
  const hand = state.sides[key].hand;
  const byValue = hand.slice().sort((a, b) => cardPunch(cardOf(b)) / (cardOf(b).cost || 0.5) - cardPunch(cardOf(a)) / (cardOf(a).cost || 0.5));
  const byPower = hand.slice().sort((a, b) => cardPunch(cardOf(b)) - cardPunch(cardOf(a)));
  const attacks = hand.filter((c) => cardOf(c).damage > 0).sort((a, b) => cardOf(b).damage - cardOf(a).damage);
  const guards = hand.filter((c) => cardOf(c).shield > 0 || (cardOf(c).effect || {}).heal);
  const plans = [
    [],
    fillPlan(state, key, byValue, rng),
    fillPlan(state, key, byPower, rng),
    fillPlan(state, key, attacks, rng),
    fillPlan(state, key, [...guards, ...attacks], rng),
    // Save up: only the single best-value card.
    fillPlan(state, key, byValue.slice(0, 1), rng),
    fillPlan(state, key, byPower.slice(0, 1), rng),
  ];
  for (let i = 0; plans.length < count && i < count * 3; i++) {
    plans.push(fillPlan(state, key, rng.shuffle(hand), rng, [0, 0.2, 0.45][i % 3]));
  }
  const seen = new Set();
  return plans.filter((p) => {
    const k = planKey(p);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

// ---------- The smart player ----------

export function smartPlan(state, key, rng, level = 'hard') {
  const cfg = DIFFICULTIES[level] || DIFFICULTIES.hard;
  if (!cfg.candidates) return randomPlan(state, key, rng);
  const foeKey = otherKey(key);
  const plans = candidatePlans(state, key, rng, cfg.candidates);
  // The same guesses of the player's move are used for every candidate, so they are compared fairly.
  const worlds = Array.from({ length: cfg.samples }, () => {
    const seed = 1 + rng.int(2147483000);
    const guess = imagine(state, key, createRng(seed));
    const foePlan = rng.chance(0.5)
      ? fillPlan(guess, foeKey, rng.shuffle(guess.sides[foeKey].hand), rng, 0.1)
      : candidatePlans(guess, foeKey, rng, 2)[1] || [];
    return { guess, foePlan, seed };
  });
  const scored = plans.map((plan) => {
    let total = 0, worst = Infinity;
    for (const w of worlds) {
      const copy = cloneBattle(w.guess, w.seed);
      resolveRound(copy, key === 'A' ? plan : w.foePlan, key === 'A' ? w.foePlan : plan);
      const s = evaluate(copy, key);
      total += s;
      worst = Math.min(worst, s);
    }
    return { plan, score: 0.75 * (total / worlds.length) + 0.25 * worst };
  }).sort((a, b) => b.score - a.score);
  // Normal sometimes settles for a good-but-not-best plan.
  if (cfg.slack && rng.chance(cfg.slack) && scored.length > 1) return scored[1 + rng.int(Math.min(2, scored.length - 1))].plan;
  return scored[0].plan;
}

// Picks the plan for an AI side at the given difficulty.
export function aiPlan(state, key, rng, level = 'normal') {
  return level === 'easy' ? randomPlan(state, key, rng) : smartPlan(state, key, rng, level);
}
