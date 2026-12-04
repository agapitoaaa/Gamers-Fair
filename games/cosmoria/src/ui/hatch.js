// The hatching moment, shared by the shop (star-seeds) and the nest (Seedpods):
// the seed wobbles, cracks, and a new Cosmi pops out with its cards and a name field.

import { CLASSES } from '../data/classes.js';
import { CARD_SLOTS, getPart } from '../data/parts.js';
import { renameCosmi } from '../engine/profile.js';
import { cosmiSvg } from './cosmi-art.js';
import { seedSvg } from './seed-art.js';
import { esc, cardText } from './cards.js';
import { update } from './store.js';
import { statBlock, showCosmiView } from './cosmi-info.js';
import { play as sfx } from './sound.js';

const $ = (id) => document.getElementById(id);
let current = null; // { cosmi, actions }
const timers = [];

// actions: () => [{ id, label, primary }]; onAction(id) runs after the box closes and the name is saved.
export function showHatch(cosmi, { headline, actions, onAction }) {
  timers.splice(0).forEach(clearTimeout);
  current = { cosmi, actions, onAction, headline };
  const box = $('hatch');
  box.hidden = false;
  box.dataset.stage = 'seed';
  $('hatchSeed').innerHTML = seedSvg(cosmi.body);
  $('hatchReveal').innerHTML = '';
  timers.push(setTimeout(() => { $('hatchSeed').innerHTML = seedSvg(cosmi.body, { cracked: true }); box.dataset.stage = 'crack'; sfx('crack'); }, 1100));
  timers.push(setTimeout(reveal, 1800));
}

function reveal() {
  const { cosmi, actions, headline } = current;
  $('hatch').dataset.stage = 'reveal';
  sfx('hatch');
  const cls = CLASSES[cosmi.body];
  const cards = CARD_SLOTS.map((slot) => {
    const part = getPart(cosmi.genes[slot].d);
    const card = part.card;
    const bits = [card.damage ? `${card.damage} dmg` : '', card.shield ? `${card.shield} shield` : ''].filter(Boolean).join(', ');
    return `<li style="--cls:${CLASSES[part.class].color}"><b>${esc(card.name)}</b> <span class="cost">${card.cost}</span>
      <small>${esc(part.name)} (${esc(CLASSES[part.class].name)})${bits ? ` · ${esc(bits)}` : ''}${cardText(card) ? ` · ${esc(cardText(card))}` : ''}</small></li>`;
  }).join('');
  const buttons = [...actions(), { id: 'cards', label: 'View cards' }, { id: 'close', label: 'Close' }]
    .map((a) => `<button data-act="${esc(a.id)}"${a.primary ? ' class="primary"' : ''}>${esc(a.label)}</button>`).join('');
  $('hatchReveal').innerHTML = `
    <div class="hatch-art" style="--cls:${cls.color}">${cosmiSvg(cosmi)}</div>
    <p class="hatch-class">${headline ? esc(headline) : `A new <b style="color:${cls.color}">${esc(cls.name)}</b> Cosmi hatched!`}</p>
    <label class="rename">Name <input id="hatchName" maxlength="16" value="${esc(cosmi.name)}"></label>
    ${statBlock(cosmi, { compact: true })}
    <ul class="hatch-cards">${cards}</ul>
    <div class="hatch-actions">${buttons}</div>`;
}

function close(act) {
  const input = $('hatchName');
  const done = current;
  current = null;
  timers.splice(0).forEach(clearTimeout);
  $('hatch').hidden = true;
  if (!done) return;
  if (input) update((p) => renameCosmi(p, done.cosmi.id, input.value));
  if (act && act !== 'close' && done.onAction) done.onAction(act);
}

$('hatch').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-act]');
  if (btn && btn.dataset.act === 'cards' && current) { showCosmiView({ ...current.cosmi, name: $('hatchName').value || current.cosmi.name }); return; }
  if (btn) close(btn.dataset.act);
});
$('hatch').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.id === 'hatchName') close('close');
  if (e.key === 'Escape' && $('hatch').dataset.stage === 'reveal') close('close');
});
