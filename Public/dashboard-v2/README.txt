MID VANILLA — FIXED DASHBOARD V2

Install all three files together into your existing dashboard folder:
  index.html (rename to match your current dashboard HTML filename if necessary)
  dashboard-v2.css
  dashboard-v2.app.js

Do not overwrite your existing calendar/calendar.apps.js, calendar/calendar.css,
Firebase config, avatar image folder, or background customizer files.

The HTML refers to the existing background dashboard script at:
 /background/dashboard-background.js?v=2
That script was not provided in the conversation and could not be verified.
If it is absent in your deployed site, remove that one script tag.

The HTML uses existing ../ relative paths, so place it in the SAME dashboard
folder as your current HTML. Do not move the folder or change its name.

Changes: fix body/header/avatars nesting, preserve grid IDs and event form,
consolidate avatar CSS and mobile columns, keep matching Firebase module
imports, preserve local avatar storage key, keep the background customizer link.

Before uploading: backup originals; after uploading: commit/deploy and refresh.
