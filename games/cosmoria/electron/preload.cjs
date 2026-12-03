// The only bridge between the game page and the computer. It stays tiny on purpose.
// Milestone 4 adds save files here; the Steam bridge would also live here later.
const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('cosmoriaApp', {
  isDesktop: true,
  platform: process.platform,
  versions: { electron: process.versions.electron, chrome: process.versions.chrome },
});
