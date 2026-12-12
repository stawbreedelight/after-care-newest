MID VANILLA CALENDAR FIX

1. Back up your existing public/calendar/calendar.apps.js.
2. Replace ONLY that file with the included calendar.apps.js.
3. In the main dashboard HTML, change the calendar script version to:
   <script type="module" src="calendar/calendar.apps.js?v=6"></script>
4. Deploy, sign in, and refresh. Check month title, date grid, Add Event,
   local event persistence and Date Concierge events.

FIXES
- Correct Firebase Auth/Firestore imports and missing comma that prevented parsing.
- Render local calendar immediately after authentication, even if fetching
  Firestore Date Concierge events fails.
- Keep Date Concierge entries read-only; manually created events save to
  localStorage under midVanillaCalendar_<Firebase UID>.
- No HTML/CSS or Firebase security-rule changes required.

NOTE: Local events are device/browser-specific and aren't synchronized to a partner.
Firestore Date Concierge events still require permission under your existing rules.
