// Classes, families and the class matchup rules for Cosmoria.
// All numbers are first-pass values from the design doc and are meant to be tuned.

export const FAMILIES = {
  grove: { name: 'Grove', classes: ['root', 'stone'] },
  current: { name: 'Current', classes: ['tide', 'gale'] },
  blaze: { name: 'Blaze', classes: ['ember', 'spark'] },
  cosmic: { name: 'Cosmic', classes: ['solar', 'lunar'] },
};

// Base stats for a body of each class. Every class totals 140.
// vigor = health, swift = turn order, knack = combo bonus, nerve = crits and Last Breath.
export const CLASSES = {
  root: { name: 'Root', family: 'grove', color: '#6dbb57', stats: { vigor: 42, swift: 30, knack: 34, nerve: 34 } },
  stone: { name: 'Stone', family: 'grove', color: '#9aa6bd', stats: { vigor: 48, swift: 26, knack: 30, nerve: 36 } },
  tide: { name: 'Tide', family: 'current', color: '#3cc7c2', stats: { vigor: 38, swift: 36, knack: 36, nerve: 30 } },
  gale: { name: 'Gale', family: 'current', color: '#e8eef7', stats: { vigor: 30, swift: 46, knack: 34, nerve: 30 } },
  ember: { name: 'Ember', family: 'blaze', color: '#ff8a2b', stats: { vigor: 34, swift: 38, knack: 30, nerve: 38 } },
  spark: { name: 'Spark', family: 'blaze', color: '#f5d238', stats: { vigor: 32, swift: 38, knack: 42, nerve: 28 } },
  solar: { name: 'Solar', family: 'cosmic', color: '#ffcf5a', stats: { vigor: 36, swift: 36, knack: 32, nerve: 36 } },
  lunar: { name: 'Lunar', family: 'cosmic', color: '#a9a3f0', stats: { vigor: 34, swift: 34, knack: 38, nerve: 34 } },
};

// Each part adds 4 stat points, leaning toward its own class's strengths.
export const PART_BONUS = {
  root: { vigor: 2, knack: 1, nerve: 1 },
  stone: { vigor: 3, nerve: 1 },
  tide: { vigor: 1, swift: 1, knack: 2 },
  gale: { swift: 3, knack: 1 },
  ember: { swift: 1, nerve: 3 },
  spark: { swift: 1, knack: 3 },
  solar: { vigor: 1, swift: 1, nerve: 2 },
  lunar: { swift: 1, knack: 2, nerve: 1 },
};

// Grove beats Current, Current beats Blaze, Blaze beats Grove.
const BEATS = { grove: 'current', current: 'blaze', blaze: 'grove' };

export const MATCHUP_BONUS = 0.15;

// Returns the damage multiplier when a card of attackClass hits a body of defendClass.
export function classMultiplier(attackClass, defendClass) {
  const a = CLASSES[attackClass].family;
  const d = CLASSES[defendClass].family;
  // Solar and Lunar are rivals: each hits the other harder.
  if ((attackClass === 'solar' && defendClass === 'lunar') || (attackClass === 'lunar' && defendClass === 'solar')) {
    return 1 + MATCHUP_BONUS;
  }
  // The Cosmic family sits outside the loop: no advantage, no weakness.
  if (a === 'cosmic' || d === 'cosmic') return 1;
  if (BEATS[a] === d) return 1 + MATCHUP_BONUS;
  if (BEATS[d] === a) return 1 - MATCHUP_BONUS;
  return 1;
}

// Starlight: Solar cards are stronger early, Lunar cards are stronger late.
export function starlightMultiplier(cardClass, round) {
  if (cardClass === 'solar' && round <= 3) return 1.1;
  if (cardClass === 'lunar' && round >= 5) return 1.1;
  return 1;
}
