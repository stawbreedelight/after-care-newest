/* ==========================================
   MID VANILLA CALENDAR — DASHBOARD
   Local personal events + read-only Date Concierge events
========================================== */

import { db, auth } from '../date-planner/firebase-config.js';
import { onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';

import {

  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  onSnapshot
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

/* -----------------------------
   VERIFIED PARTNER CONNECTION
----------------------------- */

async function getVerifiedCouple(user) {
  const token = await user.getIdToken();

  const response = await fetch(
    'https://auth.midvanilla.com/partner/status',
    {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`
      }
    }
  );

  if (!response.ok) {
    throw new Error('Unable to verify partner connection');
  }

  const data = await response.json();

  if (
    data.connected === true &&
    typeof data.coupleId === 'string' &&
    data.coupleId.length > 0
  ) {
    return data.coupleId;
  }

  return null;
}

const $ = id => document.getElementById(id);
const monthTitle = $('calendarMonth');
const calendarDays = $('calendarDays');
const selectedDateTitle = $('selectedDateTitle');
const selectedDateEvents = $('selectedDateEvents');
const eventPanel = $('calendarEventPanel');
const eventForm = $('calendarEventForm');
const eventTitle = $('eventTitle');
const eventTime = $('eventTime');
const eventNotes = $('eventNotes');
const eventColour = $('eventColour');
const eventPanelTitle = $('eventPanelTitle');
const calendarStatus = $('calendarStatus');

const requiredElements = [monthTitle, calendarDays, selectedDateTitle, selectedDateEvents,
  eventPanel, eventForm, eventTitle, eventTime, eventNotes, eventColour,
  eventPanelTitle, calendarStatus, $('addCalendarEvent'), $('cancelCalendarEvent'),
  $('prevMonth'), $('nextMonth')];

if (requiredElements.some(element => !element)) {
  console.error('Mid Vanilla Calendar: missing required HTML element.');
  if (calendarStatus) calendarStatus.textContent = 'Calendar could not open: required page elements are missing.';
} else {
  initializeCalendar();
}

function initializeCalendar() {
  const today = new Date();
  let currentYear = today.getFullYear();
  let currentMonth = today.getMonth();
  let selectedDate = formatDate(today);
  let events = [];
  let storageKey = null;
  let editingEventId = null;
  let ready = false;
  let authRevision = 0;
   let activeCoupleId = null;

/* -----------------------------
   SHARED CALENDAR LISTENER
----------------------------- */

let sharedCalendarListener = null;


  function formatDate(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }

  function dateFromKey(key) {
    const [year, month, day] = String(key).split('-').map(Number);
    return new Date(year, month - 1, day);
  }

  function readableDate(key) {
    return dateFromKey(key).toLocaleDateString('en-CA', {
      weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'
    });
  }

  function loadEvents() {
    try {
      const saved = localStorage.getItem(storageKey);
      const parsed = saved ? JSON.parse(saved) : [];
      events = Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      console.error('Calendar load failed:', error);
      events = [];
      calendarStatus.textContent = 'Unable to load saved events.';
    }
  }
   
/* -----------------------------
   CLEAR SHARED CALENDAR EVENTS
----------------------------- */

function clearSharedCalendarEvents() {

  events = events.filter(
    event => event.source !== 'shared-couple'
  );

  if (sharedCalendarListener) {
    sharedCalendarListener();
    sharedCalendarListener = null;
  }

  renderCalendar();
}

/* -----------------------------
   LOAD SHARED COUPLE EVENTS
----------------------------- */

function startSharedCalendarListener(coupleId, revision) {

  // Stop an existing listener first.
  if (sharedCalendarListener) {
    sharedCalendarListener();
    sharedCalendarListener = null;
  }

  if (!coupleId) return;

  const sharedEventsRef = collection(
    db,
    'couples',
    coupleId,
    'calendarEvents'
  );

  sharedCalendarListener = onSnapshot(
    sharedEventsRef,

    snapshot => {

      // Ignore updates from a previous login.
      if (revision !== authRevision) return;

      const sharedEvents = snapshot.docs.map(docSnap => {
        const data = docSnap.data();

        return {
          id: `shared-${docSnap.id}`,
          firestoreId: docSnap.id,
          date: data.date,
          title: data.title || 'Our Date',
          time: data.time || '',
          notes: data.notes || '',
          colour: data.colour || 'green',
          source: 'shared-couple'
        };
      });

      // Replace previously loaded shared events.
      events = events.filter(
        event => event.source !== 'shared-couple'
      );

      events.push(...sharedEvents);

      renderCalendar();
    },

    
error => {

  if (revision !== authRevision) return;

  console.error(
    'Shared calendar listener failed:',
    error
  );

  // Remove shared events from the screen
  // if Firebase denies access.
  clearSharedCalendarEvents();

  calendarStatus.textContent =
    error.code === 'permission-denied'
      ? 'Your shared calendar is no longer available.'
      : 'Shared dates are temporarily unavailable.';
}

  );
}

/* -----------------------------
   LOAD DATE CONCIERGE EVENTS
   PRIVATE SURPRISE SUPPORT
----------------------------- */

async function loadConciergeEvents(userUid) {

  const calendarQuery = query(
    collection(db, "calendarEvents"),
    where("participantUids", "array-contains", userUid)
  );

  const snapshot = await getDocs(calendarQuery);

  const conciergeEvents = await Promise.all(
    snapshot.docs.map(async docSnap => {

      const data = docSnap.data();

      const isSurprise =
        data.revealMode === "surprise";

      const isPlayer1 =
        data.player1Uid === userUid;

      let displayTitle =
        data.title || "Date Night";

      let displayNotes =
        data.description || "Planned with Date Concierge";

      /* PLAYER 2: HIDE SURPRISE */

      if (isSurprise && !isPlayer1) {

        displayTitle = "A Sweet Surprise 🎁";

        displayNotes =
          "Your person has planned something special for you!";
      }

      /* PLAYER 1: LOAD PRIVATE DETAILS */

      if (isSurprise && isPlayer1) {

        try {

          const secretDateRef = doc(
            db,
            "datePlannerSecrets",
            docSnap.id
          );

          const secretDateSnap =
            await getDoc(secretDateRef);

          if (secretDateSnap.exists()) {

            const secretData = secretDateSnap.data();

            displayTitle =
              secretData.title || "A Sweet Surprise 🎁";

            displayNotes =
              secretData.description || "";
          }

        } catch (error) {

          console.error(
            "Unable to load private date:",
            error
          );
        }
      }

      return {
        id: `concierge-${docSnap.id}`,
        firestoreId: docSnap.id,
        date: data.date,
        title: displayTitle,
        time: data.time || "",
        notes: displayNotes,
        colour: "purple",
        source: "date-concierge"
      };

    })
  );

  return conciergeEvents;
}
  function saveEvents() {
    try {
      // Concierge events are only read from Firestore; don't duplicate them in localStorage.
      
const localEvents = events.filter(
  event =>
    event.source !== 'date-concierge' &&
    event.source !== 'shared-couple'
);
      localStorage.setItem(storageKey, JSON.stringify(localEvents));
      return true;
    } catch (error) {
      console.error('Calendar save failed:', error);
      calendarStatus.textContent = 'Unable to save. Check browser storage.';
      return false;
    }
  }

  function renderCalendar() {
    if (!ready) return;
    const firstDay = new Date(currentYear, currentMonth, 1).getDay();
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    monthTitle.textContent = new Date(currentYear, currentMonth, 1).toLocaleDateString('en-CA', {
      month: 'long', year: 'numeric'
    });
    calendarDays.replaceChildren();

    for (let i = 0; i < firstDay; i++) {
      const empty = document.createElement('div');
      empty.className = 'calendar-day empty';
      empty.setAttribute('aria-hidden', 'true');
      calendarDays.appendChild(empty);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const dateKey = formatDate(new Date(currentYear, currentMonth, day));
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'calendar-day';
      button.setAttribute('aria-label', readableDate(dateKey));
      button.setAttribute('aria-pressed', String(dateKey === selectedDate));
      if (dateKey === formatDate(today)) button.classList.add('today');
      if (dateKey === selectedDate) button.classList.add('selected');

      const number = document.createElement('span');
      number.className = 'calendar-day-number';
      number.textContent = String(day);
      button.appendChild(number);

      const dayEvents = events.filter(event => event.date === dateKey);
      dayEvents.slice(0, 2).forEach(event => {
        const marker = document.createElement('span');
        const colour = ['pink', 'purple', 'green'].includes(event.colour) ? event.colour : 'pink';
        marker.className = `calendar-day-event ${colour}`;
        marker.textContent = '♥ ' + event.title;
        button.appendChild(marker);
      });
      if (dayEvents.length > 2) {
        const more = document.createElement('span');
        more.className = 'calendar-day-event';
        more.textContent = `+${dayEvents.length - 2} more`;
        button.appendChild(more);
      }
      button.addEventListener('click', () => {
        selectedDate = dateKey;
        eventPanel.hidden = true;
        editingEventId = null;
        renderCalendar();
      });
      calendarDays.appendChild(button);
    }
    renderSelectedDay();
  }

  function renderSelectedDay() {
    selectedDateTitle.textContent = readableDate(selectedDate) + ' ♡';
    selectedDateEvents.replaceChildren();
    const dayEvents = events.filter(event => event.date === selectedDate)
      .sort((a, b) => (a.time || '').localeCompare(b.time || ''));

    if (dayEvents.length === 0) {
      const message = document.createElement('p');
      message.textContent = "Nothing planned yet. Let's make a memory ♡";
      selectedDateEvents.appendChild(message);
      return;
    }

    dayEvents.forEach(event => {
      const item = document.createElement('div');
      item.className = 'calendar-event-item';
      const details = document.createElement('div');
      const title = document.createElement('strong');
      title.textContent = '♡ ' + event.title;
      details.appendChild(title);
      if (event.time) {
        const time = document.createElement('p');
        time.textContent = 'Time: ' + event.time;
        details.appendChild(time);
      }
      if (event.notes) {
        const notes = document.createElement('p');
        notes.textContent = event.notes;
        details.appendChild(notes);
      }
      const actions = document.createElement('div');
      if (event.source === 'date-concierge') {
        // Do not show local Edit/Delete for Firestore events: that would only
        // remove them from this in-memory view, not from Firestore.
        const badge = document.createElement('p');
        badge.textContent = 'Date Concierge ♡';
        actions.appendChild(badge);
      } else {
        const editButton = document.createElement('button');
        editButton.type = 'button';
        editButton.textContent = 'Edit';
        editButton.addEventListener('click', () => {
          editingEventId = event.id;
          eventTitle.value = event.title;
          eventTime.value = event.time || '';
          eventNotes.value = event.notes || '';
          eventColour.value = event.colour || 'pink';
          eventPanelTitle.textContent = 'Edit Our Plan ♡';
          eventPanel.hidden = false;
          eventPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        });

        const deleteButton = document.createElement('button');
        deleteButton.type = 'button';
        deleteButton.textContent = 'Delete';
        deleteButton.setAttribute('aria-label', 'Delete ' + event.title);
        deleteButton.addEventListener('click', () => {
          if (!confirm('Delete this plan?')) return;
          const previous = [...events];
          events = events.filter(entry => entry.id !== event.id);
          if (!saveEvents()) { events = previous; return; }
          eventPanel.hidden = true;
          editingEventId = null;
          calendarStatus.textContent = 'Plan deleted ♡';
          renderCalendar();
        });
        actions.append(editButton, deleteButton);
      }
      item.append(details, actions);
      selectedDateEvents.appendChild(item);
    });
  }

  $('addCalendarEvent').addEventListener('click', () => {
    if (!ready) return;
    editingEventId = null;
    eventForm.reset();
    eventPanelTitle.textContent = 'Plan Something Sweet ♡';
    eventPanel.hidden = false;
    calendarStatus.textContent = '';
    eventPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });

  $('cancelCalendarEvent').addEventListener('click', () => {
    eventPanel.hidden = true;
    editingEventId = null;
    eventForm.reset();
  });

  eventForm.addEventListener('submit', event => {
    event.preventDefault();
    if (!ready) return;
    const title = eventTitle.value.trim();
    if (!title) return;
    const previous = events.map(entry => ({...entry}));
    if (editingEventId) {
      const existing = events.find(entry => entry.id === editingEventId && entry.source !== 'date-concierge');
      if (!existing) return;
      existing.title = title;
      existing.time = eventTime.value;
      existing.notes = eventNotes.value.trim();
      existing.colour = eventColour.value;
    } else {
      events.push({
        id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
        date: selectedDate,
        title,
        time: eventTime.value,
        notes: eventNotes.value.trim(),
        colour: eventColour.value
      });
    }
    if (!saveEvents()) { events = previous; return; }
    eventPanel.hidden = true;
    editingEventId = null;
    eventForm.reset();
    calendarStatus.textContent = 'Your plan has been saved ♡';
    renderCalendar();
  });

  function changeMonth(delta) {
    const date = new Date(currentYear, currentMonth + delta, 1);
    currentYear = date.getFullYear();
    currentMonth = date.getMonth();
    selectedDate = formatDate(date);
    eventPanel.hidden = true;
    editingEventId = null;
    renderCalendar();
  }
  $('prevMonth').addEventListener('click', () => changeMonth(-1));
  $('nextMonth').addEventListener('click', () => changeMonth(1));

  
/* -----------------------------
   CALENDAR AUTHENTICATION
----------------------------- */

onAuthStateChanged(auth, async user => {

  const revision = ++authRevision;

  /* CLEAR PREVIOUS ACCOUNT DATA */

  ready = false;
  activeCoupleId = null;
  storageKey = null;
  events = [];

  clearSharedCalendarEvents();

  eventPanel.hidden = true;
  editingEventId = null;

  /* STOP PREVIOUS SHARED LISTENER */

  if (sharedCalendarListener) {
    sharedCalendarListener();
    sharedCalendarListener = null;
  }

  /* CHECK LOGIN */

  if (!user || user.isAnonymous) {

    monthTitle.textContent = '';
    calendarDays.replaceChildren();
    selectedDateEvents.replaceChildren();

    return;
  }

  /* LOAD PERSONAL CALENDAR FIRST */

  storageKey = `midVanillaCalendar_${user.uid}`;

  loadEvents();

  ready = true;

  renderCalendar();

  /* VERIFY PARTNER CONNECTION */

  try {

    const verifiedCoupleId =
      await getVerifiedCouple(user);

    if (revision !== authRevision) return;

    activeCoupleId = verifiedCoupleId;

    /* START SHARED CALENDAR LISTENER */

    if (activeCoupleId) {

      startSharedCalendarListener(
        activeCoupleId,
        revision
      );

    }

  } catch (error) {

    if (revision !== authRevision) return;

    console.error(
      'Unable to verify couple connection:',
      error
    );

    activeCoupleId = null;

    calendarStatus.textContent =
      'Your personal calendar is available, but your partner connection could not be verified.';

  }

  /* LOAD DATE CONCIERGE EVENTS */

  try {

    const conciergeEvents =
      await loadConciergeEvents(user.uid);

    if (revision !== authRevision) return;

    events = events.filter(
      event => event.source !== 'date-concierge'
    );

    events.push(...conciergeEvents);

    renderCalendar();

  } catch (error) {

    if (revision !== authRevision) return;

    console.error(
      'Unable to load Date Concierge events:',
      error
    );

    calendarStatus.textContent =
      'Your personal calendar is ready, but some Date Concierge dates could not be loaded.';

  }

}, error => {

  console.error(
    'Calendar auth error:',
    error
  );

  ++authRevision;

  ready = false;
  activeCoupleId = null;
  storageKey = null;
  events = [];

  if (sharedCalendarListener) {
    sharedCalendarListener();
    sharedCalendarListener = null;
  }

  monthTitle.textContent = '';
  calendarDays.replaceChildren();
  selectedDateEvents.replaceChildren();
  eventPanel.hidden = true;

  calendarStatus.textContent =
    'Unable to verify calendar access.';

});

}
