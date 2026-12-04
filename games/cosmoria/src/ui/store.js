// The player's saved profile, shared by every screen.
// Saves go to the app's local storage (inside the app's own data folder on the desktop).
// The rest of the game only calls getProfile / update, so this can later move to a save file,
// Steam Cloud or a server without touching the screens.

import { newProfile, upgradeProfile } from '../engine/profile.js';

const KEY = 'cosmoria.profile';
const BACKUP = 'cosmoria.profile.backup';
const listeners = new Set();

function read(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function write(profile) {
  try {
    const previous = localStorage.getItem(KEY);
    if (previous) localStorage.setItem(BACKUP, previous);
    localStorage.setItem(KEY, JSON.stringify(profile));
  } catch {
    // Storage can be full or blocked (private windows). The game keeps running from memory.
  }
}

let profile = upgradeProfile(read(KEY) || read(BACKUP) || newProfile());

export const getProfile = () => profile;

// Applies a change (a function from old profile to new) and saves it.
export function update(change) {
  const next = change(profile);
  if (!next || next === profile) return profile;
  profile = next;
  write(profile);
  for (const fn of listeners) fn(profile);
  return profile;
}

export function onChange(fn) {
  listeners.add(fn);
}

export function resetProfile() {
  return update(() => newProfile());
}

// Switches to a tab by name, the same as clicking it.
export function showTab(name) {
  const tab = document.querySelector(`.tab[data-tab="${name}"]`);
  if (tab) tab.click();
}
