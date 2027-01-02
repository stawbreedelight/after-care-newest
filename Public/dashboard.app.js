
/* ==========================================
   MID VANILLA — MERGED DASHBOARD
   Original Dashboard + Dashboard V2 Design
========================================== */
/* -----------------------------
   FIREBASE AUTHENTICATION
----------------------------- */

import { auth, db } from './date-planner/firebase-config.∂
import {
    onAuthStateChanged,
    signOut
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';


/* -----------------------------
   FIREBASE FIRESTORE
----------------------------- */

import {
    collection,
    doc,
    getDoc,
    query,
    where,
    onSnapshot
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
/* -----------------------------
   PAGE ELEMENTS
----------------------------- */

const $ = id => document.getElementById(id);

const dashboard = $('dashboard');

const loadingMessage = $('loadingMessage');

const dashboardMessage = $('dashboardMessage');

const logoutButton = $('logoutButton');

/* -----------------------------
   OUR ADVENTURES ELEMENTS
----------------------------- */

const ourAdventures = $('ourAdventures');

const adventureList = $('adventureList');

const adventureCount = $('adventureCount');

let unsubscribeGameInvitations = null;

let adventureListenerVersion = 0;


/* =====================================
   STOP GAME INVITATIONS
===================================== */

function stopGameInvitations() {

    adventureListenerVersion++;

    if (unsubscribeGameInvitations) {

        unsubscribeGameInvitations();

        unsubscribeGameInvitations = null;

    }

    if (adventureCount) {

        adventureCount.hidden = true;

        adventureCount.textContent = "";

    }

    if (adventureList) {

        adventureList.innerHTML = `
            <div class="adventure-empty">

                <i data-lucide="gamepad-2"></i>

                <p>No adventures in progress.</p>

                <span>
                    Your next adventure together awaits!
                </span>

            </div>
        `;

    }

    window.lucide?.createIcons();

}
/* =====================================
   LISTEN FOR ACTIVE ADVENTURES
===================================== */

function listenForGameInvitations(
    coupleId,
    userUid,
    partnerUid
) {

    stopGameInvitations();

    const listenerVersion =
        adventureListenerVersion;

    let snapshotVersion = 0;

    const invitationsRef = collection(
        db,
        "couples",
        coupleId,
        "gameInvitations"
    );

    const invitationsQuery = query(
        invitationsRef,
        where("status", "in", [
            "pending",
            "in-progress"
        ])
    );

    unsubscribeGameInvitations = onSnapshot(

        invitationsQuery,

        async (snapshot) => {

            const currentSnapshotVersion =
                ++snapshotVersion;

            const invitations = [];

            for (const invitationDoc of snapshot.docs) {

                const invitation =
                    invitationDoc.data();

                const isCreator =
                    invitation.createdBy === userUid &&
                    invitation.invitedUid === partnerUid;

                const isInvited =
                    invitation.createdBy === partnerUid &&
                    invitation.invitedUid === userUid;

                if (
                    invitation.gameType !== "date-planner" ||
                    (!isCreator && !isInvited) ||
                    invitation.roomCode !== invitationDoc.id ||
                    !/^[A-HJ-NP-Z2-9]{6}$/.test(
                        invitation.roomCode
                    )
                ) {
                    continue;
                }

                try {

                    const roomSnap = await getDoc(
                        doc(
                            db,
                            "datePlannerRooms",
                            invitation.roomCode
                        )
                    );

                    if (!roomSnap.exists()) {
                        continue;
                    }

                    const room = roomSnap.data();

                    if (
                        room.coupleId !== coupleId ||
                        room.player1Uid !== invitation.createdBy ||
                        (
                            room.player2Uid !== null &&
                            room.player2Uid !== invitation.invitedUid
                        ) ||
                        room.accessRevoked === true ||
                        room.selectedDateIds?.length !== 12
                    ) {
                        continue;
                    }

                    if (
                        invitation.status === "in-progress" &&
                        room.player2Uid !== invitation.invitedUid
                    ) {
                        continue;
                    }

                    const hasJoined =
                        room.player2Uid === invitation.invitedUid;

                    invitations.push({

                        ...invitation,

                        isCreator,

                        hasJoined,

                        canResume:
                            isCreator || hasJoined

                    });

                } catch (error) {

                    console.error(
                        "Unable to verify game adventure:",
                        error
                    );

                }

            }

            if (
                listenerVersion !== adventureListenerVersion ||
                currentSnapshotVersion !== snapshotVersion ||
                auth.currentUser?.uid !== userUid
            ) {
                return;
            }

            renderGameInvitations(invitations);

        },

        (error) => {

            if (
                listenerVersion !== adventureListenerVersion
            ) {
                return;
            }

            console.error(
                "Game adventure listener failed:",
                error
            );

            stopGameInvitations();

            if (adventureList) {

                adventureList.textContent =
                    "Unable to load adventures. Please refresh.";

            }

        }

    );

}

/* =====================================
   DISPLAY ACTIVE ADVENTURES
===================================== */

function renderGameInvitations(invitations) {

    if (!adventureList || !adventureCount) {
        return;
    }

    adventureList.innerHTML = "";

    adventureCount.hidden =
        invitations.length === 0;

    adventureCount.textContent =
        `${invitations.length} active`;

    if (invitations.length === 0) {

        adventureList.innerHTML = `
            <div class="adventure-empty">

                <i data-lucide="gamepad-2"></i>

                <p>No adventures in progress.</p>

                <span>
                    Your next adventure together awaits!
                </span>

            </div>
        `;

        window.lucide?.createIcons();

        return;

    }

    for (const invitation of invitations) {

        const canResume =
            invitation.canResume === true;

        const hasJoined =
            invitation.hasJoined === true;

        let adventureMessage =
            "Your person is waiting! ♡";

        if (hasJoined) {

            adventureMessage =
                "Adventure in progress ♡";

        } else if (invitation.isCreator) {

            adventureMessage =
                "Waiting for your person ♡";

        }

        const card =
            document.createElement("div");

        card.className = "adventure-card";

        card.innerHTML = `
            <div class="adventure-icon">

                <i data-lucide="calendar-heart"></i>

            </div>

            <div class="adventure-details">

                <h4>Date Planner</h4>

                <p>${adventureMessage}</p>

            </div>
        `;

        const joinLink =
            document.createElement("a");

        joinLink.className =
            "adventure-join-button";

        joinLink.textContent =
            canResume
                ? "Resume Game"
                : "Join Game";

        joinLink.href =
            "date-planner/?room=" +
            encodeURIComponent(
                invitation.roomCode
            );

        card.appendChild(joinLink);

        adventureList.appendChild(card);

    }

    window.lucide?.createIcons();

}
/* -----------------------------
   DEMO RELATIONSHIP DATA
----------------------------- */

const demoRelationship = {
  level: 1,
  levelName: 'The New Adventurers',
  xp: 0,
  xpNeeded: 100,
  games: 0,
  dates: 0,
  badges: 0
};


const demoSkills = {

  time: {
    level: 1,
    progress: 0
  },

  connection: {
    level: 1,
    progress: 0
  },

  communication: {
    level: 1,
    progress: 0
  },

  intimacy: {
    level: 1,
    progress: 0
  },

  support: {
    level: 1,
    progress: 0
  },

  trust: {
    level: 1,
    progress: 0
  },

  playfulness: {
    level: 1,
    progress: 0
  }

};


/* -----------------------------
   TEXT HELPER
----------------------------- */

function setText(id, value) {

  const el = $(id);

  if (el) {
    el.textContent = String(value);
  }

}


/* -----------------------------
   INITIALIZE ICONS
----------------------------- */

function initializeIcons() {

  if (window.lucide) {

    window.lucide.createIcons();

  } else {

    window.addEventListener(
      'load',
      () => window.lucide?.createIcons(),
      { once: true }
    );

  }

}


/* -----------------------------
   DISPLAY USERNAME
----------------------------- */

function displayUsername(user) {

  let savedUID = '';
  let savedUsername = '';

  try {

    savedUID =
      sessionStorage.getItem('midVanillaUID');

    savedUsername =
      sessionStorage.getItem('midVanillaUsername');

  } catch (error) {

    console.warn(
      'Username session unavailable',
      error
    );

  }

  const name =
    savedUID === user.uid && savedUsername
      ? savedUsername
      : null;

  setText(
    'userGreeting',
    name
      ? `Welcome back, ${name} ♡`
      : 'Welcome back ♡'
  );

  setText(
    'playerOneName',
    name || 'You'
  );

}


/* -----------------------------
   DISPLAY PARTNER CONNECTION
----------------------------- */

function showPartnerStatus(data) {

  const connected =
    Boolean(data?.connected);

  const partnerName =
    connected &&
    typeof data.partnerUsername === 'string'
      ? data.partnerUsername.trim()
      : '';

  setText(
    'playerTwoName',
    connected
      ? partnerName || 'Partner'
      : 'Not Connected'
  );

  setText(
    'partnerCardTitle',
    connected
      ? 'Connected ♡'
      : 'Connect Partner'
  );

  setText(
    'partnerCardDescription',
    connected
      ? (
          partnerName
            ? `You & ${partnerName} ♡`
            : 'Your worlds are connected ♡'
        )
      : 'Link your accounts and start sharing.'
  );

  setText(
    'partnerCardAction',
    connected
      ? 'Our Connection ♡'
      : 'Connect Your Worlds →'
  );

  const card =
    $('partnerDashboardCard');

  if (card) {

    card.classList.toggle(
      'connected',
      connected
    );

  }

  const icon =
    $('partnerCardIcon');

  if (icon) {

    icon.textContent = '';

    const i =
      document.createElement('i');

    i.setAttribute(
      'data-lucide',
      connected
        ? 'heart-handshake'
        : 'link'
    );

    icon.appendChild(i);

    window.lucide?.createIcons({
      nodes: [i]
    });

  }

}


/* -----------------------------
   GET VERIFIED PARTNER STATUS
----------------------------- */

async function updatePartnerCard(user) {

  try {

    const token =
      await user.getIdToken();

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

      throw new Error(
        `Partner status unavailable (${response.status})`
      );

    }

    const data =
      await response.json();

    showPartnerStatus(data);

     if (
    auth.currentUser?.uid === user.uid
) {

    if (
        data.connected === true &&
        typeof data.coupleId === "string" &&
        typeof data.partnerUid === "string"
    ) {

        listenForGameInvitations(
            data.coupleId,
            user.uid,
            data.partnerUid
        );

    } else {

        stopGameInvitations();

    }

}
     
  } catch (error) {
     
if (auth.currentUser?.uid === user.uid) {

    stopGameInvitations();

}
    console.error(
      'Partner connection status failed:',
      error
    );

    setText(
      'playerTwoName',
      'Partner Unavailable'
    );

    setText(
      'partnerCardDescription',
      'Connection status temporarily unavailable.'
    );

  }

}


/* -----------------------------
   RELATIONSHIP PROGRESS
----------------------------- */

function displayRelationshipProgress() {

  const d = demoRelationship;

  setText(
    'relationshipLevel',
    d.level
  );

  setText(
    'relationshipLevelName',
    d.levelName
  );

  const value =
    d.xpNeeded > 0
      ? Math.max(
          0,
          Math.min(
            100,
            d.xp / d.xpNeeded * 100
          )
        )
      : 0;

  const fill =
    $('xpProgressFill');

  if (fill) {

    fill.style.width =
      value + '%';

  }

  setText(
    'xpProgressText',
    `${d.xp} / ${d.xpNeeded} XP`
  );

  setText(
    'gamesCompleted',
    d.games
  );

  setText(
    'datesCompleted',
    d.dates
  );

  setText(
    'badgesEarned',
    d.badges
  );

}


/* -----------------------------
   RELATIONSHIP SKILLS
----------------------------- */

function displayRelationshipSkills() {

  document
    .querySelectorAll('.skill-item')
    .forEach(el => {

      const data =
        demoSkills[el.dataset.skill];

      if (!data) {
        return;
      }

      const bar =
        el.querySelector('.skill-bar > div');

      if (bar) {

        bar.style.width =
          data.progress + '%';

      }

      const label =
        el.querySelector('.skill-level');

      if (label) {

        label.textContent =
          `Lv. ${data.level}`;

      }

    });

}


/* -----------------------------
   LOAD DASHBOARD AVATAR
----------------------------- */

function loadDashboardAvatar() {

  const container =
    $('playerOneAvatar');

  if (!container) {
    return;
  }

  let saved = null;

  try {

    saved = JSON.parse(
      localStorage.getItem('midVanillaAvatarV1') || 'null'
    );

  } catch (e) {

    console.warn(
      'Avatar storage unavailable:',
      e
    );

  }

  container.replaceChildren();

  if (!saved) {

    container.textContent =
      'Create your avatar ✦';

    return;

  }

  const type =
    saved.currentAvatar === 'female'
      ? 'female'
      : 'male';

  const face =
    saved.faceSelections || {};

  const equipped =
    saved.equipped || {};

  const ids =
    new Set(Object.values(equipped));

  const root =
    '/avatar/images/';


  /* AVATAR IMAGE HELPER */

  function add(filename, z, opacity = 1) {

    if (!filename) {
      return;
    }

    const image =
      document.createElement('img');

    image.src =
      root + filename;

    image.alt = '';

    image.style.zIndex =
      String(z);

    image.style.opacity =
      String(opacity);

    image.onerror =
      () => image.remove();

    container.appendChild(image);

  }


  /* AVATAR LAYERS */

  if (ids.has('fairy_wings')) {
    add('fairy_wings.png', 1);
  }

  add(`${type}-base.png`, 2);

  const raw =
    Number(saved.skinTones?.[type] ?? 0);

  const tone =
    Number.isFinite(raw)
      ? Math.max(0, Math.min(100, raw))
      : 0;

  add(
    `${type}-dark-skin.png`,
    3,
    tone / 100
  );

  add(
    face.eyes || 'eyes-brown.png',
    4
  );

  add(
    face.lips || 'Closed-lips.png',
    5
  );

  if (ids.has('fantasy_boots')) {
    add('fantasy_boots.png', 6);
  }

  if (ids.has('belt_pouch')) {
    add('belt_pouch.png', 7);
  }

  if (ids.has('short_cape')) {
    add('short_cape.png', 8);
  }

  add(
    face.hair || 'blonde-short-hair.png',
    9
  );

  if (ids.has('elf_ears')) {
    add('elf_ears.png', 10);
  }

  if (
    [
      'cowboy_hat',
      'flower_crown',
      'leaf_circlet'
    ].includes(equipped.hat)
  ) {

    add(
      `${equipped.hat}.png`,
      11
    );

  }

  if (ids.has('wand')) {
    add('wand.png', 12);
  }

}


/* -----------------------------
   DASHBOARD NAVIGATION
----------------------------- */

function setupNavigation() {

  const nav =
    document.querySelector('.pill-navigation');

  if (!nav) {
    return;
  }

  nav.addEventListener(
    'click',
    event => {

      const link =
        event.target.closest('a');

      if (!link) {
        return;
      }

      const href =
        link.getAttribute('href') || '';

      if (
        href.startsWith('#') &&
        href !== '#'
      ) {

        nav
          .querySelectorAll('.pill-tab')
          .forEach(tab => {

            const active =
              tab === link;

            tab.classList.toggle(
              'active',
              active
            );

            if (active) {

              tab.setAttribute(
                'aria-current',
                'page'
              );

            } else {

              tab.removeAttribute(
                'aria-current'
              );

            }

          });

        const more =
          nav.querySelector('.pill-more');

        if (more) {
          more.open = false;
        }

      }

    }
  );

  document.addEventListener(
    'click',
    event => {

      const more =
        nav.querySelector('.pill-more');

      if (
        more &&
        more.open &&
        !more.contains(event.target)
      ) {

        more.open = false;

      }

    }
  );

}
/* ==========================================
   RESTORE DASHBOARD HASH NAVIGATION
========================================== */

function restoreDashboardNavigation() {

  const hash = window.location.hash;

  if (!hash || hash === "#") {
    return;
  }

  const target = document.getElementById(
    hash.slice(1)
  );

  if (!target) {
    return;
  }

  /* UPDATE ACTIVE NAVIGATION TAB */

  const nav = document.querySelector(
    ".pill-navigation"
  );

  if (nav) {

    nav.querySelectorAll(".pill-tab")
      .forEach(tab => {

        const active =
          tab.getAttribute("href") === hash;

        tab.classList.toggle(
          "active",
          active
        );

        if (active) {

          tab.setAttribute(
            "aria-current",
            "page"
          );

        } else {

          tab.removeAttribute(
            "aria-current"
          );

        }

      });

  }


  /* SCROLL AFTER DASHBOARD IS VISIBLE */

  requestAnimationFrame(() => {

    target.scrollIntoView({
      behavior: "auto",
      block: "start"
    });

  });

}

/* -----------------------------
   INITIALIZE NAVIGATION
----------------------------- */

setupNavigation();


/* -----------------------------
   FIREBASE AUTH STATE
----------------------------- */

onAuthStateChanged(
  auth,

  async user => {
stopGameInvitations();
    if (
      !user ||
      user.isAnonymous
    ) {

      window.location.replace('login.html');

      return;

    }

    try {

      displayUsername(user);

      displayRelationshipProgress();

      displayRelationshipSkills();

      initializeIcons();

      try {

        loadDashboardAvatar();

      } catch (error) {

        console.error(
          'Avatar preview failed:',
          error
        );

      }

      if (dashboard) {
  dashboard.hidden = false;
}

if (loadingMessage) {
  loadingMessage.hidden = true;
}

/* RESTORE REQUESTED DASHBOARD SECTION */

restoreDashboardNavigation();

    } catch (error) {

      console.error(
        'Dashboard initialization failed:',
        error
      );

      if (loadingMessage) {

        loadingMessage.textContent =
          'Unable to open your world. Please refresh.';

      }

      return;

    }

    await updatePartnerCard(user);

  },

  error => {

    console.error(
      'Dashboard auth check failed:',
      error
    );

    if (loadingMessage) {

      loadingMessage.textContent =
        'Unable to verify your login. Please refresh.';

    }

  }
);


/* -----------------------------
   LOGOUT
----------------------------- */

if (logoutButton) {

  logoutButton.addEventListener(
    'click',
    async () => {

      logoutButton.disabled = true;

      if (dashboardMessage) {

        dashboardMessage.textContent =
          'Logging out...';

      }

      try {

        await signOut(auth);

        try {

          sessionStorage.removeItem(
            'midVanillaUID'
          );

          sessionStorage.removeItem(
            'midVanillaUsername'
          );

        } catch (e) {}

        window.location.replace(
          'login.html'
        );

      } catch (error) {

        console.error(
          'Logout failed:',
          error
        );

        if (dashboardMessage) {

          dashboardMessage.textContent =
            'Unable to log out. Please try again.';

        }

        logoutButton.disabled = false;

      }

    }
  );

}
