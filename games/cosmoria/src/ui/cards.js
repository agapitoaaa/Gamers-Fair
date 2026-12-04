// Plain-language text for cards and statuses, shared by every screen.

export const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Every status stacks up to 3 times.
export const STATUS_INFO = {
  scorched: { name: 'Scorched', short: 'Burn', text: 'Loses 5% of max health per stack at the end of each round.' },
  soaked: { name: 'Soaked', short: 'Soak', text: '15% slower per stack, so it acts later.' },
  rooted: { name: 'Rooted', short: 'Root', text: 'Can play only 2 cards a round, or 1 card at 2 stacks or more.' },
  spooked: { name: 'Spooked', short: 'Spook', text: 'Cannot play attack cards. Each extra stack adds a round.' },
  rallied: { name: 'Rallied', short: 'Rally', text: 'Deals 20% more damage per stack.' },
  shrouded: { name: 'Shrouded', short: 'Veil', text: 'Enemies aim at other Cosmi first. Each extra stack adds a round.' },
  dazed: { name: 'Dazed', short: 'Daze', text: 'Each stack makes one attack 50% likely to miss.' },
};

const statusName = (s) => STATUS_INFO[s].name;

export function cardText(card) {
  const fx = card.effect || {};
  const out = [];
  if (fx.targetBack) out.push('Aims at the back row.');
  if (fx.pierce) out.push('Ignores shields.');
  if (fx.splash) out.push(`Also hits another enemy for ${fx.splash}.`);
  if (fx.bonusVs) out.push(`+${fx.pct}% damage to ${statusName(fx.bonusVs)} targets.`);
  if (fx.shieldTo === 'ally') out.push('Shield goes to the weakest ally.');
  if (fx.shieldTo === 'allies') out.push('Every ally gets the shield.');
  if (fx.status) {
    const s = statusName(fx.status);
    out.push(fx.on === 'target' ? `Makes the target ${s}.` : fx.on === 'allies' ? `All allies become ${s}.` : fx.on === 'ally' ? `The weakest ally becomes ${s}.` : `Becomes ${s}.`);
  }
  if (fx.heal) out.push(fx.on === 'ally' ? `Heals the weakest ally ${fx.heal}.` : `Heals itself ${fx.heal}.`);
  if (fx.gainEnergy) out.push(`Gain ${fx.gainEnergy} energy.`);
  if (fx.drainEnergy) out.push(`The enemy loses ${fx.drainEnergy} energy.`);
  if (fx.draw) out.push(fx.combo ? `Combo: draw ${fx.draw} card.` : `Draw ${fx.draw} card.`);
  return out.join(' ');
}
