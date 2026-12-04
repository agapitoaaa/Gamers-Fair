// My Cosmi: every Cosmi you own, and the 3 you take into battle (front, middle and back rows).

import { CLASSES } from '../data/classes.js';
import { toggleTeam, setRow, placeInTeam, renameCosmi, TEAM_SIZE, findCosmi } from '../engine/profile.js';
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
    <button class="ctile-art view-btn" data-drag="${esc(c.id)}" data-id="${esc(c.id)}" aria-label="View ${esc(c.name)}'s cards">${cosmiSvg(c)}</button>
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
    if (!m) return `<div class="slot empty" data-row="${row}"><span class="row-tag ${row}">${ROW_INFO[row].name} row</span><span>Empty slot</span><small>Add a Cosmi below, or buy a seed</small></div>`;
    const c = findCosmi(p, m.id);
    const cls = CLASSES[c.body];
    return `<div class="slot" data-row="${m.row}" style="--cls:${cls.color}">
      <span class="row-tag ${m.row}">${ROW_INFO[m.row].name} row</span>
      <button class="slot-art view-btn" data-drag="${esc(c.id)}" data-id="${esc(c.id)}" aria-label="View ${esc(c.name)}'s cards">${cosmiSvg(c)}</button>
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
    ? 'Drag a Cosmi onto a row to place it, or drag a team member down to your collection to take it out. Attacks hit the front row first, then the middle, then the back.'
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

// ---------- Drag and drop ----------
// Drag a Cosmi's picture onto a row to place it there (it swaps with whoever stood there),
// or drag a team member onto the collection to take it out. Works with a mouse and with touch.
const drag = { id: null, fromTeam: false, x: 0, y: 0, ghost: null, active: false, justDropped: false };

function dropTarget(x, y) {
  const el = document.elementFromPoint(x, y);
  if (!el) return null;
  const slot = el.closest('#teamSlots .slot');
  if (slot) return { row: slot.dataset.row, el: slot };
  const coll = el.closest('#collection');
  if (coll && drag.fromTeam) return { remove: true, el: coll };
  return null;
}

function markTarget(t) {
  document.querySelectorAll('.drop-over').forEach((e) => e.classList.remove('drop-over'));
  if (t) t.el.classList.add('drop-over');
}

function endDrag(e) {
  const wasActive = drag.active;
  if (drag.ghost) drag.ghost.remove();
  document.body.classList.remove('dragging-cosmi');
  markTarget(null);
  if (wasActive && e) {
    const t = dropTarget(e.clientX, e.clientY);
    const id = drag.id;
    if (t && t.remove) update((p) => toggleTeam(p, id));
    else if (t && t.row) update((p) => placeInTeam(p, id, t.row));
    drag.justDropped = true;
    setTimeout(() => { drag.justDropped = false; }, 0);
  }
  Object.assign(drag, { id: null, ghost: null, active: false });
}

$('team').addEventListener('pointerdown', (e) => {
  const handle = e.target.closest('[data-drag]');
  if (!handle || e.button > 0) return;
  Object.assign(drag, { id: handle.dataset.drag, fromTeam: !!handle.closest('#teamSlots'), x: e.clientX, y: e.clientY, active: false });
  drag.art = handle.querySelector('.cosmi-art');
});
window.addEventListener('pointermove', (e) => {
  if (!drag.id) return;
  if (!drag.active) {
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return;
    drag.active = true;
    drag.ghost = document.createElement('div');
    drag.ghost.className = 'drag-ghost';
    drag.ghost.innerHTML = drag.art ? drag.art.outerHTML : '';
    document.body.append(drag.ghost);
    document.body.classList.add('dragging-cosmi');
  }
  e.preventDefault();
  drag.cx = e.clientX;
  drag.cy = e.clientY;
  drag.ghost.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
  markTarget(dropTarget(e.clientX, e.clientY));
  if (!drag.scrolling) { drag.scrolling = true; requestAnimationFrame(autoScroll); }
}, { passive: false });

// Near the top or bottom edge the page scrolls, so a Cosmi can travel between the team and the collection on a phone.
function autoScroll() {
  if (!drag.active) { drag.scrolling = false; return; }
  const edge = 70, h = window.innerHeight;
  const dy = drag.cy < edge ? -Math.ceil((edge - drag.cy) / 4) : drag.cy > h - edge ? Math.ceil((drag.cy - (h - edge)) / 4) : 0;
  if (dy) { window.scrollBy(0, dy); markTarget(dropTarget(drag.cx, drag.cy)); }
  requestAnimationFrame(autoScroll);
}
window.addEventListener('pointerup', endDrag);
window.addEventListener('pointercancel', () => endDrag(null));
// A drag ends with a click on the picture; don't open the details window for it.
$('team').addEventListener('click', (e) => { if (drag.justDropped) { e.stopPropagation(); e.preventDefault(); } }, true);
$('team').addEventListener('dragstart', (e) => { if (e.target.closest('[data-drag]')) e.preventDefault(); });

onChange(renderTeam);
renderTeam();
