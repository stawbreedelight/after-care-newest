/* MID VANILLA — saved wallpaper loader, compatible with original IndexedDB data. */
(() => {
  'use strict';
  let imageURL = null;
  const open = () => new Promise((resolve,reject) => {
    const request = indexedDB.open('MidVanillaBackgrounds',1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains('settings')) request.result.createObjectStore('settings');
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  async function apply() {
    try {
      const db = await open();
      const saved = await new Promise((resolve,reject) => {
        const tx = db.transaction('settings','readonly');
        const request = tx.objectStore('settings').get('dashboardBackground');
        request.onsuccess = () => resolve(request.result || null);
        request.onerror = () => reject(request.error);
      });
      db.close();
      if (imageURL) { URL.revokeObjectURL(imageURL); imageURL = null; }
      if (saved?.image instanceof Blob) {
        imageURL = URL.createObjectURL(saved.image);
        document.documentElement.style.setProperty('--custom-dashboard-image', `url("${imageURL}")`);
        document.documentElement.classList.add('has-custom-dashboard-background');
      } else {
        document.documentElement.classList.remove('has-custom-dashboard-background');
        document.documentElement.style.removeProperty('--custom-dashboard-image');
      }
    } catch (error) { console.warn('Saved wallpaper unavailable', error); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', apply);
  else apply();
  window.addEventListener('pagehide', () => { if (imageURL) URL.revokeObjectURL(imageURL); });
})();
