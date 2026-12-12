MID VANILLA — LOGO CENTERING REPAIR

Replace only your root-level public/dashboard.css with dashboard.css in this folder.
No HTML, Firebase, calendar, or background JavaScript changes are needed for this adjustment.

IMPORTANT: If the website links to dashboard.css?v=31, update it to dashboard.css?v=32 in the existing dashboard HTML to avoid Safari showing a cached copy.

CALENDAR: Your screenshot shows a blank #calendarMonth and #calendarDays, which indicates the calendar did not render. The supplied files reference public/calendar/calendar.apps.js?v=5 but the actual calendar.apps.js was not provided, so the cause can't be safely corrected from the dashboard CSS. Confirm the file is at that location and send that file so its imports and setup can be checked. Do not replace or delete existing calendar data.
