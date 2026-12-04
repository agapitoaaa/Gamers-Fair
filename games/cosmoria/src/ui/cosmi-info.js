// Shared Cosmi details: the stat block, full-size card faces, and a "view cards" window
// that works outside battle (My Cosmi, battle team, hatching).

import { CLASSES } from '../data/classes.js';
import { CARD_SLOTS, getPart } from '../data/parts.js';
import { cosmiStats, resonance } from '../engine/cosmi.js';
import { maxHpFor, RULES } from '../engine/battle.js';
import { cosmiSvg, partArt } from './cosmi-art.js';
import { esc, cardText } from './cards.js';

const $ = (id) => document.getElementById(id);

// What each stat does, in the player's words. Bars are scaled to a strong Cosmi.
export const STAT_INFO = [
  { key: 'hp', name: 'Max HP', short: 'HP', max: 400, text: 'Health in battle. Comes from Vigor.' },
  { key: 'vigor', name: 'Vigor', short: 'Vigor', max: 80, text: 'Raises max HP (4 HP per point).' },
  { key: 'swift', name: 'Swift', short: 'Swift', max: 70, text: 'Faster Cosmi act earlier in the turn order.' },
  { key: 'knack', name: 'Knack', short: 'Knack', max: 70, text: 'Extra damage when it plays several cards in a round.' },
  { key: 'nerve', name: 'Nerve', short: 'Nerve', max: 70, text: 'Critical hit chance, and how long Last Breath holds.' },
];

export function statBlock(cosmi, { compact = false } = {}) {
  const s = { ...cosmiStats(cosmi) };
  s.hp = maxHpFor(s);
  const res = resonance(cosmi);
  const rows = STAT_INFO.map(({ key, name, short, max, text }) => `
    <div class="stat stat-${key}" title="${esc(text)}">
      <span class="stat-name">${compact ? short : name}</span><b class="stat-val">${s[key]}</b>
      <span class="stat-bar"><i style="width:${Math.min(100, Math.round((s[key] / max) * 100))}%"></i></span>
    </div>`).join('');
  const resTip = `${res} of 6 shown parts match the ${CLASSES[cosmi.body].name} body. Cards of the body's class deal ${Math.round((RULES.sameClassBonus - 1) * 100)}% more.`;
  return `<div class="stats${compact ? ' compact' : ''}">${rows}
    <div class="stat stat-res" title="${esc(resTip)}"><span class="stat-name">${compact ? 'Res.' : 'Resonance'}</span><b class="stat-val">${res}/6</b>
      <span class="res-pips">${'<i class="on"></i>'.repeat(res)}${'<i></i>'.repeat(6 - res)}</span></div>
  </div>`;
}

// A full card face, the same look as in battle. tag/attrs/extra let the battle hand make it a button.
export function cardFace(card, owner, { tag = 'div', cls: extraCls = '', attrs = '', badges = '' } = {}) {
  const cls = CLASSES[card.class];
  const stats = [card.damage ? `<span class="dmg">${card.damage}<small> dmg</small></span>` : '', card.shield ? `<span class="shd">${card.shield}<small> shield</small></span>` : ''].join('');
  return `<${tag} class="card${extraCls ? ` ${extraCls}` : ''}" style="--cls:${cls.color}; --owner:${CLASSES[owner.body].color}" ${attrs}>
    <span class="cost">${card.cost}</span>
    ${badges}
    <span class="owner">${esc(owner.name)}</span>
    <span class="cname">${esc(card.name)}</span>
    <span class="cart">${partArt(card.id, owner.body)}<span class="cslot">${esc(getPart(card.id).name)}</span></span>
    <span class="cstats">${stats}</span>
    <span class="ctext">${esc(cardText(card))}</span>
    <span class="cclass">${esc(cls.name)}</span>
  </${tag}>`;
}

export function cosmiCardFaces(cosmi) {
  return CARD_SLOTS.map((slot) => cardFace(getPart(cosmi.genes[slot].d).card, cosmi)).join('');
}

// The details window: art, stats and all 4 cards.
export function showCosmiView(cosmi) {
  const cls = CLASSES[cosmi.body];
  const box = $('cosmiView');
  box.querySelector('.cv-body').innerHTML = `
    <div class="cv-head" style="--cls:${cls.color}">
      <div class="cv-art">${cosmiSvg(cosmi)}</div>
      <div><h2>${esc(cosmi.name)}</h2><span class="cv-class" style="color:${cls.color}">${esc(cls.name)}</span>${statBlock(cosmi)}</div>
    </div>
    <h3>Cards <small>2 copies of each go into your battle deck</small></h3>
    <div class="cv-cards">${cosmiCardFaces(cosmi)}</div>`;
  box.hidden = false;
  box.querySelector('.cv-close').focus();
}

const close = () => { $('cosmiView').hidden = true; };
$('cosmiView').addEventListener('click', (e) => {
  if (e.target.id === 'cosmiView' || e.target.closest('.cv-close')) close();
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('cosmiView').hidden) close(); });
