// The Nest: pick two Cosmi, see what their child could look like, pay Dew, and hatch a Seedpod.
// A Gene Lens shows a parent's hidden genes, which turns the "?" odds into real parts.

import { CLASSES } from '../data/classes.js';
import { SLOTS, CARD_SLOTS, getPart } from '../data/parts.js';
import { MAX_NESTS, nestCost, canNest, visibleOdds } from '../engine/breeding.js';
import { findCosmi, nestBlock, nestPair, useGeneLens, buyGeneLens, GENE_LENS_PRICE } from '../engine/profile.js';
import { createRng } from '../engine/rng.js';
import { cosmiSvg } from './cosmi-art.js';
import { podSvg } from './seed-art.js';
import { esc } from './cards.js';
import { showHatch } from './hatch.js';
import { play as sfx } from './sound.js';
import { getProfile, update, onChange, showTab } from './store.js';

const $ = (id) => document.getElementById(id);
const rng = createRng((Date.now() % 2147483646) + 7);
const sel = [null, null];

const SLOT_NAME = { maw: 'Maw', horn: 'Horn', back: 'Back', tail: 'Tail', eyes: 'Eyes', crest: 'Crest' };
const GENE_NAME = { d: 'Shown', r1: 'Hidden I', r2: 'Hidden II' };

function partChip(id, extra = '', { short = false } = {}) {
  const part = getPart(id);
  const card = part.card && !short ? ` · ${esc(part.card.name)}` : '';
  return `<span class="gchip" style="--c:${CLASSES[part.class].color}"><i></i>${esc(part.name)}${card}${extra}</span>`;
}

function parentPanel(c, which) {
  if (!c) {
    return `<div class="pslot empty"><div class="pslot-ghost">${which === 0 ? '1' : '2'}</div><b>Pick parent ${which + 1}</b><small>Tap a Cosmi below</small></div>`;
  }
  const p = getProfile();
  const cls = CLASSES[c.body];
  const lens = c.lensed
    ? '<span class="lensed">Gene Lens used</span>'
    : (p.inventory.geneLens > 0
      ? `<button class="use-lens" data-id="${esc(c.id)}">Use Gene Lens (${p.inventory.geneLens} left)</button>`
      : `<button class="buy-lens-nest" ${p.dew < GENE_LENS_PRICE ? 'disabled' : ''}>Buy Gene Lens · ${GENE_LENS_PRICE} Dew</button>`);
  const genes = SLOTS.map((slot) => `<tr><th>${SLOT_NAME[slot]}</th>${['d', 'r1', 'r2'].map((k) =>
    `<td>${k === 'd' || c.lensed ? partChip(c.genes[slot][k], '', { short: true }) : '<span class="gchip unknown">?</span>'}</td>`).join('')}</tr>`).join('');
  return `<div class="pslot" style="--cls:${cls.color}">
    <button class="pslot-x" data-clear="${which}" aria-label="Remove ${esc(c.name)}">×</button>
    <div class="pslot-art">${cosmiSvg(c, { flip: which === 1 })}</div>
    <b>${esc(c.name)}</b>
    <small><span style="color:${cls.color}">${esc(cls.name)}</span> · Nests ${c.nestCount}/${MAX_NESTS}</small>
    <details class="genes"${c.lensed ? ' open' : ''}><summary>Genes</summary>
      <div class="scroll"><table><thead><tr><th></th>${Object.values(GENE_NAME).map((n) => `<th>${n}</th>`).join('')}</tr></thead><tbody>${genes}</tbody></table></div>
    </details>
    ${lens}
  </div>`;
}

function renderOdds(a, b) {
  if (!a || !b) {
    $('nestOdds').innerHTML = '<p class="hint">Pick two parents to see what their child could get. Each part comes from one of the six genes the parents carry in that slot.</p>';
    return;
  }
  const known = (c) => !!c.lensed;
  const rows = SLOTS.map((slot) => {
    const odds = visibleOdds(a, b, slot, known).map(({ part, pct }) => {
      const p = `<b>${Math.round(pct * 100)}%</b>`;
      return part ? partChip(part, ` ${p}`) : `<span class="gchip unknown">Hidden genes ${p}</span>`;
    }).join('');
    return `<div class="odds-row"><span class="odds-slot">${SLOT_NAME[slot]}${CARD_SLOTS.includes(slot) ? '' : ' <small>(look)</small>'}</span><div class="odds-list">${odds}</div></div>`;
  }).join('');
  const bodies = a.body === b.body ? `${CLASSES[a.body].name} for sure` : `${CLASSES[a.body].name} or ${CLASSES[b.body].name}, 50% each`;
  const unknown = [a, b].filter((c) => !c.lensed).map((c) => esc(c.name));
  $('nestOdds').innerHTML = `<h2>What the child could get</h2>
    <p class="hint">Body class: ${bodies}.${unknown.length ? ` ${unknown.join(' and ')} still ${unknown.length > 1 ? 'have' : 'has'} hidden genes. Use a Gene Lens to see them.` : ''}</p>
    ${rows}`;
}

function pickTile(c, p) {
  const at = sel.indexOf(c.id);
  const other = sel[at === 0 ? 1 : 0] || (at === -1 ? sel.find(Boolean) : null);
  const otherCosmi = other && other !== c.id ? findCosmi(p, other) : null;
  const rule = c.nestCount >= MAX_NESTS ? `Nested ${MAX_NESTS} times`
    : otherCosmi && at === -1 ? canNest(otherCosmi, c) : null;
  const cls = CLASSES[c.body];
  return `<button class="ptile${at !== -1 ? ' on' : ''}${rule ? ' blocked' : ''}" data-id="${esc(c.id)}" style="--cls:${cls.color}" ${rule && at === -1 ? `title="${esc(rule)}"` : ''}>
    ${at !== -1 ? `<span class="ptile-tag">${at + 1}</span>` : ''}
    <div class="ptile-art">${cosmiSvg(c)}</div>
    <b>${esc(c.name)}</b>
    <small>${esc(cls.name)} · Nests ${c.nestCount}/${MAX_NESTS}${c.lensed ? ' · Lens' : ''}</small>
    ${rule && at === -1 ? `<small class="why">${esc(rule.replace(/\.$/, ''))}</small>` : ''}
  </button>`;
}

function render() {
  const p = getProfile();
  for (let i = 0; i < 2; i++) if (sel[i] && !findCosmi(p, sel[i])) sel[i] = null;
  const [a, b] = sel.map((id) => (id ? findCosmi(p, id) : null));
  $('dewNest').textContent = p.dew;
  $('nestIntro').textContent = p.collection.length < 2
    ? 'You need at least two Cosmi to nest. Buy star-seeds in the Shop.'
    : 'Pick two parents. Their child rolls each part from both parents\' genes, so it can show parts neither parent shows.';
  $('parentA').innerHTML = parentPanel(a, 0);
  $('parentB').innerHTML = parentPanel(b, 1);
  const block = a && b ? nestBlock(p, a.id, b.id) : null;
  const cost = a && b ? nestCost(a, b) : null;
  $('nestPod').innerHTML = a && b ? podSvg(a.body, b.body) : podSvg('root', 'root', { empty: true });
  $('nestPod').classList.toggle('ready', !!(a && b && !block));
  $('nestGo').disabled = !(a && b) || !!block;
  $('nestGo').textContent = cost !== null ? `Nest · ${cost} Dew` : 'Nest';
  $('nestWhy').textContent = !(a && b) ? 'Pick two parents.' : block || 'The Seedpod hatches right away in this build.';
  $('nestWhy').classList.toggle('err', !!block);
  renderOdds(a, b);
  $('nestPick').innerHTML = p.collection.map((c) => pickTile(c, p)).join('') || '<p class="hint">No Cosmi yet.</p>';
}

$('nestPick').addEventListener('click', (e) => {
  const tile = e.target.closest('.ptile');
  if (!tile) return;
  const id = tile.dataset.id;
  const at = sel.indexOf(id);
  if (at !== -1) sel[at] = null;
  else if (!tile.classList.contains('blocked')) {
    const free = sel.indexOf(null);
    sel[free === -1 ? 1 : free] = id;
  }
  render();
});

for (const box of ['parentA', 'parentB']) {
  $(box).addEventListener('click', (e) => {
    const clear = e.target.closest('[data-clear]');
    if (clear) { sel[Number(clear.dataset.clear)] = null; render(); return; }
    const lens = e.target.closest('.use-lens');
    if (lens) { update((p) => useGeneLens(p, lens.dataset.id)); return; }
    if (e.target.closest('.buy-lens-nest')) update(buyGeneLens);
  });
}

$('nestGo').addEventListener('click', () => {
  const [ida, idb] = sel;
  const result = nestPair(getProfile(), ida, idb, rng);
  if (result.error) { $('nestWhy').textContent = result.error; return; }
  const a = findCosmi(getProfile(), ida), b = findCosmi(getProfile(), idb);
  sfx('coin');
  update(() => result.profile);
  showHatch(result.child, {
    headline: `${a.name} and ${b.name} hatched a new ${CLASSES[result.child.body].name} Cosmi!`,
    actions: () => [
      { id: 'again', label: 'Nest again', primary: !nestBlock(getProfile(), ida, idb) },
      { id: 'team', label: 'See my Cosmi' },
    ],
    onAction: (act) => { if (act === 'team') showTab('team'); },
  });
});

onChange(render);
render();
