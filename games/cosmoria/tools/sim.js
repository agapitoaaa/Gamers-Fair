// Command-line battle simulator.
//   npm run sim                      one battle, Hearth Trio vs Cinder Gang, full log
//   npm run sim -- tidewatch starfall 42
//   npm run sim -- --balance        win rates for every pair of teams
//   npm run sim -- --classes [level] win rate of each class across random hatched teams (level: easy, normal, hard)
//   npm run sim -- --story           how often a fresh team beats each story stage
import { ALL_TEAMS, teamRoster } from '../src/data/starters.js';
import { simulateBattle, balanceReport, classBalance, storyCurve } from '../src/engine/simulate.js';
import { describeCosmi } from '../src/engine/cosmi.js';

const args = process.argv.slice(2);
const team = (id) => {
  const t = ALL_TEAMS.find((x) => x.id === id);
  if (!t) throw new Error(`Unknown team "${id}". Teams: ${ALL_TEAMS.map((x) => x.id).join(', ')}`);
  return t;
};

if (args[0] === '--story') {
  console.log('Fresh team (3 random seed hatches, Normal) win rate per story stage\n');
  for (const r of storyCurve()) console.log(`${String(r.id).padStart(2)} ${r.name.padEnd(16)} ${r.tier.padEnd(8)} ${r.level.padEnd(6)} ${String(r.win).padStart(3)}%`);
} else if (args[0] === '--classes') {
  const level = args[1] || 'normal';
  const r = classBalance({ level });
  console.log(`Class win rates over 500 battles of random hatched teams (${level} AI on both sides), avg ${r.avgRounds} rounds\n`);
  for (const [c, pct] of Object.entries(r.classes)) console.log(`${c.padEnd(6)} ${String(pct).padStart(3)}%`);
} else if (args[0] === '--balance') {
  console.log('Win rates over 200 battles per pair (random AI on both sides)\n');
  for (let i = 0; i < ALL_TEAMS.length; i++) {
    for (let j = i + 1; j < ALL_TEAMS.length; j++) {
      const a = ALL_TEAMS[i], b = ALL_TEAMS[j];
      const r = balanceReport({ teamA: teamRoster(a), teamB: teamRoster(b) });
      console.log(`${a.name.padEnd(16)} ${String(r.A).padStart(3)} | ${String(r.B).padStart(3)} ${b.name.padEnd(16)} draws ${r.draw}, avg ${r.avgRounds} rounds`);
    }
  }
} else {
  const [aId = 'hearth', bId = 'cinder-gang', seedArg = '1'] = args;
  const a = team(aId), b = team(bId);
  for (const t of [a, b]) {
    console.log(`${t.name}:`);
    for (const m of teamRoster(t)) console.log(`  ${m.row.padEnd(5)} ${describeCosmi(m.cosmi)}`);
  }
  console.log('');
  const state = simulateBattle({ teamA: teamRoster(a), teamB: teamRoster(b), seed: Number(seedArg), names: { A: a.name, B: b.name } });
  console.log(state.log.join('\n'));
}
