// Battle screen: your 3 Cosmi against an AI team. Easy plays random cards; Normal and Hard plan ahead.
// You pick cards from your hand (click, or drag onto the Cosmi that owns them), end the turn,
// then the round replays step by step with hit numbers and status icons.

import { CLASSES } from '../data/classes.js';
import { getPart } from '../data/parts.js';
import { FOE_TIERS, randomTeam } from '../data/starters.js';
import { teamRosterOf, teamReady, rewardBattle, rewardFor, setAiLevel, AI_LEVELS, TEAM_SIZE } from '../engine/profile.js';
import { getProfile, update, onChange, showTab } from './store.js';
import { createBattle, resolveRound, snapshot, cardOf, unitById, turnOrder, swiftOf, RULES } from '../engine/battle.js';
import { aiPlan, DIFFICULTIES } from '../engine/ai.js';
import { createRng } from '../engine/rng.js';
import { emptyPlan, toggleCard, blockReason, energyLeft, toEnginePlan } from '../engine/plan.js';
import { cosmiSvg, partArt } from './cosmi-art.js';
import { esc, cardText, STATUS_INFO } from './cards.js';
import { sceneSvg, SCENE_FOR_CLASS } from './scene.js';
import { cardFace } from './cosmi-info.js';
import { play as sfx } from './sound.js';
import { STAGES, getStage } from '../data/story.js';
import { stageTeam, finishStage, stageReward } from '../engine/story.js';
import { attack, impact, splash, support } from './attack-fx.js';

const $ = (id) => document.getElementById(id);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const game = {
  state: null, draft: null, brain: null, busy: false, fast: false, actor: null, seen: new Set(), order: null,
  pick: { B: 'rookie' }, foe: null,
};

// ---------- Team setup ----------

function tierCard(tier) {
  const selected = game.pick.B === tier;
  const info = FOE_TIERS[tier];
  const tag = tier === 'veteran' ? '<span class="tier veteran">Veteran · +20% Dew</span>' : '<span class="tier">Rookie</span>';
  const ghosts = '<div class="mini mystery"><span class="q">?</span></div>'.repeat(3);
  return `<button class="team-pick${selected ? ' on' : ''}" data-tier="${tier}" aria-pressed="${selected}">
    <span class="pick-head"><strong>Random ${esc(info.name)} team</strong>${tag}</span>
    <div class="minis">${ghosts}</div><small class="pick-note">${esc(info.blurb)}</small></button>`;
}

function renderSetup() {
  const p = getProfile();
  if (teamReady(p)) {
    $('myTeam').innerHTML = `<div class="team-pick on static"><div class="minis">${teamRosterOf(p).map(({ cosmi, row }) =>
      `<div class="mini">${cosmiSvg(cosmi)}<span>${esc(cosmi.name)}</span><small>${row}</small></div>`).join('')}</div>
      <button class="link-btn" data-go="team">Change team</button></div>`;
  } else {
    const need = TEAM_SIZE - p.team.length;
    $('myTeam').innerHTML = `<div class="need-team"><p>You need ${need} more Cosmi in your team before you can battle.</p>
      <button class="primary" data-go="${p.collection.length >= TEAM_SIZE ? 'team' : 'shop'}">${p.collection.length >= TEAM_SIZE ? 'Pick your team' : 'Buy star-seeds'}</button></div>`;
  }
  $('startBattle').disabled = !teamReady(p);
  $('pickB').innerHTML = Object.keys(FOE_TIERS).map(tierCard).join('');
  const level = p.aiLevel || 'normal';
  $('levels').innerHTML = AI_LEVELS.map((l) => `<button class="level${l === level ? ' on' : ''}" data-level="${l}" aria-pressed="${l === level}">
    <b>${DIFFICULTIES[l].name}</b><small>${esc(DIFFICULTIES[l].blurb)}</small></button>`).join('');
  const tier = game.pick.B;
  $('rewardHint').textContent = `Win for ${rewardFor('win', level, tier)} Dew, draw for ${rewardFor('draw', level, tier)}, lose for ${rewardFor('loss', level, tier)}.`;
}

$('levels').addEventListener('click', (e) => {
  const btn = e.target.closest('.level');
  if (btn) update((p) => setAiLevel(p, btn.dataset.level));
});

$('myTeam').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-go]');
  if (btn) showTab(btn.dataset.go);
});
onChange(() => { if (!game.state) renderSetup(); });

$('pickB').addEventListener('click', (e) => {
  const btn = e.target.closest('.team-pick');
  if (!btn) return;
  game.pick.B = btn.dataset.tier;
  renderSetup();
});

// ---------- Landscape on phones ----------
// On a touch phone, a battle asks for full screen and locks the screen sideways where the browser allows it
// (Android Chrome and the desktop app). Where it can't (iPhone Safari, some embedded views), a
// "turn your phone" card shows while the phone is upright, and the battle layout fits a sideways screen.
const isPhone = () => matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600;

async function goLandscape() {
  document.body.classList.add('in-battle');
  if (!isPhone()) return;
  try {
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
      await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
      game.ownFullscreen = true;
    }
    if (screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape');
  } catch { /* Not allowed here; the rotate card covers it. */ }
}

function leaveLandscape() {
  document.body.classList.remove('in-battle', 'upright-ok');
  try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch { /* ignore */ }
  // Only leave full screen if the battle turned it on, not if the player chose it.
  if (game.ownFullscreen && document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
  game.ownFullscreen = false;
}

$('stayUpright').addEventListener('click', () => document.body.classList.add('upright-ok'));

// A new random opponent is rolled for each battle; Rematch keeps the same one.
// A story stage brings its own fixed team and AI level.
function startBattle({ rematch = false } = {}) {
  const p = getProfile();
  if (!teamReady(p)) return;
  const seed = (Date.now() % 2147483646) + 1;
  if (!rematch || !game.foe) { game.stage = null; game.foe = randomTeam(game.pick.B, createRng(seed * 17 + 3)); }
  const b = game.foe;
  game.state = createBattle({ teamA: teamRosterOf(p), teamB: b.roster, seed, names: { A: 'Your team', B: b.name } });
  game.rewarded = false;
  game.level = game.stage ? game.stage.level : p.aiLevel || 'normal';
  game.tier = b.tier;
  game.brain = createRng(seed * 31 + 7);
  game.draft = emptyPlan(game.state, 'A');
  game.busy = false;
  game.fast = false;
  game.actor = null;
  game.seen = new Set();
  $('scene').innerHTML = sceneSvg(SCENE_FOR_CLASS[b.roster[0].cosmi.body]);
  $('setup').hidden = true;
  $('arena').hidden = false;
  goLandscape();
  $('over').hidden = true;
  buildField();
  renderAll();
  roundSplash(1);
}

$('startBattle').addEventListener('click', () => startBattle());

export function startStoryBattle(id) {
  const stage = getStage(id);
  if (!stage || !teamReady(getProfile())) return;
  game.stage = stage;
  game.foe = stageTeam(stage);
  showTab('play');
  startBattle({ rematch: true });
}

// ---------- Field ----------

// Where each Cosmi stands, as % of the field: x, and y = where its feet touch the ground.
// The front Cosmi stands closest to the enemy, the middle one behind it, the back one furthest out.
const SPOTS = { front: [{ x: 35, y: 80 }], middle: [{ x: 22, y: 58 }], back: [{ x: 10, y: 98 }] };

// Last Breath: a ring of flames behind the Cosmi and embers rising in front, shown while it makes its last stand.
const FLAME = '<svg viewBox="0 0 40 80" preserveAspectRatio="none"><path d="M20 2C23 18 38 30 37 52 36 68 29 78 20 78S4 68 3 52C2 38 12 30 14 18c2 8 5 11 8 12-1-10-4-20-2-28Z"/><path class="core" d="M20 34c2 9 10 14 10 26 0 9-4 16-10 16S10 69 10 60c0-8 5-11 6-17 1 4 3 6 5 6-1-5-2-10-1-15Z"/></svg>';
const LAST_STAND = `<div class="laststand" aria-hidden="true">${Array.from({ length: 7 }, (_, k) => `<span class="flame f${k}">${FLAME}</span>`).join('')}</div>`;
const EMBERS = `<div class="embers" aria-hidden="true">${Array.from({ length: 8 }, (_, k) => `<i class="e${k}"></i>`).join('')}</div>`;

function unitShell(u, spot, i) {
  const cls = CLASSES[u.body];
  const x = u.side === 'A' ? spot.x : 100 - spot.x;
  const depth = (0.82 + (spot.y / 100) * 0.22).toFixed(2);
  return `<div class="unit" data-uid="${u.uid}" data-side="${u.side}" style="--cls:${cls.color}; left:${x}%; top:${spot.y}%; --depth:${depth}; z-index:${Math.round(spot.y)}">
    <div class="plate">
      <div class="plate-name"><span class="uname">${esc(u.name)}</span><span class="uclass">${esc(cls.name)}</span></div>
      <div class="hp-row">
        <span class="shield-badge" aria-hidden="true"><svg viewBox="0 0 20 22"><path d="M10 1 2 4v6c0 5 3.4 9.3 8 11 4.6-1.7 8-6 8-11V4z"/></svg><b></b></span>
        <div class="hp"><span class="hp-lag"></span><span class="hp-fill"></span><span class="hp-shield"></span><span class="hp-text"></span></div>
      </div>
      <div class="statuses"></div>
    </div>
    <div class="sprite">
      <div class="ring"></div>
      ${LAST_STAND}
      <div class="body" style="animation-delay:-${(i * 0.7).toFixed(1)}s">${cosmiSvg(u.cosmi, { flip: u.side === 'B' })}</div>
      ${EMBERS}
      <div class="bubble"></div>
      <div class="fx"></div>
      <div class="floats"></div>
    </div>
    ${u.side === 'A' ? '<div class="queue"></div>' : ''}
  </div>`;
}

function buildField() {
  const s = game.state;
  for (const key of ['A', 'B']) {
    const units = s.sides[key].units;
    const used = { front: 0, middle: 0, back: 0 };
    $(`side${key}`).innerHTML = units.map((u, i) => {
      const list = SPOTS[u.row] || SPOTS.back;
      const spot = list[Math.min(used[u.row]++, list.length - 1)];
      return unitShell(u, spot, i + (key === 'B' ? 3 : 0));
    }).join('');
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
    const pct = Math.max(0, (v.hp / u.maxHp) * 100);
    const bar = el.querySelector('.hp');
    const fill = el.querySelector('.hp-fill');
    const before = Number(fill.dataset.pct ?? pct);
    fill.style.width = `${pct}%`;
    fill.dataset.pct = pct;
    // The pale "lag" bar trails behind on damage, so each hit shows how much it took.
    el.querySelector('.hp-lag').style.width = `${pct}%`;
    bar.dataset.level = v.fainted ? 'out' : pct <= 25 ? 'low' : pct <= 50 ? 'mid' : 'high';
    if (pct > before + 0.5) { bar.classList.remove('healed'); void bar.offsetWidth; bar.classList.add('healed'); }
    el.querySelector('.hp-shield').style.width = `${Math.min(100, (v.shield / u.maxHp) * 100)}%`;
    el.querySelector('.hp-text').innerHTML = v.fainted ? 'Fainted' : v.lastBreath ? `Last Breath · ${v.lastBreath}` : `<b>${v.hp}</b><small>/${u.maxHp}</small>`;
    const badge = el.querySelector('.shield-badge');
    badge.classList.toggle('on', v.shield > 0 && !v.fainted);
    badge.querySelector('b').textContent = v.shield || '';
    el.querySelector('.hp').title = v.shield ? `${v.shield} shield, lasts ${v.shieldTicks > 1 ? 'through next round' : 'until the end of this round'}` : '';
    el.classList.toggle('fainted', v.fainted);
    el.classList.toggle('breath', !!v.lastBreath && !v.fainted);
    el.classList.toggle('shielded', v.shield > 0 && !v.fainted);
    const chip = document.querySelector(`.tchip[data-uid="${uid}"]`);
    if (chip) chip.classList.toggle('down', v.fainted);
    el.querySelector('.statuses').innerHTML = Object.keys(v.statuses).map((s) => {
      const n = (v.stacks && v.stacks[s]) || 1;
      return `<span class="status s-${s}" title="${esc(STATUS_INFO[s].name)}${n > 1 ? ` x${n}` : ''}: ${esc(STATUS_INFO[s].text)}">${esc(STATUS_INFO[s].short)}${n > 1 ? `<b class="stack">${n}</b>` : ''}</span>`;
    }).join('');
  }
  $('enemyEnergy').textContent = snap.energy.B;
}

function paintEnergy() {
  const s = game.state;
  const left = game.busy ? s.sides.A.energy : energyLeft(s, 'A', game.draft);
  const orbs = Array.from({ length: RULES.maxEnergy }, (_, i) => `<span class="orb${i < left ? ' full' : i < s.sides.A.energy ? ' spent' : ''}"></span>`).join('');
  $('energy').innerHTML = `<span class="energy-num">${left}</span><span class="orbs">${orbs}</span>`;
  $('round').textContent = `${game.stage ? `${game.stage.name} · ` : ''}Round ${s.round}`;
  $('enemyHand').textContent = s.sides.B.hand.length;
  const star = s.round <= 3 ? 'Dawn: Solar cards +10%' : s.round >= 5 ? 'Night: Lunar cards +10%' : 'Dusk';
  $('starlight').textContent = s.round >= RULES.overtimeRound ? `Overtime · ${star}` : star;
}

function cardHtml(inst, { planned = 0, reason = null, mini = false } = {}) {
  const card = cardOf(inst);
  const owner = unitById(game.state, inst.owner);
  if (mini) return `<button class="qcard" data-iid="${inst.iid}" style="--cls:${CLASSES[card.class].color}" title="Take back ${esc(card.name)}">${esc(card.name)} <b>${card.cost}</b></button>`;
  return cardFace(card, owner, {
    tag: 'button',
    cls: `${planned ? 'planned' : ''}${reason ? ' blocked' : ''}`.trim(),
    attrs: `data-iid="${inst.iid}" draggable="${!reason || planned ? 'true' : 'false'}" title="${esc(reason || '')}"`,
    badges: planned ? `<span class="order">${planned}</span>` : '',
  });
}

function paintHand() {
  const s = game.state;
  const hand = s.sides.A.hand;
  const order = new Map();
  for (const iids of Object.values(game.draft)) iids.forEach((iid, i) => order.set(iid, i + 1));
  // Group cards by owner so each Cosmi's cards sit together.
  const owners = s.sides.A.units.map((u) => u.uid);
  const sorted = hand.slice().sort((x, y) => owners.indexOf(x.owner) - owners.indexOf(y.owner) || cardOf(x).cost - cardOf(y).cost);
  let dealt = 0;
  $('hand').innerHTML = sorted.map((inst) => {
    const html = cardHtml(inst, {
      planned: order.get(inst.iid) || 0,
      reason: game.busy ? 'Wait for the round to finish.' : order.has(inst.iid) ? null : blockReason(s, 'A', game.draft, inst),
    });
    if (game.seen.has(inst.iid)) return html;
    game.seen.add(inst.iid);
    return html.replace('class="card', 'class="drawn card').replace('style="--cls:', `style="--deal:${dealt++}; --cls:`);
  }).join('') || '<p class="empty">No cards in hand.</p>';
  $('deckCount').textContent = s.sides.A.deck.length;
  if (dealt) {
    const deck = $('deck');
    deck.classList.remove('dealing');
    void deck.offsetWidth;
    deck.classList.add('dealing');
  }
  for (const u of s.sides.A.units) {
    const q = unitEl(u.uid).querySelector('.queue');
    q.innerHTML = (game.draft[u.uid] || []).map((iid) => cardHtml(hand.find((c) => c.iid === iid), { mini: true })).join('');
  }
  const planned = toEnginePlan(game.draft).length;
  $('endTurn').disabled = game.busy || s.over;
  $('endTurn').textContent = planned ? 'End turn' : 'Pass turn';
  $('clearPlan').disabled = game.busy || !planned;
}

// Turn order strip: every Cosmi still standing, fastest first. During planning your Cosmi
// with no cards are dimmed; during the replay the one acting is lit up.
function paintOrder() {
  const s = game.state;
  const list = game.busy && game.order ? game.order : turnOrder(s);
  $('order').innerHTML = list.map((u, i) => {
    const idle = !game.busy && u.side === 'A' && !(game.draft[u.uid] || []).length;
    const slow = u.statuses.soaked ? ` (Soaked x${u.stacks.soaked || 1})` : '';
    return `<li class="tchip side-${u.side}${idle ? ' idle' : ''}" data-uid="${u.uid}" style="--cls:${CLASSES[u.body].color}"
        title="${esc(u.name)}: Swiftness ${Math.round(swiftOf(u))}${slow}${idle ? ', no cards planned' : ''}">
      <span class="tnum">${i + 1}</span><span class="thead">${cosmiSvg(u.cosmi, { flip: u.side === 'B' })}</span><span class="tname">${esc(u.name)}</span>
    </li>`;
  }).join('');
}

function renderAll() {
  paintOrder();
  paintUnits(snapshot(game.state));
  paintEnergy();
  paintHand();
  paintLog();
  if (game.state.over) phase('fight', 'Battle over');
  else if (!game.busy) phase('you', 'Your turn: pick cards');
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
  paintOrder();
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
  paintOrder();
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

// One-shot animation: restart a CSS class on an element.
function replay(el, cls) {
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
}

// A short-lived effect inside a Cosmi's sprite: impact bursts, heal sparkles, status rings.
function effect(uid, kind, color, count = 1) {
  const layer = unitEl(uid).querySelector('.fx');
  for (let i = 0; i < count; i++) {
    const el = document.createElement('span');
    el.className = `fx-${kind}`;
    el.style.setProperty('--c', color);
    el.style.setProperty('--i', i);
    el.style.left = `${count > 1 ? 25 + Math.random() * 50 : 50}%`;
    layer.appendChild(el);
    setTimeout(() => el.remove(), game.fast ? 50 : 1000);
  }
}

// The pill next to the round number says whose move it is.
function phase(who, text) {
  const el = $('phase');
  el.dataset.who = who;
  el.textContent = text;
}

// A big "Round 3 · Your turn" splash at the start of each round.
function roundSplash(round, extra = '') {
  const el = $('roundSplash');
  el.querySelector('b').textContent = `Round ${round}`;
  el.querySelector('span').textContent = extra ? `Your turn · ${extra}` : 'Your turn';
  el.classList.remove('show');
  void el.offsetWidth;
  el.classList.add('show');
  sfx('turn');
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

// A heal or shield cast on another ally floats over from the caster.
async function ally(uid, color) {
  if (game.fast || !game.actor || game.actor === uid || game.actor[0] !== uid[0]) return;
  await support($('fxLayer'), unitEl(game.actor), unitEl(uid), color);
}

// Sounds for each event, skipped while a replay is fast-forwarded.
const EVENT_SOUND = { play: 'card', shield: 'shield', status: 'status', miss: 'miss', fizzle: 'miss', lastBreath: 'laststand', faint: 'faint', drain: 'status', overtime: 'crit' };

async function playEvent(ev) {
  const name = (uid) => unitById(game.state, uid).name;
  if (!game.fast) {
    if (EVENT_SOUND[ev.type]) sfx(EVENT_SOUND[ev.type]);
    if (ev.type === 'heal' && ev.amount > 0) sfx('heal');
    if (ev.type === 'energy' && ev.amount > 0) sfx('energy');
  }
  switch (ev.type) {
    case 'play': {
      document.querySelectorAll('.unit.acting').forEach((el) => el.classList.remove('acting'));
      const el = unitEl(ev.uid);
      el.classList.add('acting');
      document.querySelectorAll('.tchip').forEach((c) => c.classList.toggle('now', c.dataset.uid === ev.uid));
      replay(el.querySelector('.body'), 'charge');
      game.actor = ev.uid;
      game.lastTarget = null;
      const card = cardOf({ cardId: ev.card });
      game.card = { cls: card.class, slot: getPart(ev.card).slot };
      game.cardColor = CLASSES[card.class].color;
      banner(`${name(ev.uid)} · ${card.name}`, game.cardColor);
      phase(ev.uid[0] === 'A' ? 'you' : 'foe', ev.uid[0] === 'A' ? `Your move: ${name(ev.uid)}` : `Enemy move: ${name(ev.uid)}`);
      paintUnits(ev.after);
      return pause(520);
    }
    case 'damage': {
      const target = unitEl(ev.uid);
      const actor = game.actor && unitEl(game.actor);
      const foe = actor && game.actor[0] !== ev.uid[0];
      if (foe && !game.fast) {
        const layer = $('fxLayer');
        if (ev.splash && game.lastTarget && game.lastTarget !== ev.uid) {
          await splash(layer, unitEl(game.lastTarget), target, game.card.cls);
        } else {
          // The card's own move: a bite, whip or gore up close, or a class projectile from range.
          await attack(layer, {
            actorEl: actor, targetEl: target, cls: game.card.cls, slot: game.card.slot,
            lunge: (dx, dy) => {
              actor.style.setProperty('--dx', `${dx}px`);
              actor.style.setProperty('--dy', `${dy}px`);
              replay(actor, 'lunge');
            },
          });
        }
        impact(layer, target, game.card.cls, { big: ev.crit });
      }
      if (!game.fast) sfx(ev.amount - ev.blocked <= 0 && ev.blocked ? 'block' : ev.crit ? 'crit' : 'hit');
      if (!ev.splash) game.lastTarget = ev.uid;
      paintUnits(ev.after);
      replay(target, 'hit');
      effect(ev.uid, 'burst', game.cardColor || '#fff');
      if (ev.crit) { effect(ev.uid, 'star', '#ffcf5a', 5); replay($('field'), 'quake'); }
      const taken = ev.amount - ev.blocked;
      if (ev.blocked) { float(ev.uid, `${ev.blocked} blocked`, 'block'); replay(target, 'block-flash'); }
      if (taken > 0 || !ev.blocked) float(ev.uid, ev.crit ? `-${taken}!` : `-${taken}`, ev.crit ? 'crit' : 'dmg');
      return pause(ev.splash ? 380 : 560);
    }
    case 'shield': await ally(ev.uid, '#6fb8ff'); paintUnits(ev.after); effect(ev.uid, 'ring', '#6fb8ff'); float(ev.uid, `+${ev.amount} shield`, 'block'); return pause(340);
    case 'heal':
      if (ev.amount > 0) await ally(ev.uid, '#7bd36a');
      paintUnits(ev.after);
      if (ev.amount > 0) { effect(ev.uid, 'spark', '#7bd36a', 6); float(ev.uid, `+${ev.amount}`, 'heal'); }
      return pause(380);
    case 'status': {
      paintUnits(ev.after);
      const color = getComputedStyle(document.documentElement).getPropertyValue('--st-' + ev.status) || '#fff';
      effect(ev.uid, 'ring', color.trim() || '#fff');
      float(ev.uid, `${STATUS_INFO[ev.status].name}${ev.stacks > 1 ? ` x${ev.stacks}` : ''}`, `st s-${ev.status}`);
      return pause(400);
    }
    case 'miss': paintUnits(ev.after); float(ev.uid, 'Miss', 'miss'); replay(unitEl(ev.uid).querySelector('.body'), 'wobble'); return pause(440);
    case 'fizzle': paintUnits(ev.after); float(ev.uid, ev.reason === 'spooked' ? 'Too spooked' : 'Rooted', 'miss'); replay(unitEl(ev.uid).querySelector('.body'), 'wobble'); return pause(440);
    case 'lastBreath': paintUnits(ev.after); replay(unitEl(ev.uid), 'ignite'); float(ev.uid, 'Last Stand!', 'crit'); effect(ev.uid, 'ring', '#ff7a2b'); return pause(800);
    case 'faint': paintUnits(ev.after); return pause(750);
    case 'drain': paintUnits(ev.after); banner(`${game.state.names[ev.side]} loses ${ev.amount} energy`); return pause(450);
    case 'energy':
      paintUnits(ev.after);
      if (ev.amount > 0) { effect(ev.uid, 'spark', '#ffcf5a', 5); float(ev.uid, `+${ev.amount} energy`, 'energy'); }
      return pause(420);
    case 'draw': return pause(150);
    case 'shieldFade': paintUnits(ev.after); float(ev.uid, 'Shield fades', 'miss'); return pause(260);
    case 'overtime': banner(`Overtime: everyone loses ${Math.round(ev.pct * 100)}% health`, 'var(--bad)'); replay($('field'), 'quake'); paintUnits(ev.after); return pause(750);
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
  const acting = new Set([...toEnginePlan(game.draft)].map((p) => p.uid));
  game.order = turnOrder(s);
  const start = s.events.length;
  const enemyPlan = aiPlan(s, 'B', game.brain, game.level);
  for (const p of enemyPlan) if (p.cards.length) acting.add(p.uid);
  resolveRound(s, toEnginePlan(game.draft), enemyPlan);
  game.draft = emptyPlan(s, 'A');
  paintHand();
  paintOrder();
  for (const el of document.querySelectorAll('.tchip')) el.classList.toggle('idle', !acting.has(el.dataset.uid));
  $('hand').classList.add('dim');
  phase('fight', 'Cards in play');
  paintUnits(before);
  for (const ev of s.events.slice(start)) await playEvent(ev);
  document.querySelectorAll('.unit.acting').forEach((el) => el.classList.remove('acting'));
  $('hand').classList.remove('dim');
  $('skip').hidden = true;
  game.busy = false;
  renderAll();
  if (s.over) showOver();
  else {
    roundSplash(s.round, `+${RULES.energyPerRound} energy, ${RULES.drawPerRound} new cards`);
  }
}

$('endTurn').addEventListener('click', endTurn);
$('skip').addEventListener('click', () => { game.fast = true; });

function showOver() {
  const s = game.state;
  const won = s.winner === 'A';
  $('overTitle').textContent = s.winner === 'draw' ? 'Draw' : won ? 'Victory!' : 'Defeat';
  $('overText').textContent = s.winner === 'draw' ? `Both teams fell after ${s.round} rounds.`
    : won ? `${s.names.A} beat ${s.names.B} in ${s.round} rounds.` : `${s.names.B} won in ${s.round} rounds. Try a different plan or team.`;
  const result = s.winner === 'draw' ? 'draw' : won ? 'win' : 'loss';
  $('over').dataset.result = result;
  if (!game.rewarded) sfx(won ? 'win' : 'lose');
  const stage = game.stage;
  if (!game.rewarded) {
    game.rewarded = true;
    if (stage) {
      const before = getProfile();
      game.storyResult = finishStage(before, stage.id, result);
      update(() => game.storyResult.profile);
    } else {
      update((p) => rewardBattle(p, result, game.level, game.tier));
    }
  }
  const gained = stage ? game.storyResult.dew : rewardFor(result, game.level, game.tier);
  const firstClear = stage && game.storyResult.firstClear;
  const next = stage && won ? STAGES.find((s) => s.id === stage.id + 1) : null;
  $('overReward').textContent = `${firstClear ? `${stage.name} cleared! ` : ''}+${gained} Dew (you have ${getProfile().dew})`;
  if (firstClear && stage.id === STAGES[STAGES.length - 1].id) $('overText').textContent = 'The oldest Cosmi bow to your team. The first chapter of the story is complete.';
  $('rematch').textContent = stage ? (won ? 'Play again' : 'Try again') : 'Rematch';
  $('newTeams').textContent = stage ? 'Back to map' : 'Change teams';
  $('nextStage').hidden = !next;
  if (next) $('nextStage').textContent = `Next: ${next.name}`;
  $('rematch').classList.toggle('primary', !next);
  $('over').hidden = false;
}

$('rematch').addEventListener('click', () => startBattle({ rematch: true }));
function backToSetup() {
  leaveLandscape();
  $('arena').hidden = true;
  $('setup').hidden = false;
  game.state = null;
  renderSetup();
}
$('newTeams').addEventListener('click', () => {
  const story = !!game.stage;
  backToSetup();
  if (story) showTab('story');
});
$('nextStage').addEventListener('click', () => startStoryBattle(game.stage.id + 1));
$('forfeit').addEventListener('click', () => {
  if (game.busy) return;
  const story = !!game.stage;
  backToSetup();
  if (story) showTab('story');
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
