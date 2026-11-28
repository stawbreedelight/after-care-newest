/* MID VANILLA BACKGROUND CUSTOMIZER — saves image locally in IndexedDB */
(() => {
  'use strict';
  const DB_NAME = 'MidVanillaBackgrounds';
  const STORE = 'settings';
  const IMAGE_KEY = 'dashboardBackground';
  const MAX_SIZE = 8 * 1024 * 1024;
  const ALLOWED = new Set(['image/png', 'image/jpeg', 'image/webp']);
  const el = id => document.getElementById(id);
  const preview = el('backgroundPreview');
  const fileInput = el('backgroundFile');
  const range = el('overlayRange');
  const rangeValue = el('overlayValue');
  const status = el('backgroundStatus');
  let chosenFile = null;
  let previewURL = null;
  let savedBlob = null;
  let savedOverlay = 30;
  let isReset = false;

  function openDB() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(STORE)) {
          req.result.createObjectStore(STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  async function readSettings() {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly');
      const req = tx.objectStore(STORE).get(IMAGE_KEY);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => db.close();
    });
  }
  async function writeSettings(settings) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(settings, IMAGE_KEY);
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => { db.close(); reject(tx.error); };
    });
  }
  async function removeSettings() {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).delete(IMAGE_KEY);
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => { db.close(); reject(tx.error); };
    });
  }
  function showPreview(blob, overlay) {
    if (previewURL) URL.revokeObjectURL(previewURL);
    previewURL = blob ? URL.createObjectURL(blob) : null;
    const gradient = `linear-gradient(rgba(255,248,235,${overlay/100}),rgba(255,248,235,${overlay/100}))`;
    preview.style.backgroundImage = `${gradient},url("${previewURL || '/images/vanilla-background.PNG'}")`;
  }
  function refreshOverlay() {
    const overlay = Number(range.value);
    rangeValue.textContent = `${overlay}%`;
    showPreview(isReset ? null : (chosenFile || savedBlob), overlay);
  }
  fileInput.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    if (!ALLOWED.has(file.type)) {
      status.textContent = 'Please choose a JPG, PNG, or WebP image.';
      fileInput.value = '';
      return;
    }
    if (file.size > MAX_SIZE) {
      status.textContent = 'That image is over 8 MB. Choose a smaller image.';
      fileInput.value = '';
      return;
    }
    chosenFile = file;
    isReset = false;
    status.textContent = 'Preview ready — tap Save background to keep it.';
    refreshOverlay();
  });
  range.addEventListener('input', () => {
    status.textContent = 'Unsaved changes';
    refreshOverlay();
  });
  el('saveBackground').addEventListener('click', async () => {
    try {
      if (isReset) {
        await removeSettings();
        savedBlob = null;
        chosenFile = null;
        isReset = false;
        status.textContent = 'Original background restored on this device.';
      } else {
        const blob = chosenFile || savedBlob;
        if (!blob) {
          status.textContent = 'Choose an image first, or keep the original background.';
          return;
        }
        await writeSettings({image: blob, overlay: Number(range.value)});
        savedBlob = blob;
        chosenFile = null;
        status.textContent = 'Background saved! Open the dashboard to see it.';
      }
    } catch (error) {
      console.error('Background save failed:', error);
      status.textContent = 'Could not save. Check browser storage settings.';
    }
  });
  el('resetBackground').addEventListener('click', () => {
    chosenFile = null;
    fileInput.value = '';
    isReset = true;
    range.value = 30;
    refreshOverlay();
    status.textContent = 'Original background previewed. Tap Save background to confirm.';
  });
  (async () => {
    try {
      const saved = await readSettings();
      if (saved?.image instanceof Blob) {
        savedBlob = saved.image;
        savedOverlay = Number.isFinite(Number(saved.overlay)) ? Math.max(0, Math.min(80, Number(saved.overlay))) : 30;
        range.value = savedOverlay;
      }
    } catch (error) {
      console.warn('Saved background unavailable:', error);
    }
    refreshOverlay();
  })();
  window.addEventListener('pagehide', () => { if (previewURL) URL.revokeObjectURL(previewURL); });
})();
