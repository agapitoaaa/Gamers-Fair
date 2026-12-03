// Attack animations. What you see depends on the card that was played:
//  - the part it comes from decides the move: maw cards bite, tail cards whip,
//    horn cards gore (Root, Stone, Gale) or shoot, back cards fire a projectile;
//  - the class decides the look: fireballs, water jets, lightning, wind blades,
//    thorns, boulders, sunbeams and moon crescents.
// Everything is drawn on one overlay layer above the field, with the Web Animations API.

const MELEE_HORN = new Set(['root', 'stone', 'gale']);

export function attackMove(cls, slot) {
  if (slot === 'maw') return 'bite';
  if (slot === 'tail') return 'whip';
  if (slot === 'horn' && MELEE_HORN.has(cls)) return 'gore';
  return 'shot';
}

// Class colors for effects: main, light core, dark edge.
const FX = {
  root: ['#6fcf5b', '#d9ffc2', '#2f7a2a'],
  stone: ['#a9a49a', '#e7e1d4', '#5b564e'],
  tide: ['#36c2d6', '#d8fbff', '#13708a'],
  gale: ['#e9f2ff', '#ffffff', '#8fb3d9'],
  ember: ['#ff7a2f', '#fff1b8', '#b5301b'],
  spark: ['#ffd93b', '#fffbe0', '#c98a00'],
  solar: ['#ffc94a', '#fffbe6', '#e0801f'],
  lunar: ['#a58bff', '#efe8ff', '#4d3a9e'],
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rand = (a, b) => a + Math.random() * (b - a);

// The middle of a Cosmi's body, in layer pixels, plus its size.
function spot(layer, unitEl) {
  const body = unitEl.querySelector('.body') || unitEl;
  const r = body.getBoundingClientRect();
  const L = layer.getBoundingClientRect();
  return { x: r.left - L.left + r.width / 2, y: r.top - L.top + r.height * 0.58, u: r.width };
}

// A positioned box holding an SVG, centered on (x, y).
function piece(layer, x, y, size, svg, cls = '') {
  const el = document.createElement('div');
  el.className = `afx ${cls}`;
  el.style.cssText = `left:${x - size / 2}px; top:${y - size / 2}px; width:${size}px; height:${size}px;`;
  el.innerHTML = svg;
  layer.appendChild(el);
  return el;
}

function run(el, frames, opts) {
  const a = el.animate(frames, { fill: 'forwards', ...opts });
  a.finished.then(() => el.remove(), () => el.remove());
  return a;
}

// An SVG over the whole layer, for lines from one Cosmi to another (lightning, beams).
function overlay(layer) {
  const L = layer.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = 'afx afx-full';
  el.innerHTML = `<svg width="${L.width}" height="${L.height}" viewBox="0 0 ${L.width} ${L.height}"></svg>`;
  layer.appendChild(el);
  return el;
}

// ---------- Projectile shapes (pointing right, drawn in a -50..50 box) ----------

const SHOT = {
  ember: ([c, core, dark]) => `<svg viewBox="-50 -50 100 100"><path d="M24 0 C24 -18 0 -24 -48 0 C0 24 24 18 24 0Z" fill="${dark}" opacity=".55"/><path d="M22 0 C22 -13 4 -17 -30 0 C4 17 22 13 22 0Z" fill="${c}"/><circle cx="10" r="13" fill="${c}"/><circle cx="12" r="7" fill="${core}"/></svg>`,
  tide: ([c, core]) => `<svg viewBox="-50 -50 100 100"><circle r="16" fill="${c}" opacity=".9"/><circle r="16" fill="none" stroke="${core}" stroke-width="2" opacity=".8"/><ellipse cx="-5" cy="-6" rx="5" ry="3" fill="#fff" opacity=".9"/></svg>`,
  gale: ([c, core, dark]) => `<svg viewBox="-50 -50 100 100"><path d="M-12 -38 C36 -28 36 28 -12 38 C10 18 10 -18 -12 -38Z" fill="${c}" stroke="${dark}" stroke-width="2.5"/><path d="M-22 -22 C-4 -14 -4 14 -22 22" stroke="${dark}" stroke-width="2" fill="none" opacity=".6"/></svg>`,
  root: ([c, core, dark]) => `<svg viewBox="-50 -50 100 100"><path d="M34 0 L-20 -9 L-12 0 L-20 9Z" fill="${c}" stroke="${dark}" stroke-width="2.5" stroke-linejoin="round"/><path d="M-20 0 L-36 -6 M-20 0 L-36 6" stroke="${dark}" stroke-width="2"/></svg>`,
  stone: ([c, core, dark]) => `<svg viewBox="-50 -50 100 100"><polygon points="-24,8 -16,-18 6,-26 26,-8 20,18 -4,26" fill="${c}" stroke="${dark}" stroke-width="3" stroke-linejoin="round"/><path d="M-10 -10 L4 -14 L10 2" stroke="${core}" stroke-width="2.5" fill="none"/></svg>`,
  solar: ([c, core]) => `<svg viewBox="-50 -50 100 100"><circle r="26" fill="${c}" opacity=".35"/><circle r="16" fill="${c}"/><circle r="9" fill="${core}"/></svg>`,
  lunar: ([c, core, dark]) => `<svg viewBox="-50 -50 100 100"><path d="M6 -32 A32 32 0 1 0 6 32 A16 32 0 1 1 6 -32Z" fill="${c}" stroke="${core}" stroke-width="2.5"/><circle cx="-26" cy="-14" r="2" fill="${core}"/><circle cx="-30" cy="12" r="1.5" fill="${core}"/></svg>`,
};
SHOT.spark = SHOT.solar;

// ---------- Impact particles ----------

const BIT = {
  ember: ([c, core]) => `<svg viewBox="-10 -10 20 20"><path d="M0 9 C-7 7 -6 -2 0 -9 C6 -2 7 7 0 9Z" fill="${c}"/><circle cy="3" r="3" fill="${core}"/></svg>`,
  tide: ([c, core]) => `<svg viewBox="-10 -10 20 20"><path d="M0 -9 C5 -2 7 2 7 4 A7 7 0 0 1 -7 4 C-7 2 -5 -2 0 -9Z" fill="${c}" stroke="${core}" stroke-width="1.2"/></svg>`,
  spark: ([c]) => `<svg viewBox="-10 -10 20 20"><polyline points="-8,-6 -1,-1 -4,2 8,7" stroke="${c}" stroke-width="2.8" fill="none" stroke-linejoin="round"/></svg>`,
  gale: ([c, core, dark]) => `<svg viewBox="-10 -10 20 20"><path d="M-8 4 C-2 -6 6 -6 8 -2" stroke="${dark}" stroke-width="2.5" fill="none" stroke-linecap="round"/></svg>`,
  root: ([c, core, dark]) => `<svg viewBox="-10 -10 20 20"><path d="M-8 0 C-4 -8 4 -8 8 0 C4 8 -4 8 -8 0Z" fill="${c}" stroke="${dark}" stroke-width="1.2"/><path d="M-8 0 H8" stroke="${dark}" stroke-width="1"/></svg>`,
  stone: ([c, core, dark]) => `<svg viewBox="-10 -10 20 20"><polygon points="-7,3 -3,-7 6,-5 7,4 0,8" fill="${c}" stroke="${dark}" stroke-width="1.5"/></svg>`,
  solar: ([c, core]) => `<svg viewBox="-10 -10 20 20"><polygon points="0,-9 2.4,-2.4 9,0 2.4,2.4 0,9 -2.4,2.4 -9,0 -2.4,-2.4" fill="${core}" stroke="${c}" stroke-width="1.5"/></svg>`,
  lunar: ([c, core]) => `<svg viewBox="-10 -10 20 20"><polygon points="0,-8 2,-2 8,0 2,2 0,8 -2,2 -8,0 -2,-2" fill="${c}" stroke="${core}" stroke-width="1"/></svg>`,
};

// The class-flavored burst where an attack lands.
export function impact(layer, targetEl, cls, { big = false } = {}) {
  const col = FX[cls] || FX.solar;
  const { x, y, u } = spot(layer, targetEl);
  const flash = piece(layer, x, y, u * (big ? 1.3 : 1),
    `<svg viewBox="-50 -50 100 100"><circle r="48" fill="${col[1]}" opacity=".9"/><circle r="48" fill="none" stroke="${col[0]}" stroke-width="6"/></svg>`, 'afx-glow');
  run(flash, [{ transform: 'scale(.2)', opacity: 1 }, { transform: 'scale(1.25)', opacity: 0 }], { duration: 320, easing: 'ease-out' });
  const n = big ? 12 : 8;
  for (let i = 0; i < n; i++) {
    const ang = (i / n) * Math.PI * 2 + rand(-0.3, 0.3);
    const dist = u * rand(0.45, 0.8);
    const size = u * rand(0.16, 0.26);
    const p = piece(layer, x, y, size, BIT[cls](col));
    const dx = Math.cos(ang) * dist, dy = Math.sin(ang) * dist;
    const fall = cls === 'ember' || cls === 'solar' ? -u * 0.15 : cls === 'gale' ? 0 : u * 0.18;
    run(p, [
      { transform: 'translate(0,0) scale(.4) rotate(0deg)', opacity: 1 },
      { transform: `translate(${dx * 0.8}px,${dy * 0.8}px) scale(1) rotate(${rand(-120, 120)}deg)`, opacity: 1, offset: 0.55 },
      { transform: `translate(${dx}px,${dy + fall}px) scale(.7) rotate(${rand(-200, 200)}deg)`, opacity: 0 },
    ], { duration: rand(480, 640), easing: 'cubic-bezier(.2,.7,.4,1)' });
  }
}

// ---------- Ranged moves ----------

function boltPath(a, b, jag) {
  const pts = [[a.x, a.y]];
  const steps = 9;
  const nx = -(b.y - a.y), ny = b.x - a.x;
  const len = Math.hypot(nx, ny) || 1;
  for (let i = 1; i < steps; i++) {
    const t = i / steps, off = rand(-jag, jag);
    pts.push([a.x + (b.x - a.x) * t + (nx / len) * off, a.y + (b.y - a.y) * t + (ny / len) * off]);
  }
  pts.push([b.x, b.y]);
  return pts.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ');
}

async function lightning(layer, a, b, col, scale = 1) {
  const el = overlay(layer);
  const svg = el.firstChild;
  const w = Math.max(3, a.u * 0.08) * scale;
  svg.innerHTML = [0, 1].map(() => `<polyline points="${boltPath(a, b, a.u * 0.22)}" fill="none" stroke="${col[0]}" stroke-width="${w}" stroke-linejoin="round"/>
    <polyline points="${boltPath(a, b, a.u * 0.12)}" fill="none" stroke="${col[1]}" stroke-width="${w * 0.4}" stroke-linejoin="round"/>`).join('');
  el.classList.add('afx-glow');
  run(el, [{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 0.25, offset: 0.3 }, { opacity: 1, offset: 0.45 }, { opacity: 0.6, offset: 0.7 }, { opacity: 0 }], { duration: 380 });
  await sleep(110);
}

async function beam(layer, a, b, col, { width = 0.2, water = false } = {}) {
  const el = overlay(layer);
  const svg = el.firstChild;
  const w = a.u * width;
  svg.innerHTML = `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${col[0]}" stroke-width="${w}" stroke-linecap="round" pathLength="100" stroke-dasharray="100" opacity="${water ? 0.85 : 0.75}"/>
    <line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${col[1]}" stroke-width="${w * 0.4}" stroke-linecap="round" pathLength="100" stroke-dasharray="${water ? '8 4' : '100'}"/>`;
  el.classList.add('afx-glow');
  const [outer, inner] = svg.querySelectorAll('line');
  outer.animate([{ strokeDashoffset: 100 }, { strokeDashoffset: 0 }], { duration: 200, easing: 'ease-in', fill: 'forwards' });
  if (water) inner.animate([{ strokeDashoffset: 0 }, { strokeDashoffset: -60 }], { duration: 500, fill: 'forwards' });
  else inner.animate([{ strokeDashoffset: 100 }, { strokeDashoffset: 0 }], { duration: 200, easing: 'ease-in', fill: 'forwards' });
  run(el, [{ opacity: 1 }, { opacity: 1, offset: 0.6 }, { opacity: 0 }], { duration: 520 });
  await sleep(200);
}

// One projectile flying from a to b. arc lifts it into a curve; spin turns it as it flies.
function fly(layer, a, b, html, { size, dur, arc = 0, spin = 0, delay = 0, glow = true }) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const ang = (Math.atan2(dy, dx) * 180) / Math.PI;
  const el = piece(layer, a.x, a.y, size, html, glow ? 'afx-glow' : '');
  el.style.opacity = 0;
  const mid = arc ? `translate(${dx / 2}px,${dy / 2 - arc}px) rotate(${ang + spin / 2}deg)` : null;
  const frames = [
    { transform: `translate(0,0) rotate(${ang}deg) scale(.5)`, opacity: 1 },
    ...(mid ? [{ transform: `${mid} scale(1)`, opacity: 1, offset: 0.5 }] : []),
    { transform: `translate(${dx}px,${dy}px) rotate(${ang + spin}deg) scale(1)`, opacity: 1 },
  ];
  run(el, frames, { duration: dur, delay, easing: arc ? 'linear' : 'cubic-bezier(.4,0,.8,.6)' });
  return sleep(dur + delay);
}

async function shot(layer, a, b, cls, { small = false } = {}) {
  const col = FX[cls] || FX.solar;
  const k = small ? 0.6 : 1;
  const u = a.u * k * 1.8;
  const dist = Math.hypot(b.x - a.x, b.y - a.y);
  const dur = Math.max(260, Math.min(460, dist * 0.9));
  switch (cls) {
    case 'spark': return lightning(layer, a, b, col, k);
    case 'solar': return small ? fly(layer, a, b, SHOT.solar(col), { size: u * 0.5, dur }) : beam(layer, a, b, col, { width: 0.24 });
    case 'tide': {
      if (!small && Math.random() < 0.5) return beam(layer, a, b, col, { width: 0.18, water: true });
      const shots = [0, 1, 2, 3].map((i) => fly(layer, a, b, SHOT.tide(col), { size: u * rand(0.22, 0.34), dur, delay: i * 70 }));
      await shots[0];
      return;
    }
    case 'root': {
      const shots = [0, 1, 2].map((i) => fly(layer, { ...a, y: a.y + (i - 1) * u * 0.15 }, b, SHOT.root(col), { size: u * 0.55, dur: dur * 0.8, delay: i * 80, glow: false }));
      await shots[0];
      return;
    }
    case 'stone': return fly(layer, a, b, SHOT.stone(col), { size: u * 0.55, dur: dur * 1.25, arc: u * 0.8, spin: 540, glow: false });
    case 'gale': {
      const s = [0, 1].map((i) => fly(layer, { ...a, y: a.y + (i ? 1 : -1) * u * 0.1 }, b, SHOT.gale(col), { size: u * 0.5, dur: dur * 0.75, delay: i * 90, spin: 720, glow: false }));
      await s[0];
      return;
    }
    case 'lunar': return fly(layer, a, b, SHOT.lunar(col), { size: u * 0.55, dur, arc: -u * 0.25, spin: 900 });
    default: return fly(layer, a, b, SHOT.ember(col), { size: u * 0.62, dur });
  }
}

// ---------- Melee moves (drawn on the target as the attacker arrives) ----------

const JAW = 'M-44 -2 Q0 -40 44 -2 L36 -2 L30 16 L23 -2 L15 -2 L9 18 L3 -2 L-3 -2 L-9 18 L-15 -2 L-23 -2 L-30 16 L-36 -2 Z';

function bite(layer, b, col) {
  const size = b.u * 1.1;
  const upper = piece(layer, b.x, b.y, size, `<svg viewBox="-50 -50 100 100"><path d="${JAW}" fill="#fff" stroke="${col[2]}" stroke-width="4" stroke-linejoin="round"/></svg>`);
  const lower = piece(layer, b.x, b.y, size, `<svg viewBox="-50 -50 100 100"><path d="${JAW}" transform="scale(1,-1)" fill="#fff" stroke="${col[2]}" stroke-width="4" stroke-linejoin="round"/></svg>`);
  const gap = size * 0.42;
  const opts = { duration: 380, easing: 'cubic-bezier(.5,0,.3,1)' };
  run(upper, [{ transform: `translateY(${-gap}px)`, opacity: 0 }, { transform: `translateY(${-gap}px)`, opacity: 1, offset: 0.2 }, { transform: 'translateY(-4px)', opacity: 1, offset: 0.55 }, { transform: 'translateY(-2px)', opacity: 0 }], opts);
  run(lower, [{ transform: `translateY(${gap}px)`, opacity: 0 }, { transform: `translateY(${gap}px)`, opacity: 1, offset: 0.2 }, { transform: 'translateY(4px)', opacity: 1, offset: 0.55 }, { transform: 'translateY(2px)', opacity: 0 }], opts);
  return sleep(210);
}

function whip(layer, b, col, flip) {
  const size = b.u * 1.4;
  const s = flip ? -1 : 1;
  const el = piece(layer, b.x, b.y, size, `<svg viewBox="-50 -50 100 100"><g transform="scale(${s},1)">
    <path d="M-42 -28 Q6 -18 38 30" fill="none" stroke="${col[0]}" stroke-width="9" stroke-linecap="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100"/>
    <path d="M-42 -28 Q6 -18 38 30" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100"/>
    <path d="M-40 6 Q4 -6 40 -20" fill="none" stroke="${col[0]}" stroke-width="7" stroke-linecap="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100"/>
    <path d="M-40 6 Q4 -6 40 -20" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100"/>
  </g></svg>`, 'afx-glow');
  el.querySelectorAll('path').forEach((p, i) => {
    p.animate([{ strokeDashoffset: 100 }, { strokeDashoffset: 0 }, { strokeDashoffset: -100 }], { duration: 360, delay: i < 2 ? 0 : 110, easing: 'ease-out', fill: 'forwards' });
  });
  run(el, [{ opacity: 1 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }], { duration: 520 });
  return sleep(140);
}

function gore(layer, a, b, col) {
  const ang = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
  const size = b.u * 1.6;
  const el = piece(layer, b.x, b.y, size, `<svg viewBox="-50 -50 100 100">
    <path d="M-50 -5 L34 0 L-50 5Z" fill="${col[0]}" opacity=".8"/>
    <path d="M-44 -2 L30 0 L-44 2Z" fill="#fff"/>
    <path d="M-50 -16 L-6 -14 M-46 14 L-2 12 M-50 24 L-24 22" stroke="${col[1]}" stroke-width="2" opacity=".8"/>
  </svg>`, 'afx-glow');
  run(el, [
    { transform: `rotate(${ang}deg) translateX(${-size * 0.5}px) scaleX(.4)`, opacity: 0 },
    { transform: `rotate(${ang}deg) translateX(0) scaleX(1)`, opacity: 1, offset: 0.45 },
    { transform: `rotate(${ang}deg) translateX(${size * 0.15}px) scaleX(1.1)`, opacity: 0 },
  ], { duration: 340, easing: 'ease-out' });
  return sleep(150);
}

// Plays the move for one hit. Resolves when the hit lands, so the caller can show damage then.
// lunge(dx, dy) moves the attacker; it is only used for melee moves.
export async function attack(layer, { actorEl, targetEl, cls, slot, lunge }) {
  const a = spot(layer, actorEl), b = spot(layer, targetEl);
  const col = FX[cls] || FX.solar;
  const move = attackMove(cls, slot);
  if (move === 'shot') {
    await sleep(60);
    await shot(layer, a, b, cls);
    return;
  }
  // Melee: dash most of the way in, strike as we arrive.
  lunge((b.x - a.x) * 0.72, (b.y - a.y) * 0.72);
  await sleep(120);
  const flip = actorEl.dataset.side === 'B';
  if (move === 'bite') await bite(layer, b, col);
  else if (move === 'whip') await whip(layer, b, col, flip);
  else await gore(layer, a, b, col);
}

// A splash: the attack jumps on from the first target to a second one.
export function splash(layer, fromEl, toEl, cls) {
  return shot(layer, spot(layer, fromEl), spot(layer, toEl), cls, { small: true });
}

// A friendly cast (heal or shield on another ally): a soft orb floats over.
export function support(layer, fromEl, toEl, color) {
  const a = spot(layer, fromEl), b = spot(layer, toEl);
  const html = `<svg viewBox="-50 -50 100 100"><circle r="40" fill="${color}" opacity=".35"/><circle r="22" fill="${color}"/><circle r="10" fill="#fff"/></svg>`;
  return fly(layer, a, b, html, { size: a.u * 0.5, dur: 320, arc: a.u * 0.3 });
}
