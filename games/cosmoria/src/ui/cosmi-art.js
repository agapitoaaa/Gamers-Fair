// Draws any Cosmi as an SVG slime built from layers: tail and wings behind, the body,
// then back, horn, crest, eyes and mouth on top. Each shown part draws in its own class style,
// so a Cosmi with a Spark tail on a Stone body really shows a lightning tail.

import { SLOTS, getPart } from '../data/parts.js';
import { esc } from './cards.js';

// [main, light, dark] per class.
const PALETTE = {
  root: ['#6dbb57', '#b2e095', '#3f8a35'],
  stone: ['#8793a8', '#c8ced9', '#555d73'],
  tide: ['#2fb3b0', '#a6ece4', '#1d6f7a'],
  gale: ['#dfe8f5', '#ffffff', '#8fa3c4'],
  ember: ['#e8742a', '#ffc58a', '#8a3a14'],
  spark: ['#f5d238', '#fff1a6', '#b08a10'],
  solar: ['#f2b632', '#ffe7a3', '#c26a14'],
  lunar: ['#5b5fae', '#9a9ee0', '#2a2d6a'],
};
const INK = '#14132a';

const star = (x, y, r, c) => `<path d="M${x} ${y - r}L${x + r * 0.3} ${y - r * 0.3}L${x + r} ${y}L${x + r * 0.3} ${y + r * 0.3}L${x} ${y + r}L${x - r * 0.3} ${y + r * 0.3}L${x - r} ${y}L${x - r * 0.3} ${y - r * 0.3}Z" fill="${c}"/>`;

// Body top is y=62 and the base is y=150; the face sits around x=80..112.
function body(c, light) {
  const t = 62, f = 150;
  return `<path d="M38 ${f} C34 ${t + 40} 62 ${t} 100 ${t} C138 ${t} 166 ${t + 40} 162 ${f} C154 ${f + 6} 146 ${f - 3} 136 ${f + 3} C126 ${f + 9} 118 ${f - 2} 108 ${f + 4} C96 ${f + 10} 88 ${f - 1} 76 ${f + 4} C64 ${f + 9} 52 ${f - 2} 38 ${f} Z" fill="${c}"/>` +
    `<path d="M46 ${f - 4} C48 ${f - 30} 70 ${f - 38} 100 ${f - 38} C130 ${f - 38} 152 ${f - 30} 154 ${f - 4} Z" fill="${light}" opacity=".55"/>` +
    `<ellipse cx="68" cy="${t + 26}" rx="14" ry="8" fill="#fff" opacity=".45" transform="rotate(-30 68 ${t + 26})"/><circle cx="84" cy="${t + 14}" r="3.5" fill="#fff" opacity=".55"/>`;
}

// Parts drawn behind the body.
const TAIL = {
  root: ([, l, d], o) => `<path d="M148 128 C182 128 188 96 170 90 C156 86 152 104 166 104" stroke="${d}" stroke-width="7" fill="none" stroke-linecap="round"/>` +
    (o === 1 ? `<ellipse cx="176" cy="112" rx="7" ry="4" fill="${l}" transform="rotate(-40 176 112)"/>` : `<circle cx="172" cy="94" r="9" fill="${l}" opacity=".9"/>`),
  stone: ([c, , d], o) => `<path d="M148 130 C166 128 172 120 174 110" stroke="${d}" stroke-width="9" fill="none" stroke-linecap="round"/>` +
    (o === 1 ? `<circle cx="176" cy="104" r="12" fill="${c}" stroke="${d}" stroke-width="3"/>` : `<polygon points="166,112 190,96 184,118" fill="${c}" stroke="${d}" stroke-width="3"/>`),
  tide: ([, l], o) => `<path d="M150 118 C176 108 186 126 170 134 C188 136 182 156 162 146 Z" fill="${l}" opacity="${o === 1 ? 0.7 : 0.95}"/>`,
  gale: ([, l, d], o) => `<path d="M150 124 C176 120 184 100 170 92 C160 88 156 100 166 104" stroke="${d}" stroke-width="4" fill="none" stroke-linecap="round"/>` +
    (o === 1 ? `<path d="M168 92 L190 80 L182 96 Z" fill="${l}"/>` : `<path d="M150 128 L192 116 L176 128 L192 138 Z" fill="${l}" stroke="${d}" stroke-width="2"/>`),
  ember: (_, o) => o === 1
    ? `<path d="M150 126 C182 122 188 90 174 70" stroke="#3b3438" stroke-width="9" fill="none" stroke-linecap="round"/><circle cx="174" cy="56" r="20" fill="#ffb347" opacity=".35"/><rect x="164" y="44" width="20" height="24" rx="6" fill="#ffcf5a" stroke="#5a3320" stroke-width="3"/>`
    : `<path d="M150 126 C176 124 180 104 168 92" stroke="#3b3438" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M168 92 C160 80 170 70 168 62 C180 72 182 84 168 92Z" fill="#ff6a1a"/>`,
  spark: (_, o) => `<polyline points="152,128 168,118 162,110 180,100 174,92 192,84" stroke="${o === 1 ? '#f5d238' : '#fff1a6'}" stroke-width="5" fill="none" stroke-linejoin="round" stroke-linecap="round"/>` +
    (o === 2 ? `<circle cx="192" cy="84" r="5" fill="#f5d238"/>` : ''),
  solar: ([, , d], o) => `<path d="M152 128 C170 132 178 120 176 110" stroke="${d}" stroke-width="7" fill="none" stroke-linecap="round"/>` +
    (o === 1 ? star(178, 104, 10, '#fff3c4') : `<circle cx="178" cy="104" r="9" fill="#ffcf5a"/><path d="M170 108 L150 96" stroke="#ffe7a3" stroke-width="4" stroke-linecap="round" opacity=".7"/>`),
  lunar: ([, l, d], o) => `<path d="M150 128 C176 128 186 110 178 96" stroke="${d}" stroke-width="7" fill="none" stroke-linecap="round"/>` +
    (o === 1 ? `<circle cx="178" cy="92" r="8" fill="${l}" opacity=".8"/>` : `<path d="M186 88 A12 12 0 1 1 170 104 A9 9 0 1 0 186 88 Z" fill="#e3e7f2"/>`),
};

// Back parts: wings go behind the body, the rest sit on top of it.
const BACK_BEHIND = {
  gale: ([, l]) => `<ellipse cx="52" cy="92" rx="22" ry="36" fill="${l}" opacity=".9" transform="rotate(-35 52 92)"/><ellipse cx="148" cy="92" rx="22" ry="36" fill="${l}" opacity=".9" transform="rotate(35 148 92)"/>`,
  lunar: ([c, l], o) => o === 1
    ? `<ellipse cx="52" cy="88" rx="34" ry="50" fill="${l}" opacity=".9" transform="rotate(-28 52 88)"/><ellipse cx="148" cy="88" rx="34" ry="50" fill="${l}" opacity=".9" transform="rotate(28 148 88)"/><circle cx="44" cy="76" r="10" fill="${c}"/><circle cx="156" cy="76" r="10" fill="${c}"/>`
    : '',
  spark: ([, l], o) => o === 2 ? `<ellipse cx="54" cy="88" rx="16" ry="30" fill="${l}" opacity=".6" transform="rotate(-30 54 88)"/><ellipse cx="146" cy="88" rx="16" ry="30" fill="${l}" opacity=".6" transform="rotate(30 146 88)"/>` : '',
  solar: (_, o) => o === 2 ? `<path d="M100 104 L40 60 L60 54 L100 96 L84 40 L100 36 L116 40 L100 96 L140 54 L160 60 Z" fill="#ffe28a" opacity=".85"/>` : '',
};
const BACK_FRONT = {
  root: (_, o) => o === 1
    ? `<rect x="128" y="86" width="16" height="12" rx="4" fill="#8a5a35"/><rect x="140" y="100" width="14" height="11" rx="4" fill="#7a4d2c"/><rect x="132" y="112" width="12" height="10" rx="4" fill="#8a5a35"/>`
    : `<path d="M128 112 C132 88 150 80 156 70 C156 92 146 108 128 112Z" fill="#3f8a35"/><path d="M132 108 L150 78" stroke="#b2e095" stroke-width="2"/>`,
  stone: ([, , d], o) => o === 1
    ? `<polygon points="120,90 140,74 156,96 146,112" fill="${d}" opacity=".9"/><polygon points="132,108 150,104 158,124" fill="${d}" opacity=".8"/>`
    : `<path d="M118 120 C118 88 160 84 160 120 Z" fill="#6b7488" stroke="${d}" stroke-width="3"/><path d="M130 100 L148 112 M140 92 L152 102" stroke="${d}" stroke-width="2"/>`,
  tide: ([, l, d], o) => o === 1
    ? `<path d="M118 76 C128 54 140 76 150 56 C158 76 152 92 140 96 C132 86 124 84 118 76 Z" fill="#3d8f4f"/>`
    : `<path d="M120 110 C120 84 156 84 156 110 Z" fill="${l}" stroke="${d}" stroke-width="2"/><circle cx="138" cy="100" r="5" fill="#fff"/>`,
  ember: (_, o) => o === 1
    ? `<path d="M118 82 C122 64 134 70 132 58 C144 68 146 82 140 94 C134 86 126 92 118 82Z" fill="#ff8a2b"/><path d="M134 98 C144 86 152 94 156 84 C162 98 158 110 150 114 C146 106 140 108 134 98Z" fill="#ff6a1a"/>`
    : `<path d="M120 96 L134 80 L146 96 L156 84 L160 112 L122 112 Z" fill="#3b3438"/><circle cx="140" cy="104" r="3" fill="#ff8a2b"/>`,
  spark: ([, , d], o) => o === 1
    ? `<path d="M118 112 C118 80 160 80 160 112 Z" fill="#4a3c12"/><path d="M139 82 L139 112" stroke="${d}" stroke-width="3"/><circle cx="128" cy="98" r="3" fill="#f5d238"/><circle cx="150" cy="98" r="3" fill="#f5d238"/>`
    : '',
  solar: (_, o) => o === 1 ? `<ellipse cx="100" cy="40" rx="30" ry="8" stroke="#fff2b0" stroke-width="5" fill="none"/>` : '',
  gale: () => '',
  lunar: ([, l], o) => o === 2 ? `<path d="M116 80 C150 76 162 110 150 132 C140 112 130 96 116 80Z" fill="${l}" opacity=".9"/>` : '',
};

const HORN = {
  root: (_, o) => o === 1
    ? `<path d="M56 86 C58 38 142 38 144 86 Z" fill="#d9643a"/><ellipse cx="100" cy="86" rx="46" ry="8" fill="#f2dcc0"/><circle cx="82" cy="60" r="6" fill="#fff4e6"/><circle cx="112" cy="54" r="8" fill="#fff4e6"/><circle cx="130" cy="72" r="5" fill="#fff4e6"/>`
    : `<path d="M96 64 L100 30 L106 64 Z" fill="#7a4d2c"/><path d="M100 48 L114 38" stroke="#7a4d2c" stroke-width="4" stroke-linecap="round"/><ellipse cx="116" cy="36" rx="6" ry="3" fill="#8fd16f"/>`,
  stone: (_, o) => o === 1
    ? `<polygon points="84,70 94,32 106,68" fill="#9b6fd6"/><polygon points="94,32 106,68 96,66" fill="#c3a3f0"/>`
    : `<polygon points="90,66 98,44 110,64" fill="#e8ecf7" stroke="#9aa6bd" stroke-width="2"/>`,
  tide: (_, o) => o === 1
    ? `<path d="M98 64 L98 38 M98 50 L86 36 M98 46 L110 32" stroke="#ff7f8a" stroke-width="6" fill="none" stroke-linecap="round"/>`
    : `<path d="M90 66 C90 50 98 36 104 34 C104 46 110 56 110 66 Z" fill="#f3e3d0" stroke="#c9a98a" stroke-width="2"/>`,
  gale: ([, , d], o) => o === 1
    ? `<path d="M96 64 C92 46 100 36 112 30 C108 42 110 54 106 64 Z" fill="${d}"/>`
    : `<path d="M100 64 C88 44 96 28 120 22 C108 36 112 50 108 64 Z" fill="#e8eef7" stroke="${d}" stroke-width="2"/>`,
  ember: (_, o) => o === 1
    ? `<path d="M98 66 C88 54 98 40 98 26 C112 40 112 56 98 66Z" fill="#ffb347"/><path d="M99 62 C94 54 99 46 99 40 C106 48 106 56 99 62Z" fill="#fff1a6"/>`
    : `<path d="M88 68 L80 40 L96 60 Z" fill="#5a3320"/><path d="M112 68 L120 40 L104 60 Z" fill="#5a3320"/>`,
  spark: (_, o) => o === 1
    ? `<path d="M88 66 L80 36" stroke="#3b3438" stroke-width="3"/><path d="M112 66 L120 36" stroke="#3b3438" stroke-width="3"/><circle cx="80" cy="34" r="5" fill="#fff1a6"/><circle cx="120" cy="34" r="5" fill="#fff1a6"/>`
    : `<polygon points="100,26 108,46 102,46 110,66 92,42 98,42" fill="#fff1a6" stroke="#b08a10" stroke-width="2"/>`,
  solar: (_, o) => o === 1
    ? `<polygon points="100,34 108,60 92,60" fill="#ffe28a"/><polygon points="70,46 86,64 74,70" fill="#ffe28a"/><polygon points="130,46 126,70 114,64" fill="#ffe28a"/>`
    : `<polygon points="100,30 112,62 88,62" fill="#ffffff" opacity=".85"/><polygon points="100,38 106,58 94,58" fill="#ffcf5a"/>`,
  lunar: (_, o) => o === 1
    ? `<path d="M100 74 C78 66 82 38 104 32 C90 44 92 62 110 70 Z" fill="#e3e7f2"/>`
    : `<path d="M98 66 L102 30 L106 66 Z" fill="#e3e7f2"/>`,
};

const CREST = {
  root: (_, o) => o === 1 ? `<path d="M64 104 C58 96 62 90 68 92 C70 98 68 102 64 104Z" fill="#3f8a35"/>` : `<ellipse cx="62" cy="100" rx="7" ry="3.5" fill="#3f8a35" transform="rotate(-30 62 100)"/><ellipse cx="138" cy="100" rx="7" ry="3.5" fill="#3f8a35" transform="rotate(30 138 100)"/>`,
  stone: () => `<polygon points="60,104 66,96 70,106" fill="#c8ced9"/><polygon points="134,106 140,96 144,104" fill="#c8ced9"/>`,
  tide: () => `<circle cx="62" cy="84" r="4" fill="#d9fffb" opacity=".8"/><circle cx="56" cy="74" r="2.5" fill="#d9fffb" opacity=".8"/>`,
  gale: () => `<path d="M60 96 C52 90 56 82 64 86" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  ember: () => `<circle cx="70" cy="132" r="2.5" fill="#ff8a2b"/><circle cx="126" cy="136" r="2" fill="#ff8a2b"/><circle cx="134" cy="128" r="1.5" fill="#ffcf5a"/>`,
  spark: () => `<path d="M62 100 L68 106 L64 106 L70 112" stroke="#b08a10" stroke-width="2" fill="none"/>`,
  solar: () => star(138, 100, 6, '#fff3c4') + star(64, 128, 5, '#fff3c4'),
  lunar: () => star(134, 104, 5, '#e3e7f2') + star(70, 132, 4, '#e3e7f2'),
};

const IRIS = { root: '#4a7a2a', stone: '#5b4a8a', tide: '#1d6f7a', gale: '#4f6f9e', ember: '#ffb347', spark: '#b08a10', solar: '#c26a14', lunar: '#2a2d6a' };
function eyes(cls, option) {
  const iris = IRIS[cls];
  const slit = cls === 'ember' || (cls === 'gale' && option === 1);
  const sleepy = cls === 'root' && option === 2;
  return [82, 112].map((x) => {
    const y = 112;
    if (sleepy) return `<path d="M${x - 8} ${y} Q${x} ${y + 7} ${x + 8} ${y}" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    const pupil = slit ? `<ellipse cx="${x + 2}" cy="${y + 1}" rx="1.8" ry="5" fill="#1a1012"/>` : `<circle cx="${x + 2}" cy="${y + 1}" r="3.2" fill="${INK}"/>`;
    const sparkle = cls === 'lunar' && option === 2 ? star(x + 3, y - 2, 3, '#fff') : `<circle cx="${x + 4}" cy="${y - 2}" r="2" fill="#fff"/>`;
    return `<circle cx="${x}" cy="${y}" r="10" fill="#fff"/><circle cx="${x + 2}" cy="${y + 1}" r="6" fill="${iris}"/>${pupil}${sparkle}`;
  }).join('');
}

const MAW = {
  root: (_, o) => o === 1 ? `<path d="M90 130 Q97 137 104 130" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>` : `<path d="M88 129 Q97 140 106 129 Z" fill="${INK}"/>`,
  stone: () => `<path d="M86 130 L108 130 L104 136 L90 136 Z" fill="${INK}"/><rect x="90" y="130" width="4" height="4" fill="#fff"/><rect x="100" y="130" width="4" height="4" fill="#fff"/>`,
  tide: (_, o) => o === 1 ? `<circle cx="96" cy="132" r="5" fill="${INK}"/>` : `<path d="M86 130 Q97 138 108 130" stroke="${INK}" stroke-width="3" fill="none"/><path d="M92 131 L94 135 L96 132" fill="#fff"/>`,
  gale: (_, o) => `<polygon points="90,128 104,128 97,${o === 1 ? 138 : 136}" fill="#f5b041" stroke="#b07a1a" stroke-width="1.5"/>`,
  ember: () => `<path d="M88 128 L93 132 L98 128 L103 132 L108 128" stroke="#f3eee6" stroke-width="2.5" fill="none" stroke-linejoin="round"/>`,
  spark: () => `<path d="M88 130 Q97 136 106 130" stroke="${INK}" stroke-width="3" fill="none"/><path d="M90 130 L88 136 M104 130 L106 136" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>`,
  solar: () => `<path d="M90 128 Q97 135 104 128" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/><ellipse cx="70" cy="122" rx="7" ry="4" fill="#ff9a6a" opacity=".6"/><ellipse cx="126" cy="122" rx="7" ry="4" fill="#ff9a6a" opacity=".6"/>`,
  lunar: (_, o) => o === 1 ? `<path d="M92 132 Q98 128 104 132" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>` : `<path d="M88 129 Q97 136 106 129" stroke="${INK}" stroke-width="3" fill="none"/><path d="M92 130 L94 135 L96 131 M100 131 L102 135 L104 130" fill="#fff"/>`,
};

const option = (id) => Number(id.split('-').pop());

// Returns the inner SVG markup for a Cosmi in a 200x170 box, facing right.
export function cosmiLayers(cosmi) {
  const shown = Object.fromEntries(SLOTS.map((slot) => {
    const part = getPart(cosmi.genes[slot].d);
    return [slot, { cls: part.class, o: option(part.id) }];
  }));
  const pal = (slot) => PALETTE[shown[slot].cls];
  const [c, light] = PALETTE[cosmi.body];
  const layer = (table, slot) => (table[shown[slot].cls] ? table[shown[slot].cls](pal(slot), shown[slot].o) : '');
  return `<ellipse cx="100" cy="160" rx="52" ry="7" fill="#000" opacity=".35"/>` +
    layer(TAIL, 'tail') + layer(BACK_BEHIND, 'back') +
    body(c, light) +
    layer(BACK_FRONT, 'back') + layer(HORN, 'horn') + layer(CREST, 'crest') +
    eyes(shown.eyes.cls, shown.eyes.o) + layer(MAW, 'maw');
}

export function cosmiSvg(cosmi, { flip = false, label = cosmi.name } = {}) {
  const inner = cosmiLayers(cosmi);
  return `<svg class="cosmi-art" viewBox="0 10 200 160" role="img" aria-label="${esc(label)}">${flip ? `<g transform="translate(200 0) scale(-1 1)">${inner}</g>` : inner}</svg>`;
}

// Close-up art for a card: the part that gives the card, drawn on the Cosmi that owns it.
// The view is cropped around the part's slot.
const CROP = { horn: '30 14 140 76', back: '6 28 192 112', tail: '96 32 104 128', maw: '52 98 96 46' };

export function partArt(partId, bodyClass) {
  const part = getPart(partId);
  const o = option(part.id);
  const pal = PALETTE[part.class];
  const [c, light] = PALETTE[bodyClass];
  const draw = (table) => (table[part.class] ? table[part.class](pal, o) : '');
  let inner;
  switch (part.slot) {
    case 'horn': inner = body(c, light) + draw(HORN) + eyes(bodyClass, 1); break;
    case 'back': inner = draw(BACK_BEHIND) + body(c, light) + draw(BACK_FRONT); break;
    case 'tail': inner = draw(TAIL) + body(c, light); break;
    case 'maw': inner = body(c, light) + eyes(bodyClass, 1) + draw(MAW); break;
    default: inner = body(c, light);
  }
  return `<svg class="part-art" viewBox="${CROP[part.slot] || '0 10 200 160'}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${inner}</svg>`;
}
