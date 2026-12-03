// Stargazer's Stall: buy a star-seed of any class and watch it hatch into a Cosmi with random parts.

import { CLASSES, FAMILIES } from '../data/classes.js';
import { CARD_SLOTS, getPart } from '../data/parts.js';
import { SEED_PRICE } from '../engine/seeds.js';
import { buySeed, renameCosmi, teamReady, TEAM_SIZE } from '../engine/profile.js';
import { cosmiStats, resonance } from '../engine/cosmi.js';
import { createRng } from '../engine/rng.js';
import { cosmiSvg } from './cosmi-art.js';
import { seedSvg } from './seed-art.js';
import { esc, cardText } from './cards.js';
import { getProfile, update, onChange, showTab } from './store.js';

const $ = (id) => document.getElementById(id);
const rng = createRng((Date.now() % 2147483646) + 1);

export const CLASS_BLURB = {
  root: 'Heals and shields. Outlasts the enemy.',
  stone: 'Tough tank that guards its team.',
  tide: 'Control: Soaks, drains enemy energy.',
  gale: 'Fast strikes on the back row.',
  ember: 'Big burst damage and burns.',
  spark: 'Combos, card draw and chain hits.',
  solar: 'Strong early. Heals and Rallies allies.',
  lunar: 'Strong late. Hides and Spooks.',
};

function renderShop() {
  const p = getProfile();
  $('dewShop').textContent = p.dew;
  const owned = p.collection.length;
  $('shopIntro').innerHTML = owned < TEAM_SIZE
    ? `Welcome, Warden! Pick <b>${TEAM_SIZE - owned} more</b> star-seed${TEAM_SIZE - owned > 1 ? 's' : ''} to build your first team. Each seed hatches a Cosmi of that class with random parts.`
    : 'Each seed hatches a Cosmi of that class. Most parts match the class, and some come from other classes, so every hatch is different.';
  $('seeds').innerHTML = Object.entries(CLASSES).map(([cls, c]) => `
    <article class="seed-card" style="--cls:${c.color}">
      <div class="seed-pic">${seedSvg(cls)}</div>
      <h3>${esc(c.name)} seed</h3>
      <p class="seed-fam">${esc(FAMILIES[c.family].name)} family</p>
      <p class="seed-blurb">${esc(CLASS_BLURB[cls])}</p>
      <button class="primary buy" data-cls="${cls}" ${p.dew < SEED_PRICE ? 'disabled' : ''}>Buy · ${SEED_PRICE} Dew</button>
    </article>`).join('');
}

$('seeds').addEventListener('click', (e) => {
  const btn = e.target.closest('.buy');
  if (!btn || btn.disabled) return;
  const result = buySeed(getProfile(), btn.dataset.cls, rng);
  if (result.error) return;
  update(() => result.profile);
  hatch(result.cosmi);
});

// ---------- Hatching ----------

let hatching = null;

function hatch(cosmi) {
  hatching = cosmi;
  const box = $('hatch');
  box.hidden = false;
  box.dataset.stage = 'seed';
  $('hatchSeed').innerHTML = seedSvg(cosmi.body);
  $('hatchReveal').innerHTML = '';
  setTimeout(() => { $('hatchSeed').innerHTML = seedSvg(cosmi.body, { cracked: true }); box.dataset.stage = 'crack'; }, 1100);
  setTimeout(() => reveal(cosmi), 1800);
}

function reveal(cosmi) {
  const box = $('hatch');
  box.dataset.stage = 'reveal';
  const s = cosmiStats(cosmi);
  const cls = CLASSES[cosmi.body];
  const cards = CARD_SLOTS.map((slot) => {
    const part = getPart(cosmi.genes[slot].d);
    const card = part.card;
    const bits = [card.damage ? `${card.damage} dmg` : '', card.shield ? `${card.shield} shield` : ''].filter(Boolean).join(', ');
    return `<li style="--cls:${CLASSES[part.class].color}"><b>${esc(card.name)}</b> <span class="cost">${card.cost}</span>
      <small>${esc(part.name)} (${esc(CLASSES[part.class].name)})${bits ? ` · ${esc(bits)}` : ''}${cardText(card) ? ` · ${esc(cardText(card))}` : ''}</small></li>`;
  }).join('');
  const p = getProfile();
  $('hatchReveal').innerHTML = `
    <div class="hatch-art" style="--cls:${cls.color}">${cosmiSvg(cosmi)}</div>
    <p class="hatch-class">A new <b style="color:${cls.color}">${esc(cls.name)}</b> Cosmi hatched!</p>
    <label class="rename">Name <input id="hatchName" maxlength="16" value="${esc(cosmi.name)}"></label>
    <p class="hatch-stats">Resonance ${resonance(cosmi)} · Vigor ${s.vigor} · Swift ${s.swift} · Knack ${s.knack} · Nerve ${s.nerve}</p>
    <ul class="hatch-cards">${cards}</ul>
    <div class="hatch-actions">
      ${p.dew >= 100 && !teamReady(p) ? '<button id="hatchMore" class="primary">Buy the next seed</button>' : ''}
      ${teamReady(p) ? '<button id="hatchBattle" class="primary">To battle!</button>' : ''}
      <button id="hatchTeam">See my Cosmi</button>
      <button id="hatchClose">Close</button>
    </div>`;
}

function closeHatch() {
  const input = $('hatchName');
  if (input && hatching) update((p) => renameCosmi(p, hatching.id, input.value));
  hatching = null;
  $('hatch').hidden = true;
}

$('hatch').addEventListener('click', (e) => {
  const id = e.target.id;
  if (id === 'hatchClose' || id === 'hatchMore') closeHatch();
  if (id === 'hatchTeam') { closeHatch(); showTab('team'); }
  if (id === 'hatchBattle') { closeHatch(); showTab('play'); }
});
$('hatch').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.id === 'hatchName') closeHatch();
});

onChange(renderShop);
renderShop();
