// Story: a map of the first 10 stages. Pick an open stage, see who waits there, and fight.

import { CLASSES } from '../data/classes.js';
import { STAGES, getStage } from '../data/story.js';
import { DIFFICULTIES } from '../engine/ai.js';
import { teamReady } from '../engine/profile.js';
import { isCleared, isUnlocked, currentStage, stageTeam, clearedStages } from '../engine/story.js';
import { cosmiSvg } from './cosmi-art.js';
import { esc } from './cards.js';
import { getProfile, onChange, showTab } from './store.js';
import { startStoryBattle } from './battle-screen.js';

const $ = (id) => document.getElementById(id);
let picked = null;

// The map art: three regions from left to right (Hollowlands, Elderwick, Starfall Rim), drawn in a 1000 x 500 box.
function mapArt() {
  const pts = STAGES.map((s) => [s.x * 10, s.y * 5]);
  const path = pts.map(([x, y], i) => (i === 0 ? `M${x} ${y}` : `L${x} ${y}`)).join(' ');
  const cleared = clearedStages(getProfile());
  const done = pts.slice(0, Math.min(pts.length, cleared.length + 1));
  const donePath = done.map(([x, y], i) => (i === 0 ? `M${x} ${y}` : `L${x} ${y}`)).join(' ');
  let stars = '';
  for (let i = 0; i < 40; i++) stars += `<circle class="twinkle" style="animation-delay:${((i * 37) % 40) / 10}s" cx="${(i * 263) % 1000}" cy="${(i * 97) % 170}" r="${1 + (i % 3) * 0.5}" fill="#fff"/>`;
  return `<svg class="map-art" viewBox="0 0 1000 500" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <linearGradient id="mapSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b0d2a"/><stop offset="1" stop-color="#1c2550"/></linearGradient>
      <linearGradient id="mapLand" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2f6b45"/><stop offset=".5" stop-color="#2a5a4a"/><stop offset=".78" stop-color="#5a3a3a"/><stop offset="1" stop-color="#6a3a2a"/></linearGradient>
      <radialGradient id="crater" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffd25a"/><stop offset=".35" stop-color="#ff8a2b88"/><stop offset="1" stop-color="#ff8a2b00"/></radialGradient>
    </defs>
    <rect width="1000" height="500" fill="url(#mapSky)"/>
    ${stars}
    <path d="M0 150 Q120 110 240 140 T480 120 T720 140 T1000 90 V500 H0Z" fill="url(#mapLand)"/>
    <path d="M0 230 Q160 200 300 240 T620 220 T1000 200 V500 H0Z" fill="#00000022"/>
    <g fill="#1d4a30">${Array.from({ length: 14 }, (_, i) => { const x = 20 + i * 30 + (i % 3) * 7, y = 200 + (i % 4) * 70; return `<path d="M${x} ${y} l14 -38 l14 38z"/>`; }).join('')}</g>
    <g transform="translate(560 160)"><rect x="-10" y="-10" width="20" height="90" rx="6" fill="#4a3424"/><circle cx="0" cy="-40" r="58" fill="#2f6b45"/><circle cx="-36" cy="-18" r="34" fill="#356f4a"/><circle cx="38" cy="-22" r="36" fill="#2b6142"/><circle class="twinkle" cx="0" cy="-60" r="4" fill="#ffd25a"/></g>
    <g transform="translate(930 70)"><circle r="70" fill="url(#crater)"/><ellipse rx="44" ry="14" fill="#2a1a1a"/><circle class="twinkle" r="6" fill="#fff4c8"/></g>
    <path d="M760 60 L940 40" stroke="#ffd25a55" stroke-width="3" stroke-dasharray="2 8"/>
    <path d="${path}" fill="none" stroke="#ffffff33" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="2 14" vector-effect="non-scaling-stroke"/>
    <path d="${donePath}" fill="none" stroke="#ffcf5a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
    <text x="110" y="480" class="map-region">HOLLOWLANDS</text><text x="560" y="480" class="map-region">ELDERWICK</text><text x="860" y="480" class="map-region">STARFALL RIM</text>
  </svg>`;
}

function nodeHtml(s, p) {
  const open = isUnlocked(p, s.id), done = isCleared(p, s.id);
  const state = done ? 'done' : open ? 'open' : 'locked';
  return `<button class="map-node ${state}${s.boss ? ' boss' : ''}${picked === s.id ? ' on' : ''}" data-stage="${s.id}"
    style="left:${s.x}%; top:${s.y}%" ${open ? '' : 'disabled'} aria-label="Stage ${s.id}: ${esc(s.name)}${done ? ', cleared' : open ? '' : ', locked'}">
    <span>${done ? '✓' : s.boss ? '★' : s.id}</span></button>`;
}

function detail(p) {
  const s = getStage(picked);
  const foe = stageTeam(s);
  const done = isCleared(p, s.id);
  const ready = teamReady(p);
  const minis = foe.roster.map(({ cosmi, row }) => `<div class="mini"><div>${cosmiSvg(cosmi, { flip: true })}</div><span>${esc(cosmi.name)}</span><small style="color:${CLASSES[cosmi.body].color}">${esc(CLASSES[cosmi.body].name)} · ${row}</small></div>`).join('');
  return `<div class="stage-card${s.boss ? ' boss' : ''}">
    <div class="stage-head">
      <div><small class="stage-region">${esc(s.region)} · Stage ${s.id}${s.boss ? ' · Boss' : ''}</small><h2>${esc(s.name)}</h2></div>
      ${done ? '<span class="stage-done">Cleared</span>' : ''}
    </div>
    <p class="stage-text">${esc(s.text)}</p>
    <div class="stage-foes"><b>${esc(foe.name)}</b><span class="tier${s.foes.tier === 'veteran' ? ' veteran' : ''}">${s.foes.tier === 'veteran' ? 'Veteran' : 'Rookie'}</span><span class="stage-level">${esc(DIFFICULTIES[s.level].name)} AI</span></div>
    <div class="minis">${minis}</div>
    <p class="stage-reward">${done ? `Cleared. Winning again pays <b>${s.reward.again} Dew</b>.` : `First win pays <b>${s.reward.first} Dew</b>.`}</p>
    <button class="primary big" id="storyFight" ${ready ? '' : 'disabled'}>${done ? 'Play again' : s.boss ? 'Face the boss' : 'Fight'}</button>
    ${ready ? '' : '<p class="hint">You need 3 Cosmi in your team first. <button class="link-btn" data-go="team">Pick your team</button></p>'}
  </div>`;
}

function render() {
  const p = getProfile();
  if (!picked || !isUnlocked(p, picked)) picked = currentStage(p).id;
  const n = clearedStages(p).length;
  $('storyProgress').textContent = n === STAGES.length ? 'Every stage cleared. The crater is quiet, for now.' : `${n} of ${STAGES.length} stages cleared.`;
  $('storyMap').innerHTML = mapArt() + STAGES.map((s) => nodeHtml(s, p)).join('');
  $('storyStage').innerHTML = detail(p);
}

$('storyMap').addEventListener('click', (e) => {
  const node = e.target.closest('.map-node');
  if (!node || node.disabled) return;
  picked = Number(node.dataset.stage);
  render();
});
$('storyStage').addEventListener('click', (e) => {
  if (e.target.closest('#storyFight')) startStoryBattle(picked);
  const go = e.target.closest('[data-go]');
  if (go) showTab(go.dataset.go);
});

// After a story win, the map opens on the next stage.
export function pickStage(id) { picked = id; render(); }

onChange(render);
render();
