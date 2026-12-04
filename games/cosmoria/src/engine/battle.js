// Cosmoria battle engine. No screen code here: the same rules can run in the app,
// in tests, and later on a server for PvP.
//
// A battle is 3 Cosmi against 3 Cosmi. Each round both sides secretly plan which cards
// each Cosmi plays, then everything resolves in Swiftness order.

import { classMultiplier, starlightMultiplier } from '../data/classes.js';
import { getPart } from '../data/parts.js';
import { cosmiStats, cosmiCards } from './cosmi.js';
import { createRng } from './rng.js';

export const RULES = {
  openingHand: 6,
  drawPerRound: 3,
  handLimit: 10,
  startEnergy: 3,
  energyPerRound: 2,
  maxEnergy: 10,
  maxCardsPerCosmi: 4,
  copiesPerCard: 2,
  sameClassBonus: 1.1,
  rallyPerStack: 0.2,
  maxStacks: 3,
  critMultiplier: 1.5,
  dazedMissChance: 0.5,
  soakedSwiftPerStack: 0.15,
  scorchedPct: 0.05,
  overtimeRound: 10,
  overtimeStartPct: 0.1,
  overtimeStepPct: 0.05,
  maxRounds: 30,
  // Shield lasts the rest of the round it was gained in plus the whole next round.
  // New shield adds on top and restarts the timer.
  shieldTicks: 2,
};

// Status length in end-of-round ticks. 2 means "the rest of this round and all of the next".
export const STATUS_TICKS = { scorched: 2, soaked: 2, rooted: 2, spooked: 2, rallied: 2, shrouded: 2, dazed: 3 };

// Statuses stack up to RULES.maxStacks. Most get stronger per stack and refresh their timer;
// Spooked and Shrouded can't get stronger, so each extra stack makes them last a round longer.
export const STACKS_EXTEND = new Set(['spooked', 'shrouded']);
export const stacksOf = (unit, status) => (unit.statuses[status] ? unit.stacks[status] || 1 : 0);
// Rooted: 1 stack allows 2 cards a round, 2 or more stacks allow only 1.
export const rootedLimit = (unit) => Math.max(1, 3 - stacksOf(unit, 'rooted'));

export const maxHpFor = (stats) => stats.vigor * 4 + 60;
const critChance = (stats) => stats.nerve / 400;
const comboBonus = (stats) => 1 + stats.knack / 400;
const lastBreathTurns = (stats) => Math.min(3, 1 + Math.floor(stats.nerve / 20));

const otherSide = (side) => (side === 'A' ? 'B' : 'A');
const isUp = (u) => !u.fainted;

// Three rows, one Cosmi each. Attacks hit the front row first, then the middle, then the back.
export const ROWS = ['front', 'middle', 'back'];
// Puts a team in row order and gives each Cosmi its own row (an old 'back, back' team becomes middle, back).
export function arrangeRows(team) {
  const rank = (r) => (ROWS.includes(r) ? ROWS.indexOf(r) : ROWS.length);
  return team.map((m, i) => ({ m, i })).sort((a, b) => rank(a.m.row) - rank(b.m.row) || a.i - b.i).map(({ m }, i) => ({ ...m, row: ROWS[i] }));
}

// team: [{ cosmi, row: 'front' | 'middle' | 'back' }] x 3
export function createBattle({ teamA, teamB, seed = 1, names = { A: 'Player', B: 'Opponent' } }) {
  const rng = createRng(seed);
  const state = {
    seed, round: 0, over: false, winner: null, names,
    sides: { A: makeSide('A', teamA), B: makeSide('B', teamB) },
    log: [],
    events: [],
    _rng: rng,
    _nextCard: 0,
  };
  for (const key of ['A', 'B']) {
    const side = state.sides[key];
    for (const unit of side.units) {
      for (const card of cosmiCards(unit.cosmi)) {
        for (let i = 0; i < RULES.copiesPerCard; i++) side.deck.push({ iid: `c${state._nextCard++}`, cardId: card.id, owner: unit.uid });
      }
    }
    side.deck = rng.shuffle(side.deck);
    side.energy = RULES.startEnergy;
    draw(state, key, RULES.openingHand);
  }
  state.round = 1;
  say(state, `Round 1 begins. Both sides have ${RULES.startEnergy} energy.`);
  return state;
}

function makeSide(key, team) {
  if (!team || team.length !== 3) throw new Error(`Side ${key} needs exactly 3 Cosmi.`);
  return {
    key, energy: 0, hand: [], deck: [], discard: [], drained: false,
    units: arrangeRows(team).map(({ cosmi, row }, i) => {
      const stats = cosmiStats(cosmi);
      const maxHp = maxHpFor(stats);
      return {
        uid: `${key}${i}`, side: key, name: cosmi.name, body: cosmi.body, cosmi, row,
        stats, maxHp, hp: maxHp, shield: 0, shieldTicks: 0, statuses: {}, stacks: {}, lastBreath: 0, usedLastBreath: false, fainted: false,
      };
    }),
  };
}

function say(state, text, event) {
  state.log.push(`[R${state.round}] ${text}`);
  if (event) state.events.push({ round: state.round, ...event, after: snapshot(state) });
}

// What every Cosmi looks like right after an event, so a screen can replay a round step by step.
export function snapshot(state) {
  const units = {};
  for (const key of ['A', 'B']) {
    for (const u of state.sides[key].units) {
      units[u.uid] = { hp: u.hp, shield: u.shield, shieldTicks: u.shieldTicks || 0, lastBreath: u.lastBreath, fainted: u.fainted, statuses: { ...u.statuses }, stacks: { ...u.stacks } };
    }
  }
  return { units, energy: { A: state.sides.A.energy, B: state.sides.B.energy } };
}

export const cardOf = (inst) => getPart(inst.cardId).card;
export const unitById = (state, uid) => state.sides[uid[0]].units.find((u) => u.uid === uid);

function draw(state, key, count) {
  const side = state.sides[key];
  for (let i = 0; i < count; i++) {
    if (side.hand.length >= RULES.handLimit) return;
    if (side.deck.length === 0) {
      if (side.discard.length === 0) return;
      side.deck = state._rng.shuffle(side.discard);
      side.discard = [];
    }
    side.hand.push(side.deck.pop());
  }
}

// Checks a plan before it is used. plan: [{ uid, cards: [iid, ...] }]. Returns null if fine, or a reason.
export function validatePlan(state, key, plan) {
  const side = state.sides[key];
  let cost = 0;
  const seen = new Set();
  for (const { uid, cards } of plan) {
    const unit = side.units.find((u) => u.uid === uid);
    if (!unit) return `${uid} is not on side ${key}.`;
    if (unit.fainted) return `${unit.name} has fainted.`;
    if (cards.length > RULES.maxCardsPerCosmi) return `${unit.name} can play at most ${RULES.maxCardsPerCosmi} cards.`;
    for (const iid of cards) {
      if (seen.has(iid)) return `Card ${iid} is used twice.`;
      seen.add(iid);
      const inst = side.hand.find((c) => c.iid === iid);
      if (!inst) return `Card ${iid} is not in hand.`;
      if (inst.owner !== uid) return `${cardOf(inst).name} belongs to another Cosmi.`;
      cost += cardOf(inst).cost;
    }
  }
  if (cost > side.energy) return `Plan costs ${cost} energy but only ${side.energy} is available.`;
  return null;
}

// Resolves one round from both plans, then starts the next round unless the battle is over.
export function resolveRound(state, planA, planB) {
  if (state.over) throw new Error('The battle is over.');
  const plans = { A: planA, B: planB };
  for (const key of ['A', 'B']) {
    const reason = validatePlan(state, key, plans[key]);
    if (reason) throw new Error(`Side ${key}: ${reason}`);
  }

  // Pay energy and take the planned cards out of hand.
  const queue = {};
  for (const key of ['A', 'B']) {
    const side = state.sides[key];
    for (const { uid, cards } of plans[key]) {
      if (!cards.length) continue;
      queue[uid] = cards.map((iid) => side.hand.find((c) => c.iid === iid));
      for (const inst of queue[uid]) side.energy -= cardOf(inst).cost;
      side.hand = side.hand.filter((c) => !cards.includes(c.iid));
    }
  }

  // Swiftness order: fastest first, ties go to lower current health, then random.
  const actors = Object.keys(queue).map((uid) => unitById(state, uid));
  const tie = new Map(actors.map((u) => [u.uid, state._rng.next()]));
  actors.sort((x, y) => swiftOf(y) - swiftOf(x) || x.hp - y.hp || tie.get(x.uid) - tie.get(y.uid));

  for (const actor of actors) {
    const cards = queue[actor.uid];
    let played = 0;
    for (const inst of cards) {
      if (actor.fainted) continue; // a fainted Cosmi's cards leave the game
      state.sides[actor.side].discard.push(inst);
      if (state.over) continue;
      const card = cardOf(inst);
      if (actor.statuses.rooted && played >= rootedLimit(actor)) {
        say(state, `${actor.name} is Rooted and cannot play ${card.name}.`, { type: 'fizzle', uid: actor.uid, card: card.id, reason: 'rooted' });
        continue;
      }
      if (actor.statuses.spooked && card.damage > 0) {
        say(state, `${actor.name} is Spooked and cannot attack with ${card.name}.`, { type: 'fizzle', uid: actor.uid, card: card.id, reason: 'spooked' });
        continue;
      }
      played++;
      playCard(state, actor, card, cards.length >= 2);
      checkWinner(state);
    }
  }

  endRound(state);
  return state;
}

export function swiftOf(unit) {
  return unit.stats.swift * (1 - RULES.soakedSwiftPerStack * stacksOf(unit, 'soaked'));
}

// The order Cosmi will act in this round, if they play cards: fastest first, then lower health.
// (Exact ties are settled by a coin flip when the round resolves.)
export function turnOrder(state) {
  return [...state.sides.A.units, ...state.sides.B.units].filter(isUp)
    .sort((x, y) => swiftOf(y) - swiftOf(x) || x.hp - y.hp);
}

function livingAllies(state, unit) {
  return state.sides[unit.side].units.filter(isUp);
}

function lowestAlly(state, unit) {
  return livingAllies(state, unit).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
}

// Picks the enemy a card hits: front, then middle, then back (back first for targetBack),
// skipping Shrouded Cosmi while any other enemy can be targeted, then the lowest health.
export function pickTarget(state, actor, card) {
  const enemies = state.sides[otherSide(actor.side)].units.filter(isUp);
  if (!enemies.length) return null;
  const visible = enemies.filter((u) => !u.statuses.shrouded);
  const pool = visible.length ? visible : enemies;
  const order = card.effect && card.effect.targetBack ? [...ROWS].reverse() : ROWS;
  const row = order.find((r) => pool.some((u) => u.row === r));
  const inRow = pool.filter((u) => u.row === row);
  const candidates = inRow.length ? inRow : pool;
  return candidates.slice().sort((a, b) => a.hp + a.shield - (b.hp + b.shield))[0];
}

function playCard(state, actor, card, isCombo) {
  const rng = state._rng;
  const fx = card.effect || {};
  const enemySide = state.sides[otherSide(actor.side)];
  say(state, `${actor.name} plays ${card.name}.`, { type: 'play', uid: actor.uid, card: card.id });

  // Shield goes on first.
  if (card.shield > 0) {
    const receivers = fx.shieldTo === 'allies' ? livingAllies(state, actor) : fx.shieldTo === 'ally' ? [lowestAlly(state, actor)] : [actor];
    for (const r of receivers) {
      r.shield += card.shield;
      r.shieldTicks = RULES.shieldTicks;
      say(state, `${r.name} gains ${card.shield} shield.`, { type: 'shield', uid: r.uid, amount: card.shield });
    }
  }

  let target = null;
  let hit = false;
  if (card.damage > 0) {
    target = pickTarget(state, actor, card);
    if (!target) return;
    if (actor.statuses.dazed) {
      // Each Dazed stack covers one attack.
      actor.stacks.dazed = stacksOf(actor, 'dazed') - 1;
      if (actor.stacks.dazed <= 0) { delete actor.statuses.dazed; delete actor.stacks.dazed; }
      if (rng.chance(RULES.dazedMissChance)) {
        say(state, `${actor.name} is Dazed and misses.`, { type: 'miss', uid: actor.uid });
        target = null;
      }
    }
    if (target) {
      let mult = classMultiplier(card.class, target.body);
      if (card.class === actor.body) mult *= RULES.sameClassBonus;
      mult *= starlightMultiplier(card.class, state.round);
      if (actor.statuses.rallied) mult *= 1 + RULES.rallyPerStack * stacksOf(actor, 'rallied');
      if (fx.bonusVs && target.statuses[fx.bonusVs]) mult *= 1 + fx.pct / 100;
      if (isCombo) mult *= comboBonus(actor.stats);
      const crit = rng.chance(critChance(actor.stats));
      if (crit) mult *= RULES.critMultiplier;
      const amount = Math.round(card.damage * mult);
      dealDamage(state, target, amount, { pierce: !!fx.pierce, crit, from: actor });
      hit = true;
      if (fx.splash) {
        const others = enemySide.units.filter((u) => isUp(u) && u !== target);
        if (others.length) {
          const second = others.sort((a, b) => a.hp - b.hp)[0];
          dealDamage(state, second, Math.round(fx.splash * classMultiplier(card.class, second.body)), { from: actor, splash: true });
        }
      }
    }
  }

  if (fx.status) {
    const on = fx.on === 'target' ? (hit && target && isUp(target) ? [target] : [])
      : fx.on === 'allies' ? livingAllies(state, actor)
      : fx.on === 'ally' ? [lowestAlly(state, actor)]
      : [actor];
    for (const u of on) addStatus(state, u, fx.status);
  }
  if (fx.heal) {
    const who = fx.on === 'ally' ? lowestAlly(state, actor) : actor;
    if (who && !who.lastBreath) {
      const healed = Math.min(fx.heal, who.maxHp - who.hp);
      who.hp += healed;
      say(state, `${who.name} heals ${healed}.`, { type: 'heal', uid: who.uid, amount: healed });
    }
  }
  if (fx.gainEnergy) {
    const side = state.sides[actor.side];
    const gained = Math.min(fx.gainEnergy, RULES.maxEnergy - side.energy);
    side.energy += gained;
    say(state, `${state.names[actor.side]} gains ${gained} energy.`, { type: 'energy', side: actor.side, uid: actor.uid, amount: gained });
  }
  if (fx.drainEnergy && !enemySide.drained && enemySide.energy > 0) {
    const lost = Math.min(fx.drainEnergy, enemySide.energy);
    enemySide.energy -= lost;
    enemySide.drained = true;
    say(state, `${state.names[enemySide.key]} loses ${lost} energy.`, { type: 'drain', side: enemySide.key, amount: lost });
  }
  if (fx.draw && (!fx.combo || isCombo)) {
    draw(state, actor.side, fx.draw);
    say(state, `${state.names[actor.side]} draws ${fx.draw} card.`, { type: 'draw', side: actor.side, amount: fx.draw });
  }
}

export function addStatus(state, unit, status) {
  const had = stacksOf(unit, status);
  const stacks = Math.min(RULES.maxStacks, had + 1);
  unit.stacks[status] = stacks;
  unit.statuses[status] = STACKS_EXTEND.has(status)
    ? Math.max(unit.statuses[status] || 0, STATUS_TICKS[status] + 2 * (stacks - 1))
    : STATUS_TICKS[status];
  const label = `${status[0].toUpperCase()}${status.slice(1)}${stacks > 1 ? ` x${stacks}` : ''}`;
  say(state, `${unit.name} is ${label}.`, { type: 'status', uid: unit.uid, status, stacks });
}

// Applies damage with shields and the Last Breath rule.
function dealDamage(state, unit, amount, { pierce = false, crit = false, splash = false, raw = false } = {}) {
  if (unit.fainted) return;
  let rest = amount;
  if (!pierce && !raw && unit.shield > 0) {
    const absorbed = Math.min(unit.shield, rest);
    unit.shield -= absorbed;
    rest -= absorbed;
  }
  const note = `${crit ? ' Critical hit!' : ''}${splash ? ' (splash)' : ''}`;
  const report = () => say(state, `${unit.name} takes ${amount} damage${rest < amount ? ` (${amount - rest} blocked)` : ''}.${note}`,
    { type: 'damage', uid: unit.uid, amount, blocked: amount - rest, crit, splash });

  if (unit.lastBreath > 0) {
    if (rest > 0) unit.lastBreath -= 1;
    report();
    if (unit.lastBreath === 0) faint(state, unit);
    return;
  }
  unit.hp -= rest;
  const overkill = Math.max(0, -unit.hp);
  if (unit.hp < 0) unit.hp = 0;
  report();
  if (unit.hp > 0) return;
  if (!unit.usedLastBreath && overkill < unit.stats.nerve) {
    unit.usedLastBreath = true;
    unit.lastBreath = lastBreathTurns(unit.stats);
    say(state, `${unit.name} holds on in Last Breath (${unit.lastBreath} turns).`, { type: 'lastBreath', uid: unit.uid, turns: unit.lastBreath });
  } else {
    faint(state, unit);
  }
}

function faint(state, unit) {
  unit.fainted = true;
  unit.lastBreath = 0;
  unit.hp = 0;
  unit.shield = 0;
  unit.shieldTicks = 0;
  unit.statuses = {};
  unit.stacks = {};
  const side = state.sides[unit.side];
  // A fainted Cosmi's cards leave the game.
  side.hand = side.hand.filter((c) => c.owner !== unit.uid);
  side.deck = side.deck.filter((c) => c.owner !== unit.uid);
  side.discard = side.discard.filter((c) => c.owner !== unit.uid);
  say(state, `${unit.name} faints.`, { type: 'faint', uid: unit.uid });
}

function checkWinner(state) {
  if (state.over) return;
  const aDown = state.sides.A.units.every((u) => u.fainted);
  const bDown = state.sides.B.units.every((u) => u.fainted);
  if (aDown || bDown) {
    state.over = true;
    state.winner = aDown && bDown ? 'draw' : aDown ? 'B' : 'A';
    say(state, state.winner === 'draw' ? 'The battle ends in a draw.' : `${state.names[state.winner]} wins!`, { type: 'end', winner: state.winner });
  }
}

function endRound(state) {
  const all = [...state.sides.A.units, ...state.sides.B.units];
  if (!state.over) {
    for (const u of all.filter(isUp)) {
      if (u.statuses.scorched) dealDamage(state, u, Math.round(u.maxHp * RULES.scorchedPct * stacksOf(u, 'scorched')), { raw: true });
    }
    if (state.round >= RULES.overtimeRound) {
      const pct = RULES.overtimeStartPct + RULES.overtimeStepPct * (state.round - RULES.overtimeRound);
      say(state, `Overtime: every Cosmi loses ${Math.round(pct * 100)}% of max Vigor.`, { type: 'overtime', pct });
      for (const u of all.filter(isUp)) dealDamage(state, u, Math.round(u.maxHp * pct), { raw: true });
    }
  }
  for (const u of all.filter(isUp)) {
    for (const s of Object.keys(u.statuses)) {
      u.statuses[s] -= 1;
      if (u.statuses[s] <= 0) { delete u.statuses[s]; delete u.stacks[s]; }
    }
    if (u.shield > 0) {
      u.shieldTicks = (u.shieldTicks || 1) - 1;
      if (u.shieldTicks <= 0) {
        if (u.shield) say(state, `${u.name}'s shield fades.`, { type: 'shieldFade', uid: u.uid });
        u.shield = 0;
        u.shieldTicks = 0;
      }
    }
  }
  checkWinner(state);
  if (state.over) return;
  if (state.round >= RULES.maxRounds) {
    state.over = true;
    state.winner = 'draw';
    say(state, 'Round limit reached. The battle ends in a draw.', { type: 'end', winner: 'draw' });
    return;
  }
  // Last Breath counts down once per round.
  for (const u of all.filter((x) => isUp(x) && x.lastBreath > 0)) {
    u.lastBreath -= 1;
    if (u.lastBreath === 0) faint(state, u);
  }
  checkWinner(state);
  if (state.over) return;

  state.round += 1;
  for (const key of ['A', 'B']) {
    const side = state.sides[key];
    side.drained = false;
    side.energy = Math.min(RULES.maxEnergy, side.energy + RULES.energyPerRound);
    draw(state, key, RULES.drawPerRound);
  }
  say(state, `Round ${state.round} begins. Energy: ${state.names.A} ${state.sides.A.energy}, ${state.names.B} ${state.sides.B.energy}.`, { type: 'round', round: state.round });
}

// One-line health summary of both teams, handy for logs.
export function summary(state) {
  const line = (key) => state.sides[key].units.map((u) =>
    `${u.name} ${u.fainted ? 'fainted' : u.lastBreath ? `Last Breath ${u.lastBreath}` : `${u.hp}/${u.maxHp}`}`).join(', ');
  return `${state.names.A}: ${line('A')} | ${state.names.B}: ${line('B')}`;
}
