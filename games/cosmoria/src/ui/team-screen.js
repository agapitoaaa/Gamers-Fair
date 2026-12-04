// My Cosmi: every Cosmi you own, and the 3 you take into battle (one in front, two in back).

import { CLASSES } from '../data/classes.js';
import { CARD_SLOTS, getPart } from '../data/parts.js';
import { toggleTeam, setFront, renameCosmi, TEAM_SIZE, findCosmi } from '../engine/profile.js';
import { cosmiStats, resonance } from '../engine/cosmi.js';
import { MAX_NESTS } from '../engine/breeding.js';
import { cosmiSvg } from './cosmi-art.js';
import { esc } from './cards.js';
import { getProfile, update, onChange, showTab } from './store.js';

const $ = (id) => document.getElementById(id);

function cosmiTile(c, inTeam) {
  const s = cosmiStats(c);
  const cls = CLASSES[c.body];
  const chips = CARD_SLOTS.map((slot) => {
    const part = getPart(c.genes[slot].d);
    return `<span class="chip"><span class="dot" style="background:${CLASSES[part.class].color}"></span>${esc(part.card.name)} · ${part.card.cost}</span>`;
  }).join('');
  return `<article class="ctile${inTeam ? ' in-team' : ''}" data-id="${esc(c.id)}" style="--cls:${cls.color}">
    <div class="ctile-art">${cosmiSvg(c)}</div>
    <div class="ctile-body">
      <div class="ctile-name"><b>${esc(c.name)}</b><span style="color:${cls.color}">${esc(cls.name)}</span></div>
      <div class="meta">Nests ${c.nestCount}/${MAX_NESTS}${c.parents ? ` · Parents: ${c.parents.map((id) => esc((findCosmi(getProfile(), id) || { name: 'gone' }).name)).join(' + ')}` : ''}</div>
      <div class="meta">Resonance ${resonance(c)} · Vigor ${s.vigor} · Swift ${s.swift} · Knack ${s.knack} · Nerve ${s.nerve}</div>
      <div class="cards">${chips}</div>
      <div class="ctile-actions">
        <button class="${inTeam ? '' : 'primary'} pick" data-id="${esc(c.id)}">${inTeam ? 'Remove from team' : 'Add to team'}</button>
        <button class="rename-btn" data-id="${esc(c.id)}">Rename</button>
        <button class="nest-btn" data-id="${esc(c.id)}">Nest</button>
      </div>
    </div>
  </article>`;
}

function renderTeam() {
  const p = getProfile();
  $('dewTeam').textContent = p.dew;
  const slots = Array.from({ length: TEAM_SIZE }, (_, i) => p.team[i]);
  $('teamSlots').innerHTML = slots.map((m) => {
    if (!m) return '<div class="slot empty"><span>Empty slot</span><small>Add a Cosmi below, or buy a seed</small></div>';
    const c = findCosmi(p, m.id);
    const cls = CLASSES[c.body];
    return `<div class="slot" style="--cls:${cls.color}">
      <span class="row-tag ${m.row}">${m.row === 'front' ? 'Front row' : 'Back row'}</span>
      ${cosmiSvg(c)}
      <b>${esc(c.name)}</b>
      ${m.row === 'front' ? '<small>Takes hits first</small>' : `<button class="front-btn" data-id="${esc(c.id)}">Move to front</button>`}
    </div>`;
  }).join('');
  const inTeam = new Set(p.team.map((m) => m.id));
  $('collection').innerHTML = p.collection.length
    ? p.collection.map((c) => cosmiTile(c, inTeam.has(c.id))).join('')
    : '<p class="hint">You have no Cosmi yet. Buy star-seeds in the Shop to hatch some.</p>';
  $('teamNote').textContent = p.team.length === TEAM_SIZE
    ? 'Your team is ready. The front Cosmi takes hits first; the back row is safer.'
    : `Pick ${TEAM_SIZE - p.team.length} more Cosmi for your team.`;
  $('collectionCount').textContent = p.collection.length;
}

$('teamSlots').addEventListener('click', (e) => {
  const btn = e.target.closest('.front-btn');
  if (btn) update((p) => setFront(p, btn.dataset.id));
});
$('collection').addEventListener('click', (e) => {
  const pick = e.target.closest('.pick');
  if (pick) return update((p) => toggleTeam(p, pick.dataset.id));
  const ren = e.target.closest('.rename-btn');
  if (ren) {
    const tile = ren.closest('.ctile');
    const name = tile.querySelector('.ctile-name b');
    const input = document.createElement('input');
    input.maxLength = 16;
    input.value = name.textContent;
    name.replaceWith(input);
    input.focus();
    input.select();
    const done = () => update((p) => renameCosmi(p, ren.dataset.id, input.value)) && renderTeam();
    input.addEventListener('blur', done);
    input.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') input.blur(); });
  }
});
$('toShop').addEventListener('click', () => showTab('shop'));
$('collection').addEventListener('click', (e) => { if (e.target.closest('.nest-btn')) showTab('nesting'); });

onChange(renderTeam);
renderTeam();
