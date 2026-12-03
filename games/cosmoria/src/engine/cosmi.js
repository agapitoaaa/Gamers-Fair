// A Cosmi is plain data so it can be saved, traded, and sent to a server later.
// Each slot holds three genes: d (Shown), r1 (Hidden I), r2 (Hidden II).

import { CLASSES, PART_BONUS } from '../data/classes.js';
import { SLOTS, CARD_SLOTS, getPart, partId } from '../data/parts.js';

export const STAT_KEYS = ['vigor', 'swift', 'knack', 'nerve'];

export function createCosmi({ id, name, body, genes, nestCount = 0, parents = null, born = 0 }) {
  if (!CLASSES[body]) throw new Error(`Unknown class: ${body}`);
  for (const slot of SLOTS) {
    const g = genes[slot];
    if (!g || !g.d || !g.r1 || !g.r2) throw new Error(`${name || id}: missing genes for ${slot}`);
    for (const key of ['d', 'r1', 'r2']) {
      if (getPart(g[key]).slot !== slot) throw new Error(`${name || id}: ${g[key]} is not a ${slot} part`);
    }
  }
  return { id, name, body, genes, nestCount, parents, born };
}

// Shorthand used by data files: gene('root', 1, 'tide', 2, 'root', 2) for one slot.
export function genesFor(slotSpecs) {
  const genes = {};
  for (const slot of SLOTS) {
    const [dc, dn, r1c, r1n, r2c, r2n] = slotSpecs[slot];
    genes[slot] = { d: partId(dc, slot, dn), r1: partId(r1c, slot, r1n), r2: partId(r2c, slot, r2n) };
  }
  return genes;
}

export function shownParts(cosmi) {
  return Object.fromEntries(SLOTS.map((slot) => [slot, getPart(cosmi.genes[slot].d)]));
}

export function cosmiStats(cosmi) {
  const stats = { ...CLASSES[cosmi.body].stats };
  for (const slot of SLOTS) {
    const bonus = PART_BONUS[getPart(cosmi.genes[slot].d).class];
    for (const key of STAT_KEYS) stats[key] += bonus[key] || 0;
  }
  return stats;
}

// Resonance: how many of the 6 shown parts match the body class (0 to 6).
export function resonance(cosmi) {
  return SLOTS.filter((slot) => getPart(cosmi.genes[slot].d).class === cosmi.body).length;
}

export function cosmiCards(cosmi) {
  return CARD_SLOTS.map((slot) => getPart(cosmi.genes[slot].d).card);
}

export function describeCosmi(cosmi) {
  const parts = shownParts(cosmi);
  const s = cosmiStats(cosmi);
  return `${cosmi.name} (${CLASSES[cosmi.body].name}, Resonance ${resonance(cosmi)}) ` +
    `Vigor ${s.vigor} Swift ${s.swift} Knack ${s.knack} Nerve ${s.nerve} | ` +
    CARD_SLOTS.map((slot) => `${parts[slot].card.name}`).join(', ');
}
