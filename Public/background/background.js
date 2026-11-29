/* MID VANILLA — ONE background and dashboard appearance editor.
   Image is stored in IndexedDB; transparency preferences use localStorage.
   Migrates settings from the original background uploader. */
(() => {
  'use strict';
  const DB_NAME = 'MidVanillaBackgrounds', STORE = 'settings', IMAGE_KEY = 'dashboardBackground';
  const APPEARANCE_KEY = 'midVanillaAppearanceV1';
  const DEFAULTS = { cards: 97, accents: 88, overlay: 30 };
  const MAX_SIZE = 8 * 1024 * 1024;
  const ALLOWED = new Set(['image/png', 'image/jpeg', 'image/webp']);
  const $ = id => document.getElementById(id);
  const preview = $('backgroundPreview'), fileInput = $('backgroundFile'), status = $('backgroundStatus');
  const ranges = { cards: $('cardRange'), accents: $('accentRange'), overlay: $('overlayRange') };
  const outputs = { cards: $('cardValue'), accents: $('accentValue'), overlay: $('overlayValue') };
  let savedBlob = null, selectedFile = null, previewURL = null, showOriginal = false;
  const clamp = (value, fallback) => Number.isFinite(Number(value))
    ? Math.max(0, Math.min(100, Number(value))) : fallback;
  function readAppearance() {
    try {
      const data = JSON.parse(localStorage.getItem(APPEARANCE_KEY) || 'null');
      return data && typeof data === 'object' ? data : null;
    } catch (e) { console.warn('Appearance settings unavailable', e); return null; }
  }
  function openDB() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE);
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }
  async function readImage() {
    const db = await openDB();
    try {
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, 'readonly');
        const req = tx.objectStore(STORE).get(IMAGE_KEY);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
    } finally { db.close(); }
  }
  async function writeImage(record) {
    const db = await openDB();
    try {
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, 'readwrite');
        if (record) tx.objectStore(STORE).put(record, IMAGE_KEY);
        else tx.objectStore(STORE).delete(IMAGE_KEY);
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error || new Error('Transaction aborted'));
      });
    } finally { db.close(); }
  }
  function currentSettings() {
    return Object.fromEntries(Object.entries(ranges).map(([key, input]) =>
      [key, clamp(input.value, DEFAULTS[key])]
    ));
  }
  function setSettings(values) {
    for (const key of Object.keys(ranges)) ranges[key].value = clamp(values?.[key], DEFAULTS[key]);
    renderPreview();
  }
  function renderPreview() {
    const settings = currentSettings();
    for (const key of Object.keys(outputs)) outputs[key].textContent = `${settings[key]}%`;
    if (previewURL) URL.revokeObjectURL(previewURL);
    const image = showOriginal ? null : (selectedFile || savedBlob);
    previewURL = image ? URL.createObjectURL(image) : null;
    const tint = settings.overlay / 100;
    const gradient = `linear-gradient(rgba(255,248,235,${tint}),rgba(255,248,235,${tint}))`;
    preview.style.backgroundImage = `${gradient}, url("${previewURL || '/images/vanilla-background.PNG'}")`;
    preview.style.setProperty('--preview-card-alpha', String(settings.cards / 100));
    preview.style.setProperty('--preview-accent-alpha', String(settings.accents / 100));
  }
  fileInput.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    if (!ALLOWED.has(file.type) || file.size > MAX_SIZE) {
      status.textContent = 'Choose a JPG, PNG, or WebP image smaller than 8 MB.';
      fileInput.value = '';
      return;
    }
    selectedFile = file; showOriginal = false;
    renderPreview();
    status.textContent = 'Unsaved changes — preview your new world, then save.';
  });
  Object.values(ranges).forEach(input => input.addEventListener('input', () => {
    renderPreview(); status.textContent = 'Unsaved changes';
  }));
  $('resetBackground').addEventListener('click', () => {
    selectedFile = null; fileInput.value = ''; showOriginal = true;
    renderPreview(); status.textContent = 'Original wallpaper selected. Save to apply it.';
  });
  $('resetAppearance').addEventListener('click', () => {
    setSettings(DEFAULTS); status.textContent = 'Default transparency selected. Save to apply it.';
  });
  $('saveBackground').addEventListener('click', async () => {
    const button = $('saveBackground'); button.disabled = true;
    try {
      const appearance = currentSettings();
      // Keep the original IndexedDB key/record shape for backward compatibility.
      if (showOriginal) await writeImage(null);
      else if (selectedFile || savedBlob) {
        await writeImage({ image: selectedFile || savedBlob, overlay: appearance.overlay });
      }
      localStorage.setItem(APPEARANCE_KEY, JSON.stringify(appearance));
      if (showOriginal) savedBlob = null;
      else if (selectedFile) savedBlob = selectedFile;
      selectedFile = null; showOriginal = false; fileInput.value = '';
      status.textContent = 'Your world is saved on this device! ♡';
      renderPreview();
    } catch (error) {
      console.error('Unable to save background settings:', error);
      status.textContent = 'Could not save everything. Check browser storage settings and retry.';
    } finally { button.disabled = false; }
  });
  (async () => {
    let prior = null;
    try {
      prior = await readImage();
      if (prior?.image instanceof Blob) savedBlob = prior.image;
    } catch (e) { console.warn('Saved wallpaper unavailable', e); }
    const appearance = readAppearance();
    setSettings(appearance || { ...DEFAULTS, overlay: prior?.overlay ?? DEFAULTS.overlay });
  })();
  window.addEventListener('pagehide', () => { if (previewURL) URL.revokeObjectURL(previewURL); });
})();
