// My Cosmi: every Cosmi you own, and the 3 you take into battle (front, middle and back rows).

import { CLASSES } from '../data/classes.js';
import { toggleTeam, setRow, renameCosmi, TEAM_SIZE, findCosmi } from '../engine/profile.js';
import { ROWS } from '../engine/battle.js';
import { MAX_NESTS } from '../engine/breeding.js';
import { cosmiSvg } from './cosmi-art.js';
import { esc } from './cards.js';
import { statBlock, showCosmiView } from './cosmi-info.js';
import { getProfile, update, onChange, showTab } from './store.js';

const $ = (id) => document.getElementById(id);
const ROW_INFO = {
  front: { name: 'Front', note: 'Takes hits first' },
  middle: { name: 'Middle', note: 'Hit once the front falls' },
  back: { name: 'Back', note: 'Safest, but back-row attacks aim here' },
};

function cosmiTile(c, inTeam) {
  const cls = CLASSES[c.body];
  return `<article class="ctile${inTeam ? ' in-team' : ''}" data-id="${esc(c.id)}" style="--cls:${cls.color}">
    <button class="ctile-art view-btn" data-id="${esc(c.id)}" aria-label="View ${esc(c.name)}'s cards">${cosmiSvg(c)}</button>
    <div class="ctile-body">
      <div class="ctile-name"><b>${esc(c.name)}</b><span style="color:${cls.color}">${esc(cls.name)}</span></div>
      <div class="meta">Nests ${c.nestCount}/${MAX_NESTS}${c.parents ? ` · Parents: ${c.parents.map((id) => esc((findCosmi(getProfile(), id) || { name: 'gone' }).name)).join(' + ')}` : ''}</div>
      ${statBlock(c, { compact: true })}
      <div class="ctile-actions">
        <button class="primary view-btn" data-id="${esc(c.id)}">View cards</button>
        <button class="pick" data-id="${esc(c.id)}">${inTeam ? 'Remove from team' : 'Add to team'}</button>
        <button class="rename-btn" data-id="${esc(c.id)}">Rename</button>
        <button class="nest-btn" data-id="${esc(c.id)}">Nest</button>
      </div>
    </div>
  </article>`;
}

function renderTeam() {
  const p = getProfile();
  $('dewTeam').textContent = p.dew;
  $('teamSlots').innerHTML = ROWS.slice(0, TEAM_SIZE).map((row) => {
    const m = p.team.find((t) => t.row === row);
    if (!m) return `<div class="slot empty"><span class="row-tag ${row}">${ROW_INFO[row].name} row</span><span>Empty slot</span><small>Add a Cosmi below, or buy a seed</small></div>`;
    const c = findCosmi(p, m.id);
    const cls = CLASSES[c.body];
    return `<div class="slot" style="--cls:${cls.color}">
      <span class="row-tag ${m.row}">${ROW_INFO[m.row].name} row</span>
      <button class="slot-art view-btn" data-id="${esc(c.id)}" aria-label="View ${esc(c.name)}'s cards">${cosmiSvg(c)}</button>
      <b>${esc(c.name)}</b>
      <small>${ROW_INFO[m.row].note}</small>
      <div class="row-moves">${ROWS.filter((r) => r !== m.row).map((r) => `<button class="row-btn" data-id="${esc(c.id)}" data-row="${r}">To ${ROW_INFO[r].name.toLowerCase()}</button>`).join('')}</div>
    </div>`;
  }).join('');
  const inTeam = new Set(p.team.map((m) => m.id));
  $('collection').innerHTML = p.collection.length
    ? p.collection.map((c) => cosmiTile(c, inTeam.has(c.id))).join('')
    : '<p class="hint">You have no Cosmi yet. Buy star-seeds in the Shop to hatch some.</p>';
  $('teamNote').textContent = p.team.length === TEAM_SIZE
    ? 'Your team is ready. Attacks hit the front row first, then the middle, then the back. Some cards aim at the back row instead.'
    : `Pick ${TEAM_SIZE - p.team.length} more Cosmi for your team.`;
  $('collectionCount').textContent = p.collection.length;
}

for (const box of ['teamSlots', 'collection']) {
  $(box).addEventListener('click', (e) => {
    const view = e.target.closest('.view-btn');
    if (view) showCosmiView(findCosmi(getProfile(), view.dataset.id));
  });
}
$('teamSlots').addEventListener('click', (e) => {
  const btn = e.target.closest('.row-btn');
  if (btn) update((p) => setRow(p, btn.dataset.id, btn.dataset.row));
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
