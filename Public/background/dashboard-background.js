/* Include this script on the Mid Vanilla dashboard (same origin). */
(() => {
  'use strict';
  const DB_NAME = 'MidVanillaBackgrounds';
  const STORE = 'settings';
  const KEY = 'dashboardBackground';
  let backgroundURL = null;
  function getSaved() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE);
      };
      req.onerror = () => reject(req.error);
      req.onsuccess = () => {
        const db = req.result;
        const tx = db.transaction(STORE, 'readonly');
        const get = tx.objectStore(STORE).get(KEY);
        get.onsuccess = () => resolve(get.result || null);
        get.onerror = () => reject(get.error);
        tx.oncomplete = () => db.close();
      };
    });
  }
  async function apply() {
    try {
      const saved = await getSaved();
      if (!saved || !(saved.image instanceof Blob)) return;
      if (backgroundURL) URL.revokeObjectURL(backgroundURL);
      backgroundURL = URL.createObjectURL(saved.image);
      const opacity = Number.isFinite(Number(saved.overlay)) ? Math.max(0,Math.min(80,Number(saved.overlay)))/100 : .3;
      const gradient = `linear-gradient(rgba(255,248,235,${opacity}),rgba(255,248,235,${opacity}))`;
      // Use a CSS variable rather than overriding other dashboard declarations.
      document.documentElement.style.setProperty('--custom-dashboard-background', `${gradient},url("${backgroundURL}")`);
      document.documentElement.classList.add('has-custom-dashboard-background');
    } catch (error) {
      console.warn('Could not load custom background:', error);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', apply);
  else apply();
  window.addEventListener('pagehide', () => { if (backgroundURL) URL.revokeObjectURL(backgroundURL); });
})();
