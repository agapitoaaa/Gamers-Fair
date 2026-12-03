// Milestone 2 battle screen: your 3 Cosmi against an AI team that plays random cards.
// You pick cards from your hand (click, or drag onto the Cosmi that owns them), end the turn,
// then the round replays step by step with hit numbers and status icons.

import { CLASSES } from '../data/classes.js';
import { getPart } from '../data/parts.js';
import { STARTER_TEAMS, AI_TEAMS, teamRoster } from '../data/starters.js';
import { createBattle, resolveRound, snapshot, cardOf, unitById, RULES } from '../engine/battle.js';
import { randomPlan } from '../engine/ai.js';
import { createRng } from '../engine/rng.js';
import { emptyPlan, toggleCard, blockReason, energyLeft, toEnginePlan } from '../engine/plan.js';
import { cosmiSvg, partArt } from './cosmi-art.js';
import { esc, cardText, STATUS_INFO } from './cards.js';

const $ = (id) => document.getElementById(id);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const game = {
  state: null, draft: null, brain: null, busy: false, fast: false,
  pick: { A: STARTER_TEAMS[0].id, B: AI_TEAMS[0].id },
};

// ---------- Team setup ----------

function teamCard(team, key) {
  const selected = game.pick[key] === team.id;
  const art = teamRoster(team).map(({ cosmi }) => `<div class="mini">${cosmiSvg(cosmi, { flip: key === 'B' })}<span>${esc(cosmi.name)}</span></div>`).join('');
  return `<button class="team-pick${selected ? ' on' : ''}" data-key="${key}" data-team="${esc(team.id)}" aria-pressed="${selected}">
    <strong>${esc(team.name)}</strong><div class="minis">${art}</div></button>`;
}

function renderSetup() {
  $('pickA').innerHTML = STARTER_TEAMS.map((t) => teamCard(t, 'A')).join('');
  $('pickB').innerHTML = AI_TEAMS.map((t) => teamCard(t, 'B')).join('');
}

for (const id of ['pickA', 'pickB']) {
  $(id).addEventListener('click', (e) => {
    const btn = e.target.closest('.team-pick');
    if (!btn) return;
    game.pick[btn.dataset.key] = btn.dataset.team;
    renderSetup();
  });
}

function startBattle() {
  const a = STARTER_TEAMS.find((t) => t.id === game.pick.A);
  const b = AI_TEAMS.find((t) => t.id === game.pick.B);
  const seed = (Date.now() % 2147483646) + 1;
  game.state = createBattle({ teamA: teamRoster(a), teamB: teamRoster(b), seed, names: { A: a.name, B: b.name } });
  game.brain = createRng(seed * 31 + 7);
  game.draft = emptyPlan(game.state, 'A');
  game.busy = false;
  game.fast = false;
  $('setup').hidden = true;
  $('arena').hidden = false;
  $('over').hidden = true;
  buildField();
  renderAll();
}

$('startBattle').addEventListener('click', startBattle);

// ---------- Field ----------

function unitShell(u) {
  const cls = CLASSES[u.body];
  return `<div class="unit" data-uid="${u.uid}" data-side="${u.side}" style="--cls:${cls.color}">
    <div class="art">${cosmiSvg(u.cosmi, { flip: u.side === 'B' })}<div class="floats"></div></div>
    <div class="info">
      <div class="unit-head"><span class="uname">${esc(u.name)}</span><span class="uclass">${esc(cls.name)} · ${u.row}</span></div>
      <div class="hp"><span class="hp-fill"></span><span class="hp-shield"></span><span class="hp-text"></span></div>
      <div class="statuses"></div>
      ${u.side === 'A' ? '<div class="queue"></div>' : ''}
    </div>
  </div>`;
}

// Back row sits on the outside, front row faces the enemy.
function buildField() {
  const s = game.state;
  for (const key of ['A', 'B']) {
    const units = s.sides[key].units;
    const col = (row) => `<div class="col ${row}">${units.filter((u) => u.row === row).map(unitShell).join('')}</div>`;
    $(`side${key}`).innerHTML = key === 'A' ? col('back') + col('front') : col('front') + col('back');
  }
  $('nameA').textContent = s.names.A;
  $('nameB').textContent = s.names.B;
}

const unitEl = (uid) => document.querySelector(`.unit[data-uid="${uid}"]`);

// Draws health, shield, statuses and Last Breath for every Cosmi from a snapshot.
function paintUnits(snap) {
  for (const [uid, v] of Object.entries(snap.units)) {
    const el = unitEl(uid);
    const u = unitById(game.state, uid);
    const pct = Math.max(0, Math.round((v.hp / u.maxHp) * 100));
    el.querySelector('.hp-fill').style.width = `${pct}%`;
    el.querySelector('.hp-fill').dataset.level = pct <= 25 ? 'low' : pct <= 50 ? 'mid' : 'high';
    el.querySelector('.hp-shield').style.width = `${Math.min(100, Math.round((v.shield / u.maxHp) * 100))}%`;
    el.querySelector('.hp-text').textContent = v.fainted ? 'Fainted' : v.lastBreath ? `Last Breath · ${v.lastBreath}` : `${v.hp}/${u.maxHp}${v.shield ? ` +${v.shield}` : ''}`;
    el.classList.toggle('fainted', v.fainted);
    el.classList.toggle('breath', !!v.lastBreath && !v.fainted);
    el.querySelector('.statuses').innerHTML = Object.keys(v.statuses).map((s) =>
      `<span class="status s-${s}" title="${esc(STATUS_INFO[s].name)}: ${esc(STATUS_INFO[s].text)}">${esc(STATUS_INFO[s].short)}</span>`).join('');
  }
  $('enemyEnergy').textContent = snap.energy.B;
}

function paintEnergy() {
  const s = game.state;
  const left = game.busy ? s.sides.A.energy : energyLeft(s, 'A', game.draft);
  const orbs = Array.from({ length: RULES.maxEnergy }, (_, i) => `<span class="orb${i < left ? ' full' : i < s.sides.A.energy ? ' spent' : ''}"></span>`).join('');
  $('energy').innerHTML = `<span class="energy-num">${left}</span><span class="orbs">${orbs}</span>`;
  $('round').textContent = `Round ${s.round}`;
  $('enemyHand').textContent = s.sides.B.hand.length;
  const star = s.round <= 3 ? 'Dawn: Solar cards +10%' : s.round >= 5 ? 'Night: Lunar cards +10%' : 'Dusk';
  $('starlight').textContent = s.round >= RULES.overtimeRound ? `Overtime · ${star}` : star;
}

function cardHtml(inst, { planned = 0, reason = null, mini = false } = {}) {
  const card = cardOf(inst);
  const owner = unitById(game.state, inst.owner);
  const cls = CLASSES[card.class];
  const stats = [card.damage ? `<span class="dmg">${card.damage}<small> dmg</small></span>` : '', card.shield ? `<span class="shd">${card.shield}<small> shield</small></span>` : ''].join('');
  if (mini) return `<button class="qcard" data-iid="${inst.iid}" style="--cls:${cls.color}" title="Take back ${esc(card.name)}">${esc(card.name)} <b>${card.cost}</b></button>`;
  return `<button class="card${planned ? ' planned' : ''}${reason ? ' blocked' : ''}" data-iid="${inst.iid}" draggable="${!reason || planned ? 'true' : 'false'}"
      style="--cls:${cls.color}; --owner:${CLASSES[owner.body].color}" title="${esc(reason || '')}">
    <span class="cost">${card.cost}</span>
    ${planned ? `<span class="order">${planned}</span>` : ''}
    <span class="owner">${esc(owner.name)}</span>
    <span class="cname">${esc(card.name)}</span>
    <span class="cart">${partArt(card.id, owner.body)}<span class="cslot">${esc(getPart(card.id).name)}</span></span>
    <span class="cstats">${stats}</span>
    <span class="ctext">${esc(cardText(card))}</span>
    <span class="cclass">${esc(cls.name)}</span>
  </button>`;
}

function paintHand() {
  const s = game.state;
  const hand = s.sides.A.hand;
  const order = new Map();
  for (const iids of Object.values(game.draft)) iids.forEach((iid, i) => order.set(iid, i + 1));
  // Group cards by owner so each Cosmi's cards sit together.
  const owners = s.sides.A.units.map((u) => u.uid);
  const sorted = hand.slice().sort((x, y) => owners.indexOf(x.owner) - owners.indexOf(y.owner) || cardOf(x).cost - cardOf(y).cost);
  $('hand').innerHTML = sorted.map((inst) => cardHtml(inst, {
    planned: order.get(inst.iid) || 0,
    reason: game.busy ? 'Wait for the round to finish.' : order.has(inst.iid) ? null : blockReason(s, 'A', game.draft, inst),
  })).join('') || '<p class="empty">No cards in hand.</p>';
  for (const u of s.sides.A.units) {
    const q = unitEl(u.uid).querySelector('.queue');
    q.innerHTML = (game.draft[u.uid] || []).map((iid) => cardHtml(hand.find((c) => c.iid === iid), { mini: true })).join('');
  }
  const planned = toEnginePlan(game.draft).length;
  $('endTurn').disabled = game.busy || s.over;
  $('endTurn').textContent = planned ? 'End turn' : 'Pass turn';
  $('clearPlan').disabled = game.busy || !planned;
}

function renderAll() {
  paintUnits(snapshot(game.state));
  paintEnergy();
  paintHand();
  paintLog();
}

function paintLog() {
  $('battleLog').innerHTML = game.state.log.map((l) => `<li>${esc(l)}</li>`).join('');
  $('battleLog').scrollTop = $('battleLog').scrollHeight;
}

// ---------- Planning ----------

function flash(text) {
  const el = $('hint');
  el.textContent = text;
  el.classList.remove('show');
  void el.offsetWidth;
  el.classList.add('show');
}

function toggle(iid) {
  if (game.busy || game.state.over) return;
  const inst = game.state.sides.A.hand.find((c) => c.iid === iid);
  if (!inst) return;
  const planned = (game.draft[inst.owner] || []).includes(iid);
  const reason = planned ? null : blockReason(game.state, 'A', game.draft, inst);
  if (reason) return flash(reason);
  game.draft = toggleCard(game.state, 'A', game.draft, inst);
  paintEnergy();
  paintHand();
}

$('hand').addEventListener('click', (e) => {
  const card = e.target.closest('.card');
  if (card) toggle(card.dataset.iid);
});
$('sideA').addEventListener('click', (e) => {
  const q = e.target.closest('.qcard');
  if (q) toggle(q.dataset.iid);
});

// Drag a card onto the Cosmi that owns it.
$('hand').addEventListener('dragstart', (e) => {
  const card = e.target.closest('.card');
  if (!card) return;
  e.dataTransfer.setData('text/plain', card.dataset.iid);
  e.dataTransfer.effectAllowed = 'move';
  const inst = game.state.sides.A.hand.find((c) => c.iid === card.dataset.iid);
  unitEl(inst.owner).classList.add('drop-ok');
});
$('hand').addEventListener('dragend', () => document.querySelectorAll('.drop-ok').forEach((el) => el.classList.remove('drop-ok')));
$('sideA').addEventListener('dragover', (e) => {
  if (e.target.closest('.unit')) e.preventDefault();
});
$('sideA').addEventListener('drop', (e) => {
  const el = e.target.closest('.unit');
  const iid = e.dataTransfer.getData('text/plain');
  document.querySelectorAll('.drop-ok').forEach((x) => x.classList.remove('drop-ok'));
  if (!el || !iid) return;
  e.preventDefault();
  const inst = game.state.sides.A.hand.find((c) => c.iid === iid);
  if (!inst) return;
  if (inst.owner !== el.dataset.uid) return flash(`${cardOf(inst).name} belongs to ${unitById(game.state, inst.owner).name}.`);
  if (!(game.draft[inst.owner] || []).includes(iid)) toggle(iid);
});

$('clearPlan').addEventListener('click', () => {
  if (game.busy) return;
  game.draft = emptyPlan(game.state, 'A');
  paintEnergy();
  paintHand();
});

// ---------- Round playback ----------

function float(uid, text, kind) {
  const layer = unitEl(uid).querySelector('.floats');
  const el = document.createElement('span');
  el.className = `float ${kind}`;
  el.textContent = text;
  el.style.left = `${35 + Math.random() * 30}%`;
  layer.appendChild(el);
  setTimeout(() => el.remove(), game.fast ? 50 : 1300);
}

function banner(text, color) {
  const el = $('banner');
  el.textContent = text;
  el.style.setProperty('--cls', color || 'var(--gold)');
  el.classList.remove('show');
  void el.offsetWidth;
  el.classList.add('show');
}

const pause = (ms) => (game.fast ? Promise.resolve() : wait(ms));

async function playEvent(ev) {
  const name = (uid) => unitById(game.state, uid).name;
  switch (ev.type) {
    case 'play': {
      document.querySelectorAll('.unit.acting').forEach((el) => el.classList.remove('acting'));
      unitEl(ev.uid).classList.add('acting');
      const card = cardOf({ cardId: ev.card });
      banner(`${name(ev.uid)} · ${card.name}`, CLASSES[card.class].color);
      paintUnits(ev.after);
      return pause(650);
    }
    case 'damage': {
      paintUnits(ev.after);
      const el = unitEl(ev.uid);
      el.classList.remove('hit');
      void el.offsetWidth;
      el.classList.add('hit');
      const taken = ev.amount - ev.blocked;
      if (ev.blocked) float(ev.uid, `${ev.blocked} blocked`, 'block');
      float(ev.uid, ev.crit ? `-${taken}!` : `-${taken}`, ev.crit ? 'crit' : 'dmg');
      return pause(ev.splash ? 350 : 500);
    }
    case 'shield': paintUnits(ev.after); float(ev.uid, `+${ev.amount} shield`, 'block'); return pause(320);
    case 'heal': paintUnits(ev.after); if (ev.amount > 0) float(ev.uid, `+${ev.amount}`, 'heal'); return pause(320);
    case 'status': paintUnits(ev.after); float(ev.uid, STATUS_INFO[ev.status].name, `st s-${ev.status}`); return pause(380);
    case 'miss': paintUnits(ev.after); float(ev.uid, 'Miss', 'miss'); return pause(420);
    case 'fizzle': paintUnits(ev.after); float(ev.uid, ev.reason === 'spooked' ? 'Too spooked' : 'Rooted', 'miss'); return pause(420);
    case 'lastBreath': paintUnits(ev.after); float(ev.uid, 'Last Breath!', 'crit'); return pause(550);
    case 'faint': paintUnits(ev.after); return pause(600);
    case 'drain': paintUnits(ev.after); banner(`${game.state.names[ev.side]} loses ${ev.amount} energy`); return pause(450);
    case 'draw': return pause(150);
    case 'overtime': banner(`Overtime: everyone loses ${Math.round(ev.pct * 100)}% health`, 'var(--bad)'); paintUnits(ev.after); return pause(700);
    default: paintUnits(ev.after); return pause(100);
  }
}

async function endTurn() {
  const s = game.state;
  if (game.busy || s.over) return;
  game.busy = true;
  game.fast = false;
  $('skip').hidden = false;
  const before = snapshot(s);
  const start = s.events.length;
  const enemyPlan = randomPlan(s, 'B', game.brain);
  resolveRound(s, toEnginePlan(game.draft), enemyPlan);
  game.draft = emptyPlan(s, 'A');
  paintHand();
  $('hand').classList.add('dim');
  paintUnits(before);
  for (const ev of s.events.slice(start)) await playEvent(ev);
  document.querySelectorAll('.unit.acting').forEach((el) => el.classList.remove('acting'));
  $('hand').classList.remove('dim');
  $('skip').hidden = true;
  game.busy = false;
  renderAll();
  if (s.over) showOver();
  else banner(`Round ${s.round}: +${RULES.energyPerRound} energy, ${RULES.drawPerRound} new cards`);
}

$('endTurn').addEventListener('click', endTurn);
$('skip').addEventListener('click', () => { game.fast = true; });

function showOver() {
  const s = game.state;
  const won = s.winner === 'A';
  $('overTitle').textContent = s.winner === 'draw' ? 'Draw' : won ? 'Victory!' : 'Defeat';
  $('overText').textContent = s.winner === 'draw' ? `Both teams fell after ${s.round} rounds.`
    : won ? `${s.names.A} beat ${s.names.B} in ${s.round} rounds.` : `${s.names.B} won in ${s.round} rounds. Try a different plan or team.`;
  $('over').dataset.result = s.winner === 'draw' ? 'draw' : won ? 'win' : 'loss';
  $('over').hidden = false;
}

$('rematch').addEventListener('click', startBattle);
function backToSetup() {
  $('arena').hidden = true;
  $('setup').hidden = false;
  game.state = null;
}
$('newTeams').addEventListener('click', backToSetup);
$('forfeit').addEventListener('click', () => {
  if (game.busy) return;
  backToSetup();
});
$('toggleLog').addEventListener('click', () => {
  const box = $('logBox');
  box.hidden = !box.hidden;
  $('toggleLog').setAttribute('aria-pressed', String(!box.hidden));
  paintLog();
});

document.addEventListener('keydown', (e) => {
  if (!game.state || $('arena').hidden) return;
  if (e.key === 'Enter' && !game.busy && !e.target.closest('button')) endTurn();
  if (e.key === ' ' && game.busy) { e.preventDefault(); game.fast = true; }
});

renderSetup();
