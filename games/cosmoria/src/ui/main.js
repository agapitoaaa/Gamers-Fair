// Entry point: tab switching, then each screen sets itself up.
import './shop-screen.js';
import './team-screen.js';
import './nest-screen.js';
import './battle-screen.js';
import './story-screen.js';
import { getProfile, onChange } from './store.js';
import './lab.js';

for (const tab of document.querySelectorAll('.tab')) {
  tab.addEventListener('click', () => {
    for (const t of document.querySelectorAll('.tab')) t.setAttribute('aria-selected', String(t === tab));
    for (const p of document.querySelectorAll('.panel')) p.hidden = p.id !== tab.dataset.tab;
  });
}

const showDew = () => { document.getElementById('dewTop').textContent = getProfile().dew; };
onChange(showDew);
showDew();

// A brand-new Warden starts in the shop to hatch their first team; everyone else opens on the story map.
document.querySelector(`.tab[data-tab="${getProfile().collection.length === 0 ? 'shop' : 'story'}"]`).click();

// Full-screen button (F11 and Alt+Enter also work in the desktop app).
const fullBtn = document.getElementById('fullBtn');
if (!document.documentElement.requestFullscreen) fullBtn.hidden = true;
const paintFull = () => {
  const on = !!document.fullscreenElement;
  fullBtn.classList.toggle('on', on);
  fullBtn.setAttribute('aria-pressed', String(on));
  fullBtn.title = on ? 'Leave full screen' : 'Full screen (F11)';
};
fullBtn.addEventListener('click', () => {
  const req = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
  if (req && req.catch) req.catch(() => {});
});
document.addEventListener('fullscreenchange', paintFull);
paintFull();
