// Stargazer's Stall: buy a star-seed of any class and watch it hatch into a Cosmi with random parts.

import { CLASSES, FAMILIES } from '../data/classes.js';
import { SEED_PRICE } from '../engine/seeds.js';
import { buySeed, buyGeneLens, teamReady, TEAM_SIZE, GENE_LENS_PRICE } from '../engine/profile.js';
import { createRng } from '../engine/rng.js';
import { showHatch } from './hatch.js';
import { play as sfx } from './sound.js';
import { seedSvg } from './seed-art.js';
import { esc } from './cards.js';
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

export const LENS_SVG = `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="42" cy="42" r="28" fill="#2b2f6e" stroke="#ffcf5a" stroke-width="8"/>
  <circle cx="42" cy="42" r="20" fill="#8fe3ff" opacity=".35"/><path d="M30 34 A14 14 0 0 1 44 24" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>
  <path d="M63 63 L86 86" stroke="#ffcf5a" stroke-width="12" stroke-linecap="round"/><circle cx="42" cy="46" r="5" fill="#ffcf5a"/></svg>`;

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
  $('items').innerHTML = `<article class="item-card">
      <div class="item-pic">${LENS_SVG}</div>
      <div><h3>Gene Lens</h3><p class="seed-blurb">Reveals one Cosmi's hidden genes for good, so you can plan nests. You have <b>${p.inventory.geneLens || 0}</b>.</p></div>
      <button class="primary buy-lens" ${p.dew < GENE_LENS_PRICE ? 'disabled' : ''}>Buy · ${GENE_LENS_PRICE} Dew</button>
    </article>`;
}

$('seeds').addEventListener('click', (e) => {
  const btn = e.target.closest('.buy');
  if (!btn || btn.disabled) return;
  const result = buySeed(getProfile(), btn.dataset.cls, rng);
  if (result.error) return;
  sfx('coin');
  update(() => result.profile);
  hatch(result.cosmi);
});

function hatch(cosmi) {
  showHatch(cosmi, {
    actions: () => {
      const p = getProfile();
      return [
        ...(p.dew >= SEED_PRICE && !teamReady(p) ? [{ id: 'more', label: 'Buy the next seed', primary: true }] : []),
        ...(teamReady(p) ? [{ id: 'battle', label: 'To battle!', primary: true }] : []),
        { id: 'team', label: 'See my Cosmi' },
      ];
    },
    onAction: (act) => {
      if (act === 'team') showTab('team');
      if (act === 'battle') showTab('play');
    },
  });
}

$('items').addEventListener('click', (e) => {
  if (e.target.closest('.buy-lens')) { sfx('coin'); update(buyGeneLens); }
});

onChange(renderShop);
renderShop();
