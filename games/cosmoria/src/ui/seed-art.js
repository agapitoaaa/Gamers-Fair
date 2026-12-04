// Star-seed art: a glowing egg in the class color with a small class symbol.

import { CLASSES } from '../data/classes.js';

const GLYPH = {
  root: '<path d="M0 10 C-12 2 -10 -12 0 -14 C10 -12 12 2 0 10 Z M0 10 L0 -10" stroke="#14132a" stroke-width="2" fill="#fff" fill-opacity=".85"/>',
  stone: '<polygon points="-11,6 -6,-10 7,-12 12,2 3,11" fill="#fff" fill-opacity=".85" stroke="#14132a" stroke-width="2"/>',
  tide: '<path d="M0 -14 C8 -3 11 2 11 6 A11 11 0 0 1 -11 6 C-11 2 -8 -3 0 -14 Z" fill="#fff" fill-opacity=".85" stroke="#14132a" stroke-width="2"/>',
  gale: '<path d="M-12 8 C-4 -4 4 -10 12 -12 C8 -2 2 6 -12 8 Z M-6 4 L6 -6" fill="#fff" fill-opacity=".85" stroke="#14132a" stroke-width="2"/>',
  ember: '<path d="M0 12 C-10 10 -10 -2 -3 -8 C-3 -2 0 -1 2 -14 C10 -6 12 8 0 12 Z" fill="#fff" fill-opacity=".85" stroke="#14132a" stroke-width="2"/>',
  spark: '<polygon points="3,-14 -8,2 -1,2 -4,14 8,-3 1,-3" fill="#fff" fill-opacity=".9" stroke="#14132a" stroke-width="2" stroke-linejoin="round"/>',
  solar: '<circle r="6" fill="#fff" fill-opacity=".9" stroke="#14132a" stroke-width="2"/><path d="M0 -13 V-9 M0 9 V13 M-13 0 H-9 M9 0 H13 M-9 -9 L-7 -7 M7 7 L9 9 M9 -9 L7 -7 M-7 7 L-9 9" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>',
  lunar: '<path d="M4 -12 A12 12 0 1 0 10 8 A9 9 0 1 1 4 -12 Z" fill="#fff" fill-opacity=".9" stroke="#14132a" stroke-width="2"/>',
};

export function seedSvg(cls, { cracked = false } = {}) {
  const c = CLASSES[cls].color;
  const crack = cracked ? '<path d="M28 58 L38 50 L44 60 L52 48 L58 58 L66 50 L72 58" stroke="#14132a" stroke-width="3" fill="none" stroke-linejoin="round"/>' : '';
  return `<svg class="seed-art" viewBox="0 0 100 120" aria-hidden="true">
    <ellipse cx="50" cy="112" rx="30" ry="5" fill="#000" opacity=".35"/>
    <circle cx="50" cy="62" r="46" fill="${c}" opacity=".18"/>
    <path d="M50 8 C76 8 88 46 88 70 C88 96 70 110 50 110 C30 110 12 96 12 70 C12 46 24 8 50 8 Z" fill="${c}"/>
    <path d="M50 14 C70 16 80 46 80 66 C80 70 70 60 50 60 C32 60 22 70 20 66 C20 46 30 16 50 14 Z" fill="#fff" opacity=".22"/>
    <ellipse cx="34" cy="38" rx="7" ry="12" fill="#fff" opacity=".5" transform="rotate(25 34 38)"/>
    <circle cx="64" cy="30" r="2" fill="#fff"/><circle cx="72" cy="80" r="2.5" fill="#fff" opacity=".8"/><circle cx="28" cy="88" r="1.8" fill="#fff" opacity=".8"/>
    <g transform="translate(50 76)">${GLYPH[cls]}</g>
    ${crack}
  </svg>`;
}

// A Seedpod from the nest: half one parent's color, half the other's, with a star where they meet.
export function podSvg(clsA, clsB, { empty = false } = {}) {
  const a = empty ? '#3a3d78' : CLASSES[clsA].color;
  const b = empty ? '#3a3d78' : CLASSES[clsB].color;
  const id = `pod-${clsA}-${clsB}-${empty ? 'e' : 'f'}`;
  return `<svg class="seed-art pod-art" viewBox="0 0 100 120" aria-hidden="true">
    <defs><linearGradient id="${id}" x1="0" x2="1" y1="0" y2="0"><stop offset=".46" stop-color="${a}"/><stop offset=".54" stop-color="${b}"/></linearGradient></defs>
    <ellipse cx="50" cy="112" rx="30" ry="5" fill="#000" opacity=".35"/>
    <circle cx="50" cy="62" r="46" fill="${b}" opacity="${empty ? 0.08 : 0.16}"/>
    <path d="M50 8 C76 8 88 46 88 70 C88 96 70 110 50 110 C30 110 12 96 12 70 C12 46 24 8 50 8 Z" fill="url(#${id})"${empty ? ' stroke="#6c70b8" stroke-width="2" stroke-dasharray="6 5"' : ''}/>
    <path d="M50 14 C70 16 80 46 80 66 C80 70 70 60 50 60 C32 60 22 70 20 66 C20 46 30 16 50 14 Z" fill="#fff" opacity=".2"/>
    <ellipse cx="34" cy="38" rx="7" ry="12" fill="#fff" opacity="${empty ? 0.12 : 0.45}" transform="rotate(25 34 38)"/>
    <polygon points="50,62 54,72 65,73 56,80 59,91 50,85 41,91 44,80 35,73 46,72" fill="#fff" opacity="${empty ? 0.25 : 0.9}" stroke="#14132a" stroke-width="2" stroke-linejoin="round"/>
  </svg>`;
}
