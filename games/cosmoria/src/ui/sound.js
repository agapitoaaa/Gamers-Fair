// Sound effects, made in code with the Web Audio API (no sound files to download or license).
// Sound is off until the player turns it on; the choice is saved with the profile.

import { getProfile, update, onChange } from './store.js';

let ctx = null;
let master = null;

export const soundOn = () => !!(getProfile().settings && getProfile().settings.sound);

export function setSound(on) {
  update((p) => ({ ...p, settings: { ...(p.settings || {}), sound: !!on } }));
  if (on) { audio(); play('click'); }
}

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.35;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

// One note: frequency (Hz) that can slide to another, a wave shape, length and loudness.
function tone(freq, { to = null, type = 'sine', dur = 0.15, vol = 0.5, at = 0, attack = 0.005 } = {}) {
  const t = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

// A burst of noise through a filter: thumps, whooshes and crackles.
function noise({ dur = 0.2, vol = 0.5, freq = 800, to = null, type = 'lowpass', at = 0, q = 1 } = {}) {
  const t = ctx.currentTime + at;
  const len = Math.ceil(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(freq, t);
  if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(master);
  src.start(t);
}

const notes = (list, opts) => list.forEach((f, i) => tone(f, { ...opts, at: i * (opts.step || 0.09) }));

const SOUNDS = {
  click: () => tone(660, { type: 'triangle', dur: 0.06, vol: 0.25 }),
  card: () => { noise({ dur: 0.08, vol: 0.25, freq: 3000, type: 'highpass' }); tone(520, { to: 780, type: 'triangle', dur: 0.1, vol: 0.2 }); },
  hit: () => { noise({ dur: 0.18, vol: 0.6, freq: 1400, to: 200 }); tone(150, { to: 60, type: 'sine', dur: 0.18, vol: 0.6 }); },
  crit: () => { noise({ dur: 0.3, vol: 0.8, freq: 2500, to: 150 }); tone(220, { to: 50, type: 'square', dur: 0.25, vol: 0.3 }); tone(880, { to: 1320, type: 'triangle', dur: 0.15, vol: 0.25, at: 0.02 }); },
  block: () => { tone(1200, { type: 'triangle', dur: 0.12, vol: 0.25 }); noise({ dur: 0.1, vol: 0.3, freq: 4000, type: 'highpass' }); },
  shield: () => notes([700, 1050, 1400], { type: 'sine', dur: 0.25, vol: 0.18, step: 0.05 }),
  heal: () => notes([523, 659, 784, 1047], { type: 'sine', dur: 0.22, vol: 0.2, step: 0.07 }),
  status: () => tone(330, { to: 220, type: 'sawtooth', dur: 0.22, vol: 0.12 }),
  miss: () => noise({ dur: 0.25, vol: 0.35, freq: 600, to: 3000, type: 'bandpass', q: 2 }),
  energy: () => notes([880, 1320], { type: 'square', dur: 0.08, vol: 0.08, step: 0.06 }),
  laststand: () => { noise({ dur: 0.7, vol: 0.5, freq: 300, to: 2500, type: 'bandpass', q: 1.5 }); tone(110, { to: 220, type: 'sawtooth', dur: 0.6, vol: 0.2 }); },
  faint: () => tone(440, { to: 90, type: 'triangle', dur: 0.6, vol: 0.35 }),
  win: () => notes([523, 659, 784, 1047, 1319], { type: 'triangle', dur: 0.35, vol: 0.3, step: 0.11 }),
  lose: () => notes([392, 349, 311, 262], { type: 'triangle', dur: 0.4, vol: 0.28, step: 0.18 }),
  crack: () => { noise({ dur: 0.12, vol: 0.5, freq: 2500, type: 'highpass' }); tone(300, { to: 150, type: 'square', dur: 0.08, vol: 0.12 }); },
  hatch: () => { notes([784, 988, 1175, 1568], { type: 'sine', dur: 0.4, vol: 0.22, step: 0.08 }); noise({ dur: 0.5, vol: 0.15, freq: 6000, type: 'highpass' }); },
  coin: () => notes([988, 1319], { type: 'square', dur: 0.12, vol: 0.12, step: 0.07 }),
  turn: () => tone(392, { to: 523, type: 'triangle', dur: 0.12, vol: 0.18 }),
};

export function play(name) {
  if (!soundOn() || !SOUNDS[name]) return;
  if (!audio()) return;
  try { SOUNDS[name](); } catch { /* audio can fail on some devices; the game goes on */ }
}

// The speaker button in the top bar.
const btn = document.getElementById('soundBtn');
function paintButton() {
  const on = soundOn();
  btn.setAttribute('aria-pressed', String(on));
  btn.title = on ? 'Sound on (click to mute)' : 'Sound off (click to turn on)';
  btn.classList.toggle('on', on);
}
btn.addEventListener('click', () => setSound(!soundOn()));
onChange(paintButton);
paintButton();
