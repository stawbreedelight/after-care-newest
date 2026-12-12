MID VANILLA — MERGED DASHBOARD

This package merges the original working dashboard with the V2 design.

WHERE TO INSTALL:
These three files are meant to replace the ORIGINAL dashboard's root-level files
(the originals use paths such as calendar/calendar.apps.js and date-planner/firebase-config.js).

  public/dashboard.html      <- dashboard.html (if your existing dashboard HTML is
                                named something else, keep its current filename;
                                adjust the self-link in the header accordingly)
  public/dashboard.css       <- dashboard.css
  public/dashboard.app.js    <- dashboard.app.js

Do not upload them into public/dashboard-v2/ or a new public/dashboard/ folder.
Do not replace or move your existing login.html, Firebase config, calendar,
background customizer, games, or avatar image files.

KEEP IN PLACE:
  public/calendar/calendar.css
  public/calendar/calendar.apps.js
  public/date-planner/firebase-config.js
  public/background/dashboard-background.js
  public/background/dashboard-appearance.js
  public/avatar/images/

The dashboard imports your existing Firebase app and requires a non-anonymous
logged-in user. Its logout redirects to login.html, as on your original page.
It retains the original authenticated partner status request and displays it
inside the new Relationship panel.

IMPORTANT: This merge DOES NOT change your LOGIN PAGE'S successful login redirect.
If login.html or its JS redirects to an older dashboard name, adjust that code
only after confirming the destination filename. It also does not sync local
avatar/background storage between devices or switch on XP tracking.

CHANGE MANAGEMENT:
1. Back up the original three dashboard files first.
2. Upload these three files together and deploy.
3. After signing in, open your EXISTING dashboard address (do not use /dashboard-v2/).
4. Test partner connection, calendar adding/editing, avatar preview, background
   customization, menu navigation, and logging out.
5. Only after testing, update the successful-login redirect if necessary.

KNOWN LIMITS:
- Relationship XP, levels and skills are still demo values, not Firestore data.
- Scrapbook, Rewards and two favourite-game shortcuts remain coming soon.
- Calendar integration depends on your existing calendar/calendar.apps.js;
  no calendar script was available for runtime integration testing.
- The background appearance settings depend on existing /background/ scripts.
- Static syntax/markup checks are possible; real Firebase browser testing was
  not possible in this environment.
