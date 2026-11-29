MID VANILLA — FLOATING NAVIGATION + DASHBOARD TRANSPARENCY

FILES INCLUDED
- index.html
- dashboard-v2.css
- dashboard-v2.app.js
- background/dashboard-appearance.js
- background/appearance-controls.js

INSTALL IN TWO PARTS

PART A: DASHBOARD
1. Back up your currently working dashboard HTML, CSS, and JS.
2. In your SAME existing dashboard folder (do not change its location), replace:
   - your existing HTML content with index.html (keep its deployed filename if different)
   - dashboard-v2.css
   - dashboard-v2.app.js
3. Keep calendar, avatar images, Firebase config, and the existing background files.
4. Commit and deploy all dashboard files and background/dashboard-appearance.js together.

PART B: ADD TRANSPARENCY CONTROLS TO YOUR EXISTING BACKGROUND PAGE
1. Upload the TWO files in this package's background folder to public/background/:
   - dashboard-appearance.js
   - appearance-controls.js
2. Open your existing public/background/index.html.
3. Add this ONE line just before </body>, AFTER the existing background upload scripts:
   <script src="/background/appearance-controls.js?v=1" defer></script>
4. Do not delete or replace your existing background.html, background.js,
   background.css or dashboard-background.js. They manage the uploaded wallpaper.
5. Deploy; the existing background page will now have an additional section below
   its upload controls: card opacity, colour opacity, and wallpaper cream tint.
6. Save appearance settings on that page. Return to dashboard to see them.

DESIGN / BEHAVIOR
- Large banner + floating pill navigation. Home, Our Progress, Games, Dates,
  Memories and More. More includes Avatar, Worlds, Rewards, Backgrounds and
  Partner Connection. Existing Log Out button moves into the header.
- Relationship and Favourite Games remain side by side on wide screens; calendar
  retains the full-width row. Small phones stack panels for readability.
- Card and accent transparency only change background paint; no entire-card
  opacity is applied to text/images/controls.
- Saved appearance preferences use localStorage key midVanillaAppearanceV1.
- Background image upload system remains independent and unchanged. The files
  for that feature were not supplied, so its code couldn't be tested here.
- This package does not attempt to move uploaded background pictures between
  browsers or devices, nor does it add Firebase storage.

KNOWN LIMITATION
- Existing background page HTML/CSS/JS were not provided. The new controls
  are therefore integrated as a self-contained add-on that appends its section
  beneath that page's existing main content. Final visual spacing may need a
  small adjustment after testing on the live background page.

TEST
- Homepage/auth/login
- Calendar previous/next, add/edit event
- Partner status
- Avatar preview and customize link
- New floating nav and More dropdown
- Background upload still works
- Three transparency sliders save and persist after refresh
- Restore defaults and confirm wallpaper image remains
