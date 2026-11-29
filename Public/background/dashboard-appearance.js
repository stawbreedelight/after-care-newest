/* MID VANILLA — saved dashboard transparency preferences.
   Independent of the existing wallpaper upload/storage script. */
(() => {
  const KEY = 'midVanillaAppearanceV1';
  const defaults = { cards: 97, accents: 88, overlay: 30 };
  const clamp = (v, fallback) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : fallback;
  };
  try {
    const stored = JSON.parse(localStorage.getItem(KEY) || 'null');
    const settings = { ...defaults, ...(stored && typeof stored === 'object' ? stored : {}) };
    const root = document.documentElement;
    root.style.setProperty('--mv-card-alpha', String(clamp(settings.cards, defaults.cards) / 100));
    root.style.setProperty('--mv-accent-alpha', String(clamp(settings.accents, defaults.accents) / 100));
    root.style.setProperty('--mv-page-tint', String(clamp(settings.overlay, defaults.overlay) / 100));
  } catch (error) {
    console.warn('Mid Vanilla appearance preferences unavailable', error);
  }
})();
