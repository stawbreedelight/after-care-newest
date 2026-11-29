/* Additional transparency controls for the EXISTING /background/ page.
   Append one script tag after its current background.js script.
   Does not alter the existing photo uploader or its storage key. */
(() => {
  'use strict';
  const KEY = 'midVanillaAppearanceV1';
  const defaults = { cards: 97, accents: 88, overlay: 30 };
  const clamp = (n, fallback) => Number.isFinite(Number(n)) ? Math.max(0, Math.min(100, Number(n))) : fallback;
  const read = () => {
    try { return { ...defaults, ...(JSON.parse(localStorage.getItem(KEY) || '{}')) }; }
    catch { return { ...defaults }; }
  };
  function init() {
    if (document.getElementById('mvAppearanceSettings')) return;
    const section = document.createElement('section');
    section.id = 'mvAppearanceSettings';
    section.setAttribute('aria-label', 'Dashboard transparency');
    section.innerHTML = `
      <div class="mv-appearance-content">
        <div class="mv-appearance-controls">
          <p class="mv-kicker">MID VANILLA · MAKE IT YOURS</p>
          <h2>Let your background shine ✦</h2>
          <p>Choose how much of your picture shows through the floating cards and their coloured details.</p>
          <label for="mvCards">Floating cards <output id="mvCardsValue">97%</output></label>
          <input id="mvCards" type="range" min="0" max="100" step="1" value="97">
          <p class="mv-help">100% is solid cream · 0% is fully transparent.</p>
          <label for="mvAccents">Coloured sections <output id="mvAccentsValue">88%</output></label>
          <input id="mvAccents" type="range" min="0" max="100" step="1" value="88">
          <p class="mv-help">Controls the peach, pistachio, blueberry and lavender accents.</p>
          <label for="mvOverlay">Cream tint over the background <output id="mvOverlayValue">30%</output></label>
          <input id="mvOverlay" type="range" min="0" max="100" step="1" value="30">
          <p class="mv-help">Higher values soften busy background pictures.</p>
          <div class="mv-buttons"><button type="button" id="mvSave">Save transparency</button><button type="button" id="mvReset">Restore defaults</button></div>
          <p id="mvAppearanceMessage" role="status" aria-live="polite"></p>
        </div>
        <div class="mv-preview-shell">
          <h3>Live preview</h3>
          <div class="mv-preview-background" id="mvPreviewBackground">
            <div class="mv-preview-tint" id="mvPreviewTint"></div>
            <div class="mv-preview-cards">
              <div class="mv-mini-card"><b>Our Relationship</b><div class="mv-mini-accent mv-green">The New Adventurers</div><p>♡ Together</p></div>
              <div class="mv-mini-card"><b>Favourite Games</b><div class="mv-mini-accent mv-peach">Pillow Talk</div><div class="mv-mini-accent mv-blue">Date Planner</div></div>
            </div>
          </div>
          <p class="mv-help">The preview uses a decorative sample background. Your uploaded image remains unchanged.</p>
        </div>
      </div>`;
    const style = document.createElement('style');
    style.textContent = `
      #mvAppearanceSettings{width:min(1200px,94%);margin:30px auto 65px;padding:24px;border:1px solid #e3d2da;border-radius:24px;background:rgba(255,253,247,.97);color:#654b60;box-shadow:0 12px 28px #6e4d4d16;font-family:ui-rounded,'Trebuchet MS',system-ui,sans-serif}
      #mvAppearanceSettings *{box-sizing:border-box}
      .mv-appearance-content{display:grid;grid-template-columns:1fr 1fr;gap:28px;align-items:start}
      #mvAppearanceSettings h2{font-family:Georgia,serif;font-size:clamp(1.45rem,3vw,2rem);color:#864c67;margin:7px 0 12px}
      #mvAppearanceSettings h3{font-family:Georgia,serif;font-size:1.2rem;margin:0 0 10px}
      .mv-kicker{font-size:.72rem;letter-spacing:.13em;color:#83956f;font-weight:800;margin:0}
      #mvAppearanceSettings label{display:flex;justify-content:space-between;gap:12px;font-weight:750;margin-top:20px}
      #mvAppearanceSettings input[type=range]{width:100%;margin:9px 0;accent-color:#87a36a;cursor:pointer}
      #mvAppearanceSettings output{font-variant-numeric:tabular-nums}
      .mv-help{font-size:.82rem;color:#806e7a;line-height:1.55;margin:4px 0 12px}
      .mv-buttons{display:flex;gap:10px;flex-wrap:wrap;margin:25px 0 5px}
      .mv-buttons button{padding:12px 18px;border-radius:15px;border:1px solid #b992a9;cursor:pointer;font:inherit;font-weight:700}
      #mvSave{background:#b27f99;color:white}#mvReset{background:#fff8f3;color:#78546b}
      .mv-preview-background{position:relative;min-height:260px;overflow:hidden;border-radius:20px;border:1px solid #e7d6dc;background:radial-gradient(circle at 30% 30%,#f4b3d2,transparent 45%),linear-gradient(135deg,#decaed,#f4e4b6 60%,#b4d0c1)}
      .mv-preview-tint{position:absolute;inset:0;pointer-events:none}
      .mv-preview-cards{position:relative;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;padding:18px;min-height:260px;align-items:center}
      .mv-mini-card{min-width:0;border:1px solid #ddc8dd;border-radius:16px;padding:16px 10px;text-align:center;font-size:.8rem;color:#654b60}
      .mv-mini-accent{padding:10px 4px;border-radius:16px;margin-top:13px;font-size:.73rem;font-weight:700}
      #mvAppearanceMessage{min-height:1.5em;color:#567657}
      @media(max-width:700px){.mv-appearance-content{grid-template-columns:1fr}.mv-preview-cards{min-height:220px}.mv-preview-background{min-height:220px}}
    `;
    document.head.appendChild(style);
    // Put below existing editor rather than inside it, leaving its controls untouched.
    (document.querySelector('main') || document.body).appendChild(section);
    let settings = read();
    const inputs = { cards: section.querySelector('#mvCards'), accents: section.querySelector('#mvAccents'), overlay: section.querySelector('#mvOverlay') };
    function update() {
      const c = Number(inputs.cards.value) / 100;
      const a = Number(inputs.accents.value) / 100;
      const o = Number(inputs.overlay.value) / 100;
      for (const [key, field] of Object.entries(inputs)) section.querySelector(`#mv${key[0].toUpperCase()+key.slice(1)}Value`).textContent = `${field.value}%`;
      section.querySelector('#mvPreviewTint').style.background = `rgba(255,248,235,${o})`;
      section.querySelectorAll('.mv-mini-card').forEach(card => card.style.background = `rgba(255,253,247,${c})`);
      section.querySelector('.mv-green').style.background = `rgba(185,201,139,${a})`;
      section.querySelector('.mv-peach').style.background = `rgba(244,182,154,${a})`;
      section.querySelector('.mv-blue').style.background = `rgba(135,158,212,${a})`;
    }
    function setValues(values) { for (const key of Object.keys(inputs)) inputs[key].value = clamp(values[key],defaults[key]); update(); }
    Object.values(inputs).forEach(input => input.addEventListener('input', () => { update(); section.querySelector('#mvAppearanceMessage').textContent = 'Unsaved changes'; }));
    section.querySelector('#mvSave').addEventListener('click', () => {
      const next = Object.fromEntries(Object.entries(inputs).map(([key, field]) => [key, Number(field.value)]));
      try { localStorage.setItem(KEY, JSON.stringify(next)); section.querySelector('#mvAppearanceMessage').textContent = 'Transparency preferences saved on this device ♡'; }
      catch { section.querySelector('#mvAppearanceMessage').textContent = 'Unable to save; check browser storage settings.'; }
    });
    section.querySelector('#mvReset').addEventListener('click', () => {
      setValues(defaults);
      try { localStorage.setItem(KEY, JSON.stringify(defaults)); section.querySelector('#mvAppearanceMessage').textContent = 'Default transparency restored ♡'; }
      catch { section.querySelector('#mvAppearanceMessage').textContent = 'Unable to save; check browser storage settings.'; }
    });
    setValues(settings);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
