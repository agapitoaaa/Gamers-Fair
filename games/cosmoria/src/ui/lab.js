// Milestone 1 "rules lab": runs AI vs AI battles and rolls breeding results inside the app.
// Real battle and nest screens arrive in milestones 2 and 4.

import { CLASSES } from '../data/classes.js';
import { CARD_SLOTS, SLOTS, getPart } from '../data/parts.js';
import { ALL_TEAMS, STARTER_COSMI, AI_COSMI, teamRoster } from '../data/starters.js';
import { simulateBattle, balanceReport } from '../engine/simulate.js';
import { cosmiStats, resonance } from '../engine/cosmi.js';
import { canNest, nestCost, rollChild, shownOdds } from '../engine/breeding.js';
import { maxHpFor } from '../engine/battle.js';
import { createRng } from '../engine/rng.js';

{
  const $ = (id) => document.getElementById(id);
  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const color = (cls) => CLASSES[cls].color;
  const chip = (part, label) => `<span class="chip" title="${esc(CLASSES[part.class].name)} ${esc(part.slot)}"><span class="dot" style="background:${color(part.class)}"></span>${esc(label || part.name)}</span>`;

  // Tabs
  for (const tab of document.querySelectorAll('.tab')) {
    tab.addEventListener('click', () => {
      for (const t of document.querySelectorAll('.tab')) t.setAttribute('aria-selected', String(t === tab));
      for (const p of document.querySelectorAll('.panel')) p.hidden = p.id !== tab.dataset.tab;
    });
  }

  function cosmiCard(cosmi, row, unit) {
    const s = cosmiStats(cosmi);
    const max = unit ? unit.maxHp : maxHpFor(s);
    const hp = unit ? unit.hp : max;
    const status = unit ? (unit.fainted ? 'fainted' : unit.lastBreath ? 'Last Breath' : `${hp}/${max}`) : `${max} health`;
    const cards = CARD_SLOTS.map((slot) => {
      const part = getPart(cosmi.genes[slot].d);
      return chip(part, `${part.card.name} · ${part.card.cost}⚡`);
    }).join('');
    return `<div class="cosmi" style="border-left-color:${color(cosmi.body)}">
      <div class="name"><span>${esc(cosmi.name)}</span><span class="meta">${esc(status)}</span></div>
      <div class="meta">${esc(CLASSES[cosmi.body].name)} · ${row ? esc(row) + ' row · ' : ''}Resonance ${resonance(cosmi)} · Vigor ${s.vigor} · Swift ${s.swift} · Knack ${s.knack} · Nerve ${s.nerve}</div>
      ${unit ? `<div class="bar"><span style="width:${Math.round((hp / max) * 100)}%"></span></div>` : ''}
      <div class="cards">${cards}</div>
    </div>`;
  }

  // Battle lab
  const teamOptions = ALL_TEAMS.map((t) => `<option value="${esc(t.id)}">${esc(t.name)}</option>`).join('');
  $('teamA').innerHTML = teamOptions;
  $('teamB').innerHTML = teamOptions;
  $('teamA').value = 'hearth';
  $('teamB').value = 'cinder-gang';

  const team = (id) => ALL_TEAMS.find((t) => t.id === id);

  function runBattle() {
    const a = team($('teamA').value), b = team($('teamB').value);
    const seed = Math.max(1, Number($('seed').value) || 1);
    const state = simulateBattle({ teamA: teamRoster(a), teamB: teamRoster(b), seed, names: { A: a.name, B: b.name } });
    $('teams').innerHTML = [['A', a], ['B', b]].map(([key, t]) =>
      `<div class="team"><h3>${esc(t.name)}</h3>${state.sides[key].units.map((u) => cosmiCard(u.cosmi, u.row, u)).join('')}</div>`).join('');
    $('log').innerHTML = state.log.map((line) => {
      const cls = /Round \d+ begins/.test(line) ? 'round' : line.startsWith('        ') ? 'sum' : / faints\./.test(line) ? 'faint' : / wins!|draw\./.test(line) ? 'end' : '';
      return `<li class="${cls}">${esc(line.trim())}</li>`;
    }).join('');
    const res = $('result');
    res.hidden = false;
    res.textContent = state.winner === 'draw' ? `Draw after ${state.round} rounds` : `${state.names[state.winner]} wins in ${state.round} rounds`;
  }

  function runBalance() {
    const rows = [];
    for (let i = 0; i < ALL_TEAMS.length; i++) {
      for (let j = i + 1; j < ALL_TEAMS.length; j++) {
        const a = ALL_TEAMS[i], b = ALL_TEAMS[j];
        const r = balanceReport({ teamA: teamRoster(a), teamB: teamRoster(b), battles: 100 });
        rows.push(`<tr><td>${esc(a.name)}</td><td class="num">${r.A}</td><td class="num">${r.B}</td><td>${esc(b.name)}</td><td class="num">${r.draw}</td><td class="num">${r.avgRounds}</td></tr>`);
      }
    }
    const out = $('balanceOut');
    out.hidden = false;
    out.innerHTML = `<h2>Balance check: 100 battles per pair, random AI</h2><table><thead><tr><th>Team</th><th>Wins</th><th>Wins</th><th>Team</th><th>Draws</th><th>Avg rounds</th></tr></thead><tbody>${rows.join('')}</tbody></table>`;
  }

  $('run').addEventListener('click', runBattle);
  $('balance').addEventListener('click', runBalance);
  runBattle();

  // Nest lab
  const everyone = [...STARTER_COSMI, ...AI_COSMI];
  const cosmiOptions = everyone.map((c) => `<option value="${esc(c.id)}">${esc(c.name)} (${esc(CLASSES[c.body].name)})</option>`).join('');
  $('p1').innerHTML = cosmiOptions;
  $('p2').innerHTML = cosmiOptions;
  $('p1').value = 'mossnub';
  $('p2').value = 'puddlewisp';
  const find = (id) => everyone.find((c) => c.id === id);

  function genesTable(c) {
    return `<table><thead><tr><th>Slot</th><th>Shown</th><th>Hidden I</th><th>Hidden II</th></tr></thead><tbody>${SLOTS.map((slot) => {
      const g = c.genes[slot];
      return `<tr><td>${esc(slot)}</td><td>${chip(getPart(g.d))}</td><td>${chip(getPart(g.r1))}</td><td>${chip(getPart(g.r2))}</td></tr>`;
    }).join('')}</tbody></table>`;
  }

  function rollKids() {
    const a = find($('p1').value), b = find($('p2').value);
    const reason = canNest(a, b);
    $('parents').innerHTML = [a, b].map((c) => `<div>${cosmiCard(c)}<div class="scroll">${genesTable(c)}</div></div>`).join('');
    if (reason) {
      $('nestInfo').innerHTML = `<span class="err">${esc(reason)}</span>`;
      $('kids').innerHTML = '';
      return;
    }
    const best = SLOTS.map((slot) => {
      const odds = Object.entries(shownOdds(a, b, slot)).sort((x, y) => y[1] - x[1])[0];
      return `${slot}: ${getPart(odds[0]).name} ${Math.round(odds[1] * 100)}%`;
    }).join(' · ');
    $('nestInfo').textContent = `Nest cost: ${nestCost(a, b)} Dew. Most likely shown part per slot: ${best}`;
    const rng = createRng(Math.max(1, Number($('nseed').value) || 1));
    const kids = Array.from({ length: 20 }, (_, i) => rollChild(a, b, rng, { id: `kid${i}`, name: `Seedpod ${i + 1}` }));
    $('kids').innerHTML = `<thead><tr><th>#</th><th>Body</th><th>Resonance</th>${SLOTS.map((s) => `<th>${esc(s)}</th>`).join('')}</tr></thead><tbody>${kids.map((k, i) =>
      `<tr><td class="num">${i + 1}</td><td><span class="chip"><span class="dot" style="background:${color(k.body)}"></span>${esc(CLASSES[k.body].name)}</span></td><td class="num">${resonance(k)}</td>${SLOTS.map((slot) => `<td>${chip(getPart(k.genes[slot].d))}</td>`).join('')}</tr>`).join('')}</tbody>`;
  }

  $('roll').addEventListener('click', rollKids);
  rollKids();
}
