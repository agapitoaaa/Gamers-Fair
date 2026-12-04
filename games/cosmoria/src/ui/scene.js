// Battle backgrounds. Each one is a single SVG that fills the field: sky, far scenery,
// a lit clearing where the Cosmi fight, and small animated touches (stars, fireflies, embers).

const rand = (seed) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

function stars(r, count, maxY) {
  let out = '';
  for (let i = 0; i < count; i++) {
    const x = (r() * 1600).toFixed(0), y = (r() * maxY).toFixed(0), size = (r() * 1.6 + 0.4).toFixed(1);
    out += `<circle class="twinkle" style="animation-delay:${(r() * 4).toFixed(2)}s" cx="${x}" cy="${y}" r="${size}" fill="#fff"/>`;
  }
  return out;
}

function motes(r, count, color, cls, yMin, yMax) {
  let out = '';
  for (let i = 0; i < count; i++) {
    const x = (r() * 1600).toFixed(0), y = (yMin + r() * (yMax - yMin)).toFixed(0);
    out += `<circle class="${cls}" style="animation-delay:${(r() * 6).toFixed(2)}s;animation-duration:${(5 + r() * 5).toFixed(1)}s" cx="${x}" cy="${y}" r="${(r() * 2 + 1.5).toFixed(1)}" fill="${color}"/>`;
  }
  return out;
}

function trees(r, count, y, h, color) {
  let out = '';
  for (let i = 0; i < count; i++) {
    const x = r() * 1600, w = 30 + r() * 40, th = h * (0.6 + r() * 0.6);
    out += `<path d="M${x} ${y} L${x + w / 2} ${y - th} L${x + w} ${y} Z" fill="${color}"/>`;
  }
  return out;
}

// Rootways glade: a moonlit forest clearing under the Elderwick tree, with a ringed planet in the sky.
function glade() {
  const r = rand(11);
  return `<defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b0d2a"/><stop offset=".6" stop-color="#1d2a5a"/><stop offset="1" stop-color="#2f5a6a"/></linearGradient>
      <radialGradient id="clearing" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#5d9a55"/><stop offset="1" stop-color="#2c4f33"/></radialGradient>
      <radialGradient id="glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#d9f7ff" stop-opacity=".35"/><stop offset="1" stop-color="#d9f7ff" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="1600" height="900" fill="url(#sky)"/>
    ${stars(r, 90, 420)}
    <circle cx="1240" cy="150" r="140" fill="url(#glow)"/>
    <circle cx="1240" cy="150" r="58" fill="#c9d6ff"/><circle cx="1262" cy="138" r="54" fill="#1d2a5a" opacity=".55"/>
    <ellipse cx="1240" cy="150" rx="110" ry="20" fill="none" stroke="#e8ecff" stroke-width="5" opacity=".6" transform="rotate(-14 1240 150)"/>
    <path class="shoot" d="M200 90 l120 40" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M0 520 C200 430 380 470 560 440 C760 400 900 460 1100 430 C1300 400 1450 450 1600 420 L1600 900 L0 900Z" fill="#1a2d45"/>
    <g opacity=".9">
      <path d="M770 470 C760 360 740 300 700 260 C760 280 780 300 790 240 C800 300 830 280 890 260 C850 300 830 360 820 470Z" fill="#12233a"/>
      <ellipse cx="800" cy="220" rx="190" ry="110" fill="#14283f"/><ellipse cx="690" cy="250" rx="110" ry="70" fill="#14283f"/><ellipse cx="910" cy="250" rx="110" ry="70" fill="#14283f"/>
    </g>
    ${trees(r, 26, 560, 220, '#12233a')}
    <path d="M0 600 C300 560 500 590 800 570 C1100 550 1300 590 1600 570 L1600 900 L0 900Z" fill="#203d34"/>
    ${trees(r, 14, 640, 160, '#16302a')}
    <ellipse cx="800" cy="760" rx="760" ry="200" fill="url(#clearing)"/>
    <ellipse cx="800" cy="770" rx="560" ry="120" fill="#7fbf6a" opacity=".18"/>
    <g fill="#3f7a3a">${Array.from({ length: 40 }, () => { const x = r() * 1600, y = 640 + r() * 250; return `<path d="M${x} ${y} l4 -14 l3 14 l4 -10 l2 10Z"/>`; }).join('')}</g>
    ${motes(r, 26, '#e8ff8a', 'firefly', 420, 860)}`;
}

// Cinder canyon: red rock walls, a lava river far below and embers drifting up.
function ember() {
  const r = rand(29);
  return `<defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a0d24"/><stop offset=".55" stop-color="#5a1f2e"/><stop offset="1" stop-color="#c2552a"/></linearGradient>
      <radialGradient id="clearing" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#7a4a3a"/><stop offset="1" stop-color="#3a2028"/></radialGradient>
      <linearGradient id="lava" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ff6a1a"/><stop offset=".5" stop-color="#ffcf5a"/><stop offset="1" stop-color="#ff6a1a"/></linearGradient>
    </defs>
    <rect width="1600" height="900" fill="url(#sky)"/>
    ${stars(r, 50, 300)}
    <circle cx="380" cy="170" r="70" fill="#ffb347" opacity=".25"/><circle cx="380" cy="170" r="42" fill="#ffcf8a"/>
    <path class="shoot" d="M1300 70 l-140 50" stroke="#ffe7a3" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M0 480 L120 360 L220 420 L330 300 L460 410 L560 340 L700 450 L820 330 L960 430 L1080 320 L1200 420 L1330 310 L1460 400 L1600 340 L1600 900 L0 900Z" fill="#3a1a26"/>
    <path class="lavaflow" d="M0 560 C300 530 500 580 800 550 C1100 520 1300 575 1600 545 L1600 585 C1300 610 1100 560 800 590 C500 620 300 570 0 600Z" fill="url(#lava)" opacity=".85"/>
    <path d="M0 600 L140 540 L260 600 L420 560 L560 610 L1040 610 L1180 560 L1330 600 L1460 545 L1600 590 L1600 900 L0 900Z" fill="#2a141c"/>
    <ellipse cx="800" cy="770" rx="760" ry="200" fill="url(#clearing)"/>
    <ellipse cx="800" cy="770" rx="560" ry="120" fill="#ff8a2b" opacity=".08"/>
    <g fill="#24111a">${Array.from({ length: 14 }, () => { const x = r() * 1600, y = 650 + r() * 230, s = 10 + r() * 22; return `<path d="M${x} ${y} l${s} -${s * 0.8} l${s} ${s * 0.3} l${s * 0.4} ${s * 0.5}Z"/>`; }).join('')}</g>
    ${motes(r, 34, '#ffb347', 'ember', 500, 880)}`;
}

const SCENES = { glade, ember };
// The scene follows the opponent's front Cosmi.
export const SCENE_FOR_CLASS = { root: 'glade', stone: 'ember', tide: 'glade', gale: 'glade', ember: 'ember', spark: 'ember', solar: 'glade', lunar: 'ember' };

export function sceneSvg(name) {
  const draw = SCENES[name] || glade;
  return `<svg class="scene" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${draw()}</svg>`;
}
