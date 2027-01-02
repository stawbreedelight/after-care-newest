/* ==========================================
   FIREBASE IMPORTS
========================================== */

import { db, auth } from "./firebase-config.js";

import {
  doc,
  setDoc,
  getDoc,
  getDocFromServer,
  updateDoc,
  serverTimestamp,
  onSnapshot,
  collection,
  getDocs,
  query,
  where,
  orderBy,
  writeBatch
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

import {
  signInAnonymously
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

/* -----------------------------
   PAGE ELEMENTS
----------------------------- */

const conciergeScreen =
  document.getElementById(
    "conciergeScreen"
  );

const conciergeDateCard =
  document.getElementById(
    "conciergeDateCard"
  );

const addToCalendarButton =
  document.getElementById(
    "addToCalendarButton"
  );

const calendarSaveMessage =
  document.getElementById(
    "calendarSaveMessage"
  );

const createButton =
  document.getElementById("createButton");

const showJoinButton =
  document.getElementById("showJoinButton");

const joinButton =
  document.getElementById("joinButton");

const backButton =
  document.getElementById("backButton");

const intro =
  document.getElementById("intro");

const joinScreen =
  document.getElementById("joinScreen");

const filterScreen =
  document.getElementById("filterScreen");

const revealModeScreen =
  document.getElementById("revealModeScreen");

const surpriseModeButton =
  document.getElementById("surpriseModeButton");

const sharedModeButton =
  document.getElementById("sharedModeButton");

const game =
  document.getElementById("game");

const waiting =
  document.getElementById("waiting");

const results =
  document.getElementById("results");

const rankingScreen =
  document.getElementById("rankingScreen");

const finalResult =
  document.getElementById("finalResult");

const surpriseSchedule =
  document.getElementById("surpriseSchedule");

const finalScheduleResolution =
  document.getElementById(
    "finalScheduleResolution"
  );

const surpriseScheduleResolution =
  document.getElementById(
    "surpriseScheduleResolution"
  );

const rankingList =
  document.getElementById("rankingList");

const submitRankingButton =
  document.getElementById("submitRankingButton");

const winningDate =
  document.getElementById("winningDate");

const roomCodeInput =
  document.getElementById("roomCodeInput");

const roomCodeText =
  document.getElementById("roomCodeText");

const progressText =
  document.getElementById("progressText");

const budgetFilter =
  document.getElementById("budgetFilter");

const energyFilter =
  document.getElementById("energyFilter");

const settingFilter =
  document.getElementById("settingFilter");

const startFilteredGameButton =
  document.getElementById("startFilteredGameButton");

const dateTitle =
  document.getElementById("dateTitle");

const dateDescription =
  document.getElementById("dateDescription");

const yesButton =
  document.getElementById("yesButton");

const noButton =
  document.getElementById("noButton");

const matchList =
  document.getElementById("matchList");

/* ==========================================
   ADVENTURE COMPLETE ELEMENTS
========================================== */

const adventureCompleteScreen =
  document.getElementById(
    "adventureCompleteScreen"
  );

const completedAdventureDate =
  document.getElementById(
    "completedAdventureDate"
  );

const completedAdventureTime =
  document.getElementById(
    "completedAdventureTime"
  );

const viewOurCalendarButton =
  document.getElementById(
    "viewOurCalendarButton"
  );

const backToDashboardButton =
  document.getElementById(
    "backToDashboardButton"
  );


/* -----------------------------
   SCHEDULING ELEMENTS
----------------------------- */

const finalDateInput =
  document.getElementById("finalDateInput");

const finalTimeInput =
  document.getElementById("finalTimeInput");

const saveFinalScheduleButton =
  document.getElementById(
    "saveFinalScheduleButton"
  );

const finalScheduleMessage =
  document.getElementById(
    "finalScheduleMessage"
  );

const surpriseDateInput =
  document.getElementById(
    "surpriseDateInput"
  );

const surpriseTimeInput =
  document.getElementById(
    "surpriseTimeInput"
  );

const saveSurpriseScheduleButton =
  document.getElementById(
    "saveSurpriseScheduleButton"
  );

const surpriseScheduleMessage =
  document.getElementById(
    "surpriseScheduleMessage"
  );


/* -----------------------------
   GAME SETTINGS
----------------------------- */

const DATES_PER_ROUND = 12;


/* -----------------------------
   GAME STATE
----------------------------- */

let currentRoomCode = "";
let currentPlayer = "";
let currentDateIndex = 0;

let roomListener = null;
let finalResultRequestId = 0;

let allDateIdeas = [];
let dateIdeas = [];

let mutualMatches = [];
let rankingOrder = [];

let scheduleFinalizing = false;

let currentConciergeRoomData =
  null;

let currentConciergeWinningIdea =
  null;

/* -----------------------------
   CALENDAR COMPLETION STATE
----------------------------- */

let calendarCompletionListener =
  null;

let completedAdventureRoomCode =
  null;

/* -----------------------------
   FIREBASE AUTH
----------------------------- */

async function getSignedInUser() {

  await auth.authStateReady();
  
  if (auth.currentUser) {
    return auth.currentUser;
  }

  const userCredential =
    await signInAnonymously(auth);

  return userCredential.user;
}

/* =====================================
   VERIFIED COUPLE CONNECTION
===================================== */

async function getVerifiedCouple(user) {

  if (!user || user.isAnonymous) {
    return null;
  }

  const token = await user.getIdToken();

  const response = await fetch(
    "https://auth.midvanilla.com/partner/status",
    {
      method: "GET",

      headers: {
        Authorization: `Bearer ${token}`
      },

      cache: "no-store"
    }
  );

  if (!response.ok) {
    throw new Error(
      "Unable to verify your partner connection."
    );
  }

  const data = await response.json();

  if (data.connected === false) {
    return null;
  }

  if (
    data.connected !== true ||
    typeof data.coupleId !== "string" ||
    typeof data.partnerUid !== "string" ||
    data.partnerUid === user.uid
  ) {
    throw new Error(
      "Invalid partner connection information."
    );
  }

  return {
    coupleId: data.coupleId,
    partnerUid: data.partnerUid,
    partnerUsername: data.partnerUsername
  };
}
/* =====================================
   CREATE PARTNER GAME INVITATION
===================================== */

async function createGameInvitation(roomCode) {

    const user = await getSignedInUser();

    const verifiedCouple =
        await getVerifiedCouple(user);

    if (!verifiedCouple) {
        return;
    }

    const roomSnap = await getDoc(
        doc(db, "datePlannerRooms", roomCode)
    );

    if (!roomSnap.exists()) {
        return;
    }

    const roomData = roomSnap.data();

    if (
        roomData.coupleId !== verifiedCouple.coupleId ||
        roomData.player1Uid !== user.uid ||
        roomData.player2Uid !== null ||
        roomData.selectedDateIds?.length !== 12
    ) {
        return;
    }

    const invitationRef = doc(
        db,
        "couples",
        verifiedCouple.coupleId,
        "gameInvitations",
        roomCode
    );

    const invitationSnap = await getDoc(invitationRef);

    if (invitationSnap.exists()) {
        return;
    }

    await setDoc(invitationRef, {

        gameType: "date-planner",

        roomCode: roomCode,

        status: "pending",

        createdBy: user.uid,

        invitedUid: verifiedCouple.partnerUid,

        createdAt: serverTimestamp()

    });
}
/* =====================================
   UPDATE GAME INVITATION STATUS
===================================== */

async function updateGameInvitationStatus(
    roomCode,
    status
) {

    const user = await getSignedInUser();

    const verifiedCouple =
        await getVerifiedCouple(user);

    if (!verifiedCouple) {
        return;
    }

    const invitationRef = doc(
        db,
        "couples",
        verifiedCouple.coupleId,
        "gameInvitations",
        roomCode
    );

    const invitationSnap =
        await getDoc(invitationRef);

    if (!invitationSnap.exists()) {
        return;
    }

    const invitation =
        invitationSnap.data();

    if (
        invitation.status === status ||
        invitation.status === "completed"
    ) {
        return;
    }

    await updateDoc(
        invitationRef,
        {
            status: status
        }
    );

}
/* -----------------------------
   GET PRIVATE SURPRISE WINNER
----------------------------- */

async function getPrivateSurpriseWinner(
  roomCode
) {

  const user =
    await getSignedInUser();

  const token =
    await user.getIdToken();

  const response =
    await fetch(
      "https://auth.midvanilla.com/date-planner/private-winner?roomCode=" +
      encodeURIComponent(roomCode),
      {
        method: "GET",

        headers: {
          Authorization:
            `Bearer ${token}`
        }
      }
    );

  const data =
    await response.json();

  if (!response.ok) {

    throw new Error(
      data.error ||
      "Unable to calculate the surprise winner."
    );
  }

  return data;
}

/* -----------------------------
   LOAD DATE LIBRARY
----------------------------- */

async function loadAllDateIdeas() {

  const dateIdeasRef =
    collection(
      db,
      "dateIdeas"
    );

  const dateIdeasQuery =
    query(
      dateIdeasRef,
      where(
        "active",
        "==",
        true
      ),
      orderBy(
        "order",
        "asc"
      )
    );

  const snapshot =
    await getDocs(
      dateIdeasQuery
    );

  allDateIdeas =
    snapshot.docs.map(
      (docSnap) => {

        return {
          id: docSnap.id,
          ...docSnap.data()
        };
      }
    );

  if (
    allDateIdeas.length === 0
  ) {

    throw new Error(
      "No active date ideas were found in Firebase."
    );
  }
}


/* -----------------------------
   FILTER DATE IDEAS
----------------------------- */

function applyFilters(
  filters
) {

  dateIdeas =
    allDateIdeas.filter(
      (idea) => {

        const budgetMatches =
          filters.budget ===
            "any" ||
          idea.budget ===
            filters.budget;

        const energyMatches =
          filters.energy ===
            "any" ||
          idea.energy ===
            filters.energy;

        const settingMatches =
          filters.setting ===
            "any" ||
          idea.setting ===
            filters.setting ||
          idea.setting ===
            "either";

        return (
          budgetMatches &&
          energyMatches &&
          settingMatches
        );
      }
    );
}


/* -----------------------------
   CHOOSE 12 DATES
----------------------------- */

function chooseTwelveDates(
  datePool
) {

  const shuffled =
    [...datePool];

  for (
    let i =
      shuffled.length - 1;
    i > 0;
    i--
  ) {

    const j =
      Math.floor(
        Math.random() *
        (i + 1)
      );

    const temp =
      shuffled[i];

    shuffled[i] =
      shuffled[j];

    shuffled[j] =
      temp;
  }

  return shuffled.slice(
    0,
    DATES_PER_ROUND
  );
}


/* -----------------------------
   LOAD ROOM'S 12 DATES
----------------------------- */

function loadSelectedDates(
  selectedDateIds
) {

  dateIdeas =
    selectedDateIds
      .map(
        (id) =>
          allDateIdeas.find(
            (idea) =>
              idea.id === id
          )
      )
      .filter(Boolean);
}

/* -----------------------------
   SCREEN HELPERS
----------------------------- */

function hideAllScreens() {

  intro.style.display =
    "none";

  joinScreen.style.display =
    "none";

  filterScreen.style.display =
    "none";

  revealModeScreen.style.display =
    "none";

  game.style.display =
    "none";

  waiting.style.display =
    "none";

  results.style.display =
    "none";

  rankingScreen.style.display =
    "none";

  finalResult.style.display =
    "none";

  surpriseSchedule.style.display =
    "none";

  conciergeScreen.style.display =
    "none";

  adventureCompleteScreen.style.display =
    "none";
}
/* -----------------------------
   ROOM CODE
----------------------------- */

function generateRoomCode() {

  const characters =
    "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

  let code = "";

  for (
    let i = 0;
    i < 6;
    i++
  ) {

    code +=
      characters.charAt(
        Math.floor(
          Math.random() *
          characters.length
        )
      );
  }

  return code;
}


/* -----------------------------
   SHOW CURRENT DATE
----------------------------- */

function showDateIdea() {

  const idea =
    dateIdeas[
      currentDateIndex
    ];

  if (!idea) {

    console.error(
      "No date idea found."
    );

    return;
  }

  dateTitle.textContent =
    idea.title;

  dateDescription.textContent =
    idea.description;

  progressText.textContent =
    `${currentDateIndex + 1} of ${dateIdeas.length}`;
}


/* -----------------------------
   FILTER SCREEN
----------------------------- */

function showFilterScreen() {

  hideAllScreens();

  budgetFilter.value =
    "any";

  energyFilter.value =
    "any";

  settingFilter.value =
    "any";

  filterScreen.style.display =
    "block";

  conciergeScreen.style.display =
  "none";
}


/* ==========================================
   OPEN GAME
   SAVED PROGRESS RECOVERY
========================================== */

async function openGame(
  roomCode,
  player
) {

  /* STOP PREVIOUS ADVENTURE LISTENERS */

  if (roomListener) {

    roomListener();

    roomListener = null;
  }

  stopCalendarCompletionListener();

  finalResultRequestId++;

  completedAdventureRoomCode = null;

  currentConciergeRoomData = null;

  currentConciergeWinningIdea = null;


  /* SET ACTIVE ADVENTURE */

  currentRoomCode = roomCode;

  currentPlayer = player;

  currentDateIndex = 0;


  /* LOAD DATE LIBRARY */

  if (allDateIdeas.length === 0) {

    await loadAllDateIdeas();
  }


  /* LOAD SAVED ROOM */

  const roomRef = doc(
    db,
    "datePlannerRooms",
    roomCode
  );

  const roomSnap =
    await getDocFromServer(roomRef);

  if (!roomSnap.exists()) {

    alert("This date room no longer exists.");

    return false;
  }

  const roomData = roomSnap.data();


  /* VERIFY PLAYER IDENTITY */

  const userUid = auth.currentUser?.uid;

  const expectedUid =
    player === "player1"
      ? roomData.player1Uid
      : roomData.player2Uid;

  if (
    !userUid ||
    userUid !== expectedUid ||
    roomData.accessRevoked === true ||
    currentRoomCode !== roomCode
  ) {

    alert("This adventure is unavailable.");

    return false;
  }


  /* RESTORE THE ORIGINAL 12 DATES */

  const selectedDateIds =
    roomData.selectedDateIds || [];

  if (
    selectedDateIds.length !== DATES_PER_ROUND
  ) {

    alert(
      "This round hasn't finished choosing its 12 dates yet."
    );

    return false;
  }

  loadSelectedDates(selectedDateIds);

  if (
    dateIdeas.length !== DATES_PER_ROUND
  ) {

    alert(
      "We couldn't load all 12 dates for this round."
    );

    return false;
  }


  /* RESTORE PLAYER'S SAVED ANSWERS */

  const myChoices =
    player === "player1"
      ? roomData.player1Choices || {}
      : roomData.player2Choices || {};

  const myFinished =
    player === "player1"
      ? roomData.player1Finished === true
      : roomData.player2Finished === true;


  /* FIND FIRST UNANSWERED DATE */

  currentDateIndex =
    dateIdeas.findIndex(
      idea =>
        typeof myChoices[idea.id] !== "boolean"
    );


  /* PREPARE GAME SCREEN */

  hideAllScreens();

  roomCodeText.textContent =
    `Date code: ${roomCode}`;


  /* ALREADY FINISHED YES / NO ROUND */

  if (myFinished) {

    showWaitingScreen();

  }


  /* ALL ANSWERS SAVED BUT COMPLETION INTERRUPTED */

  else if (currentDateIndex === -1) {

    currentDateIndex = dateIdeas.length;

    showWaitingScreen();

    await finishPlayer();

  }


  /* RESUME FIRST UNANSWERED DATE */

  else {

    game.style.display = "block";

    yesButton.style.display = "block";

    noButton.style.display = "block";

    yesButton.disabled = false;

    noButton.disabled = false;

    showDateIdea();

  }


  /* RESTORE LIVE ADVENTURE STATE */

  startRoomListener(roomCode);

  return true;
}
/* -----------------------------
   FIND MUTUAL MATCHES
----------------------------- */

function getMutualMatches(
  roomData
) {

  const player1Choices =
    roomData.player1Choices ||
    {};

  const player2Choices =
    roomData.player2Choices ||
    {};

  return dateIdeas.filter(
    (idea) => {

      return (
        player1Choices[
          idea.id
        ] === true &&

        player2Choices[
          idea.id
        ] === true
      );
    }
  );
}

/* ==========================================
   CALENDAR COMPLETION LISTENER
========================================== */

function stopCalendarCompletionListener() {

  if (calendarCompletionListener) {

    calendarCompletionListener();

    calendarCompletionListener =
      null;
  }
}


function startCalendarCompletionListener(
  roomCode,
  roomData
) {

  stopCalendarCompletionListener();

  const userUid =
    auth.currentUser?.uid;

  if (
    !userUid ||
    !roomData.player1Uid ||
    !roomData.player2Uid
  ) {
    return;
  }

  const participantUids = [
    roomData.player1Uid,
    roomData.player2Uid
  ];

  if (!participantUids.includes(userUid)) {
    return;
  }

  const calendarEventRef = doc(
    db,
    "calendarEvents",
    roomCode
  );

  calendarCompletionListener =
    onSnapshot(

      calendarEventRef,

      {
        includeMetadataChanges: true
      },

      (eventSnap) => {

        /* VERIFY CURRENT ADVENTURE */

        if (
          currentRoomCode !== roomCode ||
          auth.currentUser?.uid !== userUid
        ) {
          return;
        }

        /* REQUIRE FIREBASE CONFIRMATION */

        if (
          eventSnap.metadata.hasPendingWrites ||
          eventSnap.metadata.fromCache
        ) {
          return;
        }

        if (!eventSnap.exists()) {
          return;
        }

        const calendarData =
          eventSnap.data();

        /* VERIFY CALENDAR EVENT */

        if (
          calendarData.roomCode !== roomCode ||
          calendarData.source !== "date-concierge" ||
          calendarData.status !== "scheduled" ||
          calendarData.player1Uid !== roomData.player1Uid ||
          calendarData.player2Uid !== roomData.player2Uid ||
          !Array.isArray(calendarData.participantUids) ||
          calendarData.participantUids.length !== 2 ||
          !participantUids.every(
            uid => calendarData.participantUids.includes(uid)
          ) ||
          !calendarData.date ||
          !calendarData.time
        ) {
          return;
        }

        const scheduledDate =
          new Date(
            `${calendarData.date}T${calendarData.time}`
          );

        if (
          Number.isNaN(scheduledDate.getTime())
        ) {
          return;
        }

        /* PREVENT REPEATED COMPLETION */

        if (
          completedAdventureRoomCode === roomCode
        ) {
          return;
        }

        /* CONFIRM ADVENTURE COMPLETE */

completedAdventureRoomCode =
  roomCode;

showAdventureComplete(
  calendarData
);


/* RECONCILE GAME INVITATION */

if (
  roomData.coupleId &&
  userUid === roomData.player1Uid &&
  auth.currentUser?.uid === userUid
) {

  updateGameInvitationStatus(
    roomCode,
    "completed"
  ).catch(error => {

    console.error(
      "Unable to reconcile completed invitation:",
      error
    );

  });

}
      },

      (error) => {

        console.error(
          "Calendar completion listener error:",
          error
        );

      }
    );
}

/* -----------------------------
   LIVE ROOM LISTENER
----------------------------- */

function startRoomListener(roomCode) {

  const roomRef = doc(
    db,
    "datePlannerRooms",
    roomCode
  );

  /* STOP PREVIOUS LISTENERS */

  if (roomListener) {

    roomListener();
  }

  stopCalendarCompletionListener();

  completedAdventureRoomCode =
    null;

  let calendarListenerStarted =
    false;


  roomListener = onSnapshot(

    roomRef,

    { includeMetadataChanges: true },

    (roomSnap) => {

      if (
        !roomSnap.exists() ||
        currentRoomCode !== roomCode
      ) {

        return;
      }

      if (
        roomSnap.metadata.hasPendingWrites ||
        roomSnap.metadata.fromCache
      ) {

        return;
      }

      const roomData = roomSnap.data();


      /* START CALENDAR COMPLETION LISTENER */

      if (
        !calendarListenerStarted &&
        roomData.player1Uid &&
        roomData.player2Uid
      ) {

        startCalendarCompletionListener(
          roomCode,
          roomData
        );

        calendarListenerStarted =
          true;
      }


      /* PROTECT COMPLETED ADVENTURE SCREEN */

      if (
        completedAdventureRoomCode ===
        roomCode
      ) {

        return;
      }


      /* BOTH PLAYERS FINISHED RANKING */

      if (
        roomData.rankingFinished1 === true &&
        roomData.rankingFinished2 === true
      ) {

        showFinalResult(roomData)
          .catch(error => {

            console.error(
              "Final result listener error:",
              error
            );

          });

        return;
      }


      /* BOTH PLAYERS FINISHED YES / NO */

      if (
        roomData.player1Finished === true &&
        roomData.player2Finished === true
      ) {

        const myRankingFinished =
          currentPlayer === "player1"
            ? roomData.rankingFinished1 === true
            : roomData.rankingFinished2 === true;


        /* I HAVE ALREADY SUBMITTED */

        if (myRankingFinished) {

          hideAllScreens();

          rankingScreen.style.display =
            "block";

          submitRankingButton.style.display =
            "none";

          rankingList.innerHTML = `

            <div class="match-card">

              <h2>
                Ranking saved 💕
              </h2>

              <p>
                Waiting for your person
                to finish ranking their
                favourites.
              </p>

            </div>

          `;

          return;
        }


        /* I STILL NEED TO RANK */

        if (
          rankingScreen.style.display === "none" &&
          results.style.display === "none"
        ) {

          showMatches(roomData);
        }
      }
    },

    error => {

      console.error(
        "Room listener error:",
        error
      );
    }
  );
}
/* -----------------------------
   SAVE YES / NO
----------------------------- */

async function saveChoice(
  choice
) {

  const idea =
    dateIdeas[
      currentDateIndex
    ];

  if (!idea) {

    throw new Error(
      "Could not find the current date idea."
    );
  }

  const roomRef =
    doc(
      db,
      "datePlannerRooms",
      currentRoomCode
    );

  const fieldName =
    `${currentPlayer}Choices.${idea.id}`;

  await updateDoc(
    roomRef,
    {
      [fieldName]:
        choice
    }
  );
}

/* -----------------------------
   FINISH YES / NO ROUND
----------------------------- */

async function finishPlayer() {

  const roomRef =
    doc(
      db,
      "datePlannerRooms",
      currentRoomCode
    );

  const finishedField =
    currentPlayer === "player1"
      ? "player1Finished"
      : "player2Finished";

  /* SHOW WAITING SCREEN */

  showWaitingScreen();

  /* SAVE PLAYER COMPLETION */

  await updateDoc(
    roomRef,
    {
      [finishedField]: true
    }
  );

}
/* -----------------------------
   WAITING SCREEN
----------------------------- */

function showWaitingScreen() {

  hideAllScreens();

  waiting.style.display =
    "block";
}


/* -----------------------------
   SHOW MATCHES
----------------------------- */

function showMatches(
  roomData
) {

  hideAllScreens();

  results.style.display =
    "block";

  matchList.innerHTML =
    "";

  mutualMatches =
    getMutualMatches(
      roomData
    );

  if (
    mutualMatches.length === 0
  ) {

    matchList.innerHTML = `
      <div class="match-card">

        <h2>
          No matches this round
        </h2>

        <p>
          Try again with some new ideas 💕
        </p>

      </div>
    `;

    return;
  }

  mutualMatches.forEach(
    (idea) => {

      const matchCard =
        document.createElement(
          "div"
        );

      matchCard.classList.add(
        "match-card"
      );

      matchCard.innerHTML = `
        <h2>
          ${idea.title}
        </h2>

        <p>
          ${idea.description}
        </p>
      `;

      matchList.appendChild(
        matchCard
      );
    }
  );

  const rankButton =
    document.createElement(
      "button"
    );

  rankButton.textContent =
    "Rank These Dates 💕";

  rankButton.addEventListener(
    "click",
    () => {

      startRanking();
    }
  );

  matchList.appendChild(
    rankButton
  );
}


/* -----------------------------
   START RANKING
----------------------------- */

function startRanking() {

  rankingOrder =
    [...mutualMatches];

  /* RESTORE SAVED RANKING DRAFT */

  const userUid = auth.currentUser?.uid;

  if (userUid && currentRoomCode) {

    const draftKey =
      `midvanilla-ranking-${userUid}-${currentRoomCode}`;

    try {

      const savedDraft = JSON.parse(
        localStorage.getItem(draftKey)
      );

      if (
        Array.isArray(savedDraft) &&
        savedDraft.length === mutualMatches.length
      ) {

        const restoredOrder = savedDraft.map(
          id => mutualMatches.find(
            idea => String(idea.id) === id
          )
        );

        if (
          restoredOrder.every(Boolean) &&
          new Set(savedDraft).size === mutualMatches.length
        ) {

          rankingOrder = restoredOrder;

        }
      }

    } catch (error) {

      console.warn(
        "Unable to restore ranking draft:",
        error
      );

    }
  }

  hideAllScreens();

  rankingScreen.style.display =
    "block";

  submitRankingButton.style.display =
    "block";

  renderRankingList();
}


/* -----------------------------
   DRAW RANKING LIST
----------------------------- */

function renderRankingList() {

  rankingList.innerHTML =
    "";

  rankingOrder.forEach(
    (idea, index) => {

      const row =
        document.createElement(
          "div"
        );

      row.classList.add(
        "ranking-card"
      );

      row.innerHTML = `

        <div class="ranking-number">
          ${index + 1}
        </div>

        <div class="ranking-info">

          <h2>
            ${idea.title}
          </h2>

          <p>
            ${idea.description}
          </p>

        </div>

        <div class="ranking-controls">

          <button
            class="move-up"
            ${
              index === 0
                ? "disabled"
                : ""
            }
          >
            ↑
          </button>

          <button
            class="move-down"
            ${
              index ===
              rankingOrder.length - 1
                ? "disabled"
                : ""
            }
          >
            ↓
          </button>

        </div>
      `;

      const upButton =
        row.querySelector(
          ".move-up"
        );

      const downButton =
        row.querySelector(
          ".move-down"
        );

      upButton.addEventListener(
        "click",
        () => {

          moveRanking(
            index,
            -1
          );
        }
      );

      downButton.addEventListener(
        "click",
        () => {

          moveRanking(
            index,
            1
          );
        }
      );

      rankingList.appendChild(
        row
      );
    }
  );
}


/* -----------------------------
   MOVE RANKING
----------------------------- */

function moveRanking(
  index,
  direction
) {

  const newIndex =
    index +
    direction;

  if (
    newIndex < 0 ||
    newIndex >= rankingOrder.length
  ) {

    return;
  }

  const temp =
    rankingOrder[index];

  rankingOrder[index] =
    rankingOrder[newIndex];

  rankingOrder[newIndex] =
    temp;

  /* SAVE RANKING DRAFT */

  const userUid =
    auth.currentUser?.uid;

  if (userUid && currentRoomCode) {

    const draftKey =
      `midvanilla-ranking-${userUid}-${currentRoomCode}`;

    try {

      localStorage.setItem(
        draftKey,
        JSON.stringify(
          rankingOrder.map(
            idea => String(idea.id)
          )
        )
      );

    } catch (error) {

      console.warn(
        "Unable to save ranking draft:",
        error
      );

    }
  }

  renderRankingList();
}
/* -----------------------------
   SUBMIT RANKING
----------------------------- */

submitRankingButton
  .addEventListener(
    "click",
    async () => {

      try {

        submitRankingButton.disabled =
          true;

        const rankings =
          {};

        rankingOrder.forEach(
          (idea, index) => {

            rankings[
              idea.id
            ] =
              index + 1;
          }
        );
        
/* ---------------------------------
   VERIFY PLAYER IDENTITY
--------------------------------- */

const currentUser =
  await getSignedInUser();

if (
  currentPlayer === "player1" &&
  currentUser.uid !==
    (await getDoc(
      doc(db, "datePlannerRooms", currentRoomCode)
    )).data()?.player1Uid
) {
  throw new Error("Player identity mismatch.");
}

if (
  currentPlayer === "player2" &&
  currentUser.uid !==
    (await getDoc(
      doc(db, "datePlannerRooms", currentRoomCode)
    )).data()?.player2Uid
) {
  throw new Error("Player identity mismatch.");
}

const rankingRoomSnap = await getDoc(
  doc(db, "datePlannerRooms", currentRoomCode)
);

const roomRef =
  doc(
    db,
    "datePlannerRooms",
    currentRoomCode
  );

const rankingField =
  currentPlayer === "player1"
    ? "player1Rankings"
    : "player2Rankings";

const finishedField =
  currentPlayer === "player1"
    ? "rankingFinished1"
    : "rankingFinished2";

      /* ---------------------------------
   SAVE RANKING COMPLETION
--------------------------------- */

if (
  rankingRoomSnap.data()?.revealMode === "surprise"
) {

  const privateRankingRef = doc(
    db,
    "datePlannerRooms",
    currentRoomCode,
    "privateRankings",
    currentUser.uid
  );

  const batch = writeBatch(db);

  // Save private rankings.

  batch.set(
    privateRankingRef,
    {
      rankings,
      submittedAt: serverTimestamp()
    }
  );

  // Save completion status.

  batch.update(
    roomRef,
    {
      [finishedField]: true
    }
  );

  // Commit both changes together.

  await batch.commit();

} else {

  // Shared Mode:
  // Keep the existing ranking system.

   await updateDoc(
    roomRef,
    {
      [rankingField]: rankings,
      [finishedField]: true
    }
  );

}

/* ---------------------------------
   CLEAR SAVED RANKING DRAFT
--------------------------------- */

try {

  const draftKey =
    `midvanilla-ranking-${currentUser.uid}-${roomRef.id}`;

  localStorage.removeItem(draftKey);

} catch (storageError) {

  console.warn(
    "Unable to clear ranking draft:",
    storageError
  );

}

      } catch (error) {
        console.error(
          "Error saving ranking:",
          error
        );

        alert(
          "Firebase error:\n" +
          (error.code ||
            "unknown") +
          "\n" +
          error.message
        );

      } finally {

        submitRankingButton.disabled =
          false;
      }
    }
  );


/* -----------------------------
   FORMAT SCHEDULE
----------------------------- */

function formatSchedule(
  dateValue,
  timeValue
) {

  if (
    !dateValue ||
    !timeValue
  ) {

    return "";
  }

  const [
    year,
    month,
    day
  ] =
    dateValue
      .split("-")
      .map(Number);

  const date =
    new Date(
      year,
      month - 1,
      day
    );

  const formattedDate =
    date.toLocaleDateString(
      undefined,
      {
        weekday: "long",
        month: "long",
        day: "numeric"
      }
    );

  const [
    hours,
    minutes
  ] =
    timeValue
      .split(":")
      .map(Number);

  const time =
    new Date();

  time.setHours(
    hours,
    minutes,
    0,
    0
  );

  const formattedTime =
    time.toLocaleTimeString(
      undefined,
      {
        hour: "numeric",
        minute: "2-digit"
      }
    );

  return (
    `${formattedDate} at ${formattedTime}`
  );
}


/* -----------------------------
   SAVE FINAL SCHEDULE
----------------------------- */

async function saveFinalSchedule(
  dateValue,
  timeValue
) {

  if (
    scheduleFinalizing
  ) {

    return;
  }

  scheduleFinalizing =
    true;

  try {

    const roomRef =
      doc(
        db,
        "datePlannerRooms",
        currentRoomCode
      );

    await updateDoc(
      roomRef,
      {
        finalScheduledDate:
          dateValue,

        finalScheduledTime:
          timeValue
      }
    );

  } catch (error) {

    console.error(
      "Error saving final schedule:",
      error
    );

    alert(
      "Firebase error:\n" +
      (error.code ||
        "unknown") +
      "\n" +
      error.message
    );

  } finally {

    scheduleFinalizing =
      false;
  }
}


/* -----------------------------
   SHOW SCHEDULE STATUS
----------------------------- */

function renderScheduleState(
  roomData
) {
const finalScheduleBox =
  finalDateInput.closest(".schedule-box");

if (finalScheduleBox) {
  finalScheduleBox.style.display = "";
}
  const isSecretPartner =
    roomData.revealMode ===
      "surprise" &&
    currentPlayer ===
      "player2";

  const resolutionBox =
    isSecretPartner

      ? surpriseScheduleResolution

      : finalScheduleResolution;

  const dateInput =
    isSecretPartner

      ? surpriseDateInput

      : finalDateInput;

  const timeInput =
    isSecretPartner

      ? surpriseTimeInput

      : finalTimeInput;

  const saveButton =
    isSecretPartner

      ? saveSurpriseScheduleButton

      : saveFinalScheduleButton;

  const savedMessage =
    isSecretPartner

      ? surpriseScheduleMessage

      : finalScheduleMessage;

  if (
    !resolutionBox ||
    !dateInput ||
    !timeInput ||
    !saveButton ||
    !savedMessage
  ) {

    return;
  }

  resolutionBox.style.display =
    "none";

  resolutionBox.innerHTML =
    "";

  const myDate =
    currentPlayer ===
      "player1"

      ? roomData.player1Date

      : roomData.player2Date;

  const myTime =
    currentPlayer ===
      "player1"

      ? roomData.player1Time

      : roomData.player2Time;

  const otherDate =
    currentPlayer ===
      "player1"

      ? roomData.player2Date

      : roomData.player1Date;

  const otherTime =
    currentPlayer ===
      "player1"

      ? roomData.player2Time

      : roomData.player1Time;


  /* RESTORE MY SAVED VALUES */

  if (myDate) {

    dateInput.value =
      myDate;
  }

  if (myTime) {

    timeInput.value =
      myTime;
  }


  /* FINAL SCHEDULE EXISTS */

 if (
  roomData.finalScheduledDate &&
  roomData.finalScheduledTime
) {

  /*
    Hide the scheduling form
    once the date is official
  */

  dateInput.style.display =
    "none";

  timeInput.style.display =
    "none";

  saveButton.style.display =
    "none";

  savedMessage.style.display =
    "none";


  /*
    Hide the Date / Time labels
  */

  const scheduleBox =
    dateInput.closest(
      ".schedule-box"
    );

  if (scheduleBox) {

    const labels =
      scheduleBox.querySelectorAll(
        "label"
      );

    labels.forEach(
      (label) => {

        label.style.display =
          "none";
      }
    );


    /*
      Hide the original
      scheduling heading/text
    */

    const heading =
      scheduleBox.querySelector(
        "h2"
      );

    const introText =
      scheduleBox.querySelector(
        ":scope > p"
      );

    if (heading) {
      heading.style.display =
        "none";
    }

    if (introText) {
      introText.style.display =
        "none";
    }
  }


  resolutionBox.style.display =
    "block";


  const [
    year,
    month,
    day
  ] =
    roomData.finalScheduledDate
      .split("-")
      .map(Number);


  const finalDate =
    new Date(
      year,
      month - 1,
      day
    );


  const formattedDay =
    finalDate.toLocaleDateString(
      undefined,
      {
        weekday: "long",
        month: "long",
        day: "numeric"
      }
    );


  const [
    hours,
    minutes
  ] =
    roomData.finalScheduledTime
      .split(":")
      .map(Number);


  const finalTime =
    new Date();

  finalTime.setHours(
    hours,
    minutes,
    0,
    0
  );


  const formattedTime =
    finalTime.toLocaleTimeString(
      undefined,
      {
        hour: "numeric",
        minute: "2-digit"
      }
    );


  resolutionBox.innerHTML = `

    <div class="schedule-confirmed">

      <div class="schedule-confirmed-heart">
        💕
      </div>

      <h2>
        Date Locked In
      </h2>

      <p class="schedule-confirmed-date">
        ${formattedDay}
      </p>

      <p class="schedule-confirmed-time">
        ${formattedTime}
      </p>

      <p class="schedule-confirmed-note">
        Your date is officially
        on the books.
      </p>

    </div>
  `;


  return;
}


  /* RESTORE SCHEDULING FORM */

  dateInput.style.display = "";

  timeInput.style.display = "";

  saveButton.style.display = "";


  const activeScheduleBox =
    dateInput.closest(".schedule-box");

  if (activeScheduleBox) {

    activeScheduleBox
      .querySelectorAll("label")
      .forEach(label => {

        label.style.display = "";

      });

    const heading =
      activeScheduleBox.querySelector("h2");

    const introText =
      activeScheduleBox.querySelector(":scope > p");

    if (heading) {
      heading.style.display = "";
    }

    if (introText) {
      introText.style.display = "";
    }

  }


  /* ENABLE SCHEDULING CONTROLS */

  dateInput.disabled = false;

  timeInput.disabled = false;

  saveButton.disabled = false;


  /* I HAVEN'T SAVED YET */
  if (
    !myDate ||
    !myTime
  ) {

    savedMessage.style.display =
      "none";

    return;
  }


  savedMessage.style.display =
    "block";


  /* WAITING FOR PARTNER */

  if (
    !otherDate ||
    !otherTime
  ) {

    resolutionBox.style.display =
      "block";

    resolutionBox.innerHTML = `

      <div class="schedule-status">

        <h2>
          Preference Saved 💕
        </h2>

        <p>
          Waiting for your person
          to choose when works
          for them.
        </p>

      </div>
    `;

    return;
  }


  /* BOTH CHOSE SAME DATE + TIME */

  if (
    myDate === otherDate &&
    myTime === otherTime
  ) {

    resolutionBox.style.display =
      "block";

    resolutionBox.innerHTML = `

      <div class="schedule-status">

        <h2>
          You Matched! 💕
        </h2>

        <p>
          ${formatSchedule(
            myDate,
            myTime
          )}
        </p>

      </div>
    `;

    if (
      currentPlayer ===
      "player1"
    ) {

      saveFinalSchedule(
        myDate,
        myTime
      );
    }

    return;
  }


  /* DIFFERENT PREFERENCES */

  if (
    currentPlayer ===
      "player2"
  ) {

    resolutionBox.style.display =
      "block";

    resolutionBox.innerHTML = `

      <div class="schedule-status">

        <h2>
          Different Preferences
        </h2>

        <p>
          You picked different times.
          Your person is choosing
          the final one.
        </p>

      </div>
    `;

    return;
  }


  /* PLAYER 1 CHOOSES FINAL TIME */

  resolutionBox.style.display =
    "block";

  resolutionBox.innerHTML = `

    <div class="schedule-status">

      <h2>
        Choose the Final Time
      </h2>

      <p>
        You picked different times.
        Choose which one works best.
      </p>


      <div class="schedule-option">

        <span>
          Your preference
        </span>

        <strong>
          ${formatSchedule(
            myDate,
            myTime
          )}
        </strong>

        <button
          id="chooseMyScheduleButton"
        >
          Choose My Preference
        </button>

      </div>


      <div class="schedule-option">

        <span>
          Their preference
        </span>

        <strong>
          ${formatSchedule(
            otherDate,
            otherTime
          )}
        </strong>

        <button
          id="choosePartnerScheduleButton"
        >
          Choose Their Preference
        </button>

      </div>

    </div>
  `;

  const chooseMine =
    document.getElementById(
      "chooseMyScheduleButton"
    );

  const chooseTheirs =
    document.getElementById(
      "choosePartnerScheduleButton"
    );

  chooseMine.addEventListener(
    "click",
    () => {

      saveFinalSchedule(
        myDate,
        myTime
      );
    }
  );

  chooseTheirs.addEventListener(
    "click",
    () => {

      saveFinalSchedule(
        otherDate,
        otherTime
      );
    }
  );
}

/* ==========================================
   SHOW ADVENTURE COMPLETE
========================================== */

function showAdventureComplete(
  calendarData
) {

  const date =
    new Date(
      `${calendarData.date}T${calendarData.time}`
    );

  if (Number.isNaN(date.getTime())) {

    console.error(
      "Invalid completed adventure schedule."
    );

    return;
  }

  /* STOP OLDER FINAL RESULT REQUESTS */

  finalResultRequestId++;

  /* DISPLAY COMPLETION SCREEN */

  hideAllScreens();

  adventureCompleteScreen.style.display =
    "block";

  /* DISPLAY SCHEDULED DATE */

  completedAdventureDate.textContent =
    date.toLocaleDateString(
      "en-US",
      {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric"
      }
    );

  /* DISPLAY SCHEDULED TIME */

  completedAdventureTime.textContent =
    date.toLocaleTimeString(
      "en-US",
      {
        hour: "numeric",
        minute: "2-digit"
      }
    );
}

/* ==========================================
   ADVENTURE COMPLETE NAVIGATION
========================================== */

/* VIEW OUR CALENDAR */

viewOurCalendarButton.addEventListener(
  "click",
  () => {

    window.location.href =
      "/dashboard.html#ourCalendar";

  }
);


/* BACK TO DASHBOARD */

backToDashboardButton.addEventListener(
  "click",
  () => {

    window.location.href =
      "/dashboard.html";

  }
);

/* ==========================================
   CALENDAR SAVE PROTECTION
========================================== */

let calendarSaveInProgress = false;


/* ==========================================
   DATE CONCIERGE
========================================== */

function showConcierge(
  roomData,
  winningIdea
) {

  /* PROTECT COMPLETED ADVENTURES */

  if (
    !currentRoomCode ||
    completedAdventureRoomCode === currentRoomCode
  ) {

    return;
  }


  /* DISPLAY CONCIERGE */

  hideAllScreens();

  conciergeScreen.style.display =
    "block";


  /* STORE ACTIVE DATE INFORMATION */

  currentConciergeRoomData =
    roomData;

  currentConciergeWinningIdea =
    winningIdea;


  /* FORMAT SCHEDULE */

  const dateText = formatSchedule(
    roomData.finalScheduledDate,
    roomData.finalScheduledTime
  );


  /* DISPLAY WINNING DATE */

  const title =
    document.createElement("h2");

  title.textContent =
    winningIdea.title;

  const description =
    document.createElement("p");

  description.textContent =
    winningIdea.description || "";

  const dateTime =
    document.createElement("div");

  dateTime.className =
    "concierge-date-time";

  const dateLabel =
    document.createElement("strong");

  dateLabel.textContent =
    dateText;

  dateTime.appendChild(dateLabel);

  conciergeDateCard.replaceChildren(
    title,
    description,
    dateTime
  );


  /* RESPECT ACTIVE SAVE LOCK */

  addToCalendarButton.disabled =
    calendarSaveInProgress;

  addToCalendarButton.style.display =
    "block";

  calendarSaveMessage.style.display =
    "none";

}


/* ==========================================
   SAVE DATE TO CALENDAR
   PRIVATE SURPRISE SUPPORT
========================================== */

async function saveDateToCalendar() {

  /* PREVENT DUPLICATE SAVES */

  if (calendarSaveInProgress) {

    return;
  }


  /* CAPTURE ACTIVE ADVENTURE */

  const roomCode = currentRoomCode;

  const userUid = auth.currentUser?.uid;

  const roomData = currentConciergeRoomData;

  const winningIdea = currentConciergeWinningIdea;


  /* PROTECT COMPLETED ADVENTURES */

  if (
    !roomCode ||
    completedAdventureRoomCode === roomCode
  ) {

    return;
  }


  /* VALIDATE DATE INFORMATION */

  if (!roomData || !winningIdea) {

    alert(
      "We couldn't find the date information."
    );

    return;
  }

  if (
    !roomData.finalScheduledDate ||
    !roomData.finalScheduledTime
  ) {

    alert(
      "The date needs to be scheduled first."
    );

    return;
  }

  if (
    !roomData.player1Uid ||
    !roomData.player2Uid
  ) {

    alert(
      "Both players must join before saving."
    );

    return;
  }


  /* VERIFY PLAYER PERMISSION */

  if (
    !userUid ||
    userUid !== roomData.player1Uid
  ) {

    alert(
      "Only the date planner can add this date."
    );

    return;
  }


  /* IDENTIFY REVEAL MODE */

  const isSurprise =
    roomData.revealMode === "surprise";


  /* LOCK CALENDAR SAVING */

  calendarSaveInProgress = true;

  addToCalendarButton.disabled = true;


  try {

    const calendarEventRef = doc(
      db,
      "calendarEvents",
      roomCode
    );


    /* CHECK FIREBASE FOR EXISTING EVENT */

    const existingEvent =
      await getDocFromServer(calendarEventRef);


    /* VERIFY ACTIVE ADVENTURE */

    if (
      currentRoomCode !== roomCode ||
      auth.currentUser?.uid !== userUid ||
      completedAdventureRoomCode === roomCode
    ) {

      return;
    }


    /* PROTECT EXISTING CALENDAR EVENTS */

    if (existingEvent.exists()) {

      const savedEvent = existingEvent.data();

      if (
        savedEvent.roomCode === roomCode &&
        savedEvent.source === "date-concierge" &&
        savedEvent.status === "scheduled" &&
        savedEvent.player1Uid === roomData.player1Uid &&
        savedEvent.player2Uid === roomData.player2Uid &&
        Array.isArray(savedEvent.participantUids) &&
        savedEvent.participantUids.length === 2 &&
        savedEvent.participantUids.includes(roomData.player1Uid) &&
        savedEvent.participantUids.includes(roomData.player2Uid) &&
        savedEvent.date &&
        savedEvent.time &&
        !Number.isNaN(
          new Date(
            `${savedEvent.date}T${savedEvent.time}`
          ).getTime()
        )
      ) {

        /* LIVE LISTENER HANDLES COMPLETION */

        return;
      }

      throw new Error(
        "An existing calendar event needs to be reviewed."
      );
    }


    /* PARTICIPANTS */

    const participantUids = [
      roomData.player1Uid,
      roomData.player2Uid
    ];


    /* ==========================================
       SAVE REAL DETAILS PRIVATELY
    ========================================== */

    if (isSurprise) {

      const secretDateRef = doc(
        db,
        "datePlannerSecrets",
        roomCode
      );

      await setDoc(
        secretDateRef,
        {
          dateIdeaId: String(winningIdea.id),

          title: winningIdea.title,

          description:
            winningIdea.description || "",

          updatedAt: serverTimestamp()
        },
        { merge: true }
      );

    }


    /* VERIFY ACTIVE ADVENTURE AGAIN */

    if (
      currentRoomCode !== roomCode ||
      auth.currentUser?.uid !== userUid ||
      completedAdventureRoomCode === roomCode
    ) {

      return;
    }


    /* ==========================================
       SHARED CALENDAR INFORMATION
    ========================================== */

    const calendarData = {

      roomCode: roomCode,

      source: "date-concierge",

      status: "scheduled",

      dateIdeaId: isSurprise
        ? null
        : String(winningIdea.id),

      title: isSurprise
        ? "A Sweet Surprise 🎁"
        : winningIdea.title,

      description: isSurprise
        ? "Your person has planned something special for you!"
        : (winningIdea.description || ""),

      date: roomData.finalScheduledDate,

      time: roomData.finalScheduledTime,

      revealMode: roomData.revealMode,

      player1Uid: roomData.player1Uid,

      player2Uid: roomData.player2Uid,

      participantUids,

      createdAt: serverTimestamp(),

      updatedAt: serverTimestamp()

    };


    /* SAVE CALENDAR EVENT */

    await setDoc(
      calendarEventRef,
      calendarData,
      { merge: true }
    );


    /* COMPLETION HANDLED BY LIVE LISTENER */


  } catch (error) {

    console.error(
      "Error saving calendar event:",
      error
    );

    if (
      currentRoomCode === roomCode &&
      auth.currentUser?.uid === userUid &&
      completedAdventureRoomCode !== roomCode
    ) {

      alert(
        "Calendar error:\n" +
        (error.code || "unknown") +
        "\n" +
        error.message
      );

    }

  } finally {

    /* RELEASE SAVE LOCK */

    calendarSaveInProgress = false;

    if (
      currentRoomCode === roomCode &&
      auth.currentUser?.uid === userUid &&
      completedAdventureRoomCode !== roomCode
    ) {

      addToCalendarButton.disabled = false;

    }

  }

}


/* -----------------------------
   ADD TO CALENDAR BUTTON
----------------------------- */

if (addToCalendarButton) {

  addToCalendarButton
    .addEventListener(
      "click",
      async () => {

        await saveDateToCalendar();
      }
    );
}
/* -----------------------------
   FINAL WINNER
----------------------------- */

async function showFinalResult(
  roomData
) {

  /* PROTECT COMPLETED ADVENTURE */

  if (
    !currentRoomCode ||
    completedAdventureRoomCode ===
      currentRoomCode
  ) {

    return;
  }

  const requestId = ++finalResultRequestId;
  const resultRoomCode = currentRoomCode;

  hideAllScreens();
  /* CONTROL FINAL SCHEDULING VISIBILITY */

const finalScheduleBox =
  finalDateInput.closest(".schedule-box");

if (finalScheduleBox) {

  finalScheduleBox.style.display =
    roomData.revealMode === "surprise"
      ? "none"
      : "";
}
/* ---------------------------------
   PRIVATE SURPRISE WINNER
--------------------------------- */

if (roomData.revealMode === "surprise") {

  /* PLAYER 2 — KEEP THE SURPRISE */

  if (currentPlayer === "player2") {

    surpriseSchedule.style.display =
      "block";

    renderScheduleState(roomData);

    return;
  }

  /* PLAYER 1 — PRIVATE WINNER */

  try {

    const privateResult =
  await getPrivateSurpriseWinner(
    resultRoomCode
  );

if (
  requestId !== finalResultRequestId ||
  resultRoomCode !== currentRoomCode
) {
  return;
}

    if (privateResult.status === "waiting") {

      showWaitingScreen();

      return;
    }

    if (privateResult.status === "no_matches") {

      finalResult.style.display = "block";

      winningDate.textContent =
        "No mutual matches were found.";

      return;
    }

    if (privateResult.status === "winner") {

      const winner = allDateIdeas.find(
        idea =>
          idea.id ===
          privateResult.winningDateIds[0]
      );

      if (!winner) {
        throw new Error(
          "Private winning date not found."
        );
      }

      if (
        roomData.finalScheduledDate &&
        roomData.finalScheduledTime
      ) {

        showConcierge(
          roomData,
          winner
        );

        return;
      }

      finalResult.style.display = "block";

      const card =
        document.createElement("div");

      card.className = "match-card";

      const title =
        document.createElement("h2");

      title.textContent = winner.title;

      const description =
        document.createElement("p");

      description.textContent =
        winner.description;

      card.append(title, description);

      winningDate.replaceChildren(card);

      renderScheduleState(roomData);

      return;
    }

/* ---------------------------------
   PRIVATE TIE SELECTION
--------------------------------- */

if (privateResult.status === "tie") {

  const secretRef = doc(
    db,
    "datePlannerSecrets",
    currentRoomCode
  );

  const secretSnap =
    await getDoc(secretRef);

  if (
  requestId !== finalResultRequestId ||
  resultRoomCode !== currentRoomCode
) {
  return;
}
  const tiedIdeas =
    allDateIdeas.filter(
      idea =>
        privateResult.winningDateIds.includes(
          idea.id
        )
    );

  if (tiedIdeas.length === 0) {
    throw new Error(
      "No tied date ideas were found."
    );
  }

  /* RESTORE PREVIOUS PRIVATE SELECTION */

  const savedWinner =
    secretSnap.exists()
      ? tiedIdeas.find(
          idea =>
            idea.id ===
            secretSnap.data().dateIdeaId
        )
      : null;

  if (savedWinner) {

    if (
      roomData.finalScheduledDate &&
      roomData.finalScheduledTime
    ) {

      showConcierge(
        roomData,
        savedWinner
      );

      return;
    }

    finalResult.style.display = "block";

    winningDate.innerHTML = `
      <div class="match-card">
        <h2>${savedWinner.title}</h2>
        <p>${savedWinner.description}</p>
      </div>
    `;

    renderScheduleState(roomData);

    return;
  }

  /* DISPLAY PRIVATE TIED OPTIONS */

  finalResult.style.display = "block";

  winningDate.innerHTML = `
    <p>
      You have a tie! 💕
      Secretly choose which date
      you'd like to plan.
    </p>
  `;

  tiedIdeas.forEach(winner => {

    const card =
      document.createElement("div");

    card.className = "match-card";

    card.innerHTML = `
      <h2>${winner.title}</h2>

      <p>${winner.description}</p>

      <button class="choose-tie-winner">
        Choose This Date
      </button>
    `;

    const chooseButton =
      card.querySelector(
        ".choose-tie-winner"
      );

    chooseButton.addEventListener(
      "click",
      async () => {

       /* VERIFY ACTIVE ADVENTURE */

if (
  resultRoomCode !== currentRoomCode ||
  completedAdventureRoomCode === resultRoomCode ||
  requestId !== finalResultRequestId
) {

  return;
}

const tieButtons =
  winningDate.querySelectorAll(
    ".choose-tie-winner"
  );
        try {

          tieButtons.forEach(button => {
            button.disabled = true;
          });

          /* SAVE THE WINNER PRIVATELY */

          await setDoc(
            secretRef,
            {
              dateIdeaId: String(winner.id),

              title: winner.title,

              description:
                winner.description || "",

              updatedAt: serverTimestamp()
            },
            { merge: true }
          );

          /* REFRESH THE RESULT */

        /* PROTECT AGAINST OLD ADVENTURE REQUESTS */

if (
  resultRoomCode !== currentRoomCode ||
  completedAdventureRoomCode === resultRoomCode
) {

  return;
}

/* REFRESH THE CORRECT ROOM */

const latestRoom = await getDoc(
  doc(
    db,
    "datePlannerRooms",
    resultRoomCode
  )
);

/* VERIFY ADVENTURE IS STILL ACTIVE */

if (
  resultRoomCode !== currentRoomCode ||
  completedAdventureRoomCode === resultRoomCode ||
  !latestRoom.exists()
) {

  return;
}

await showFinalResult(
  latestRoom.data()
);

        } catch (error) {

          console.error(
            "Private tie selection error:",
            error
          );

          alert(
            "Unable to save your surprise date:\n" +
            error.message
          );

          tieButtons.forEach(button => {
            button.disabled = false;
          });
        }
      }
    );

    winningDate.appendChild(card);
  });

  return;
}

    throw new Error(
      "Unexpected private winner response."
    );

  } catch (error) {

  if (
    requestId !== finalResultRequestId ||
    resultRoomCode !== currentRoomCode
  ) {
    return;
  }

  console.error(
    "Private winner error:",
    error
  );

  finalResult.style.display = "block";

  winningDate.textContent =
    "We couldn't calculate your surprise date yet.";

  return;
}
}
  const matches =
    getMutualMatches(
      roomData
    );

  const player1Rankings =
    roomData.player1Rankings ||
    {};

  const player2Rankings =
    roomData.player2Rankings ||
    {};

  const scoredDates =
    matches
      .map(
        (idea) => {

          const rank1 =
            player1Rankings[
              idea.id
            ];

          const rank2 =
            player2Rankings[
              idea.id
            ];

          if (
            typeof rank1 !==
              "number" ||
            typeof rank2 !==
              "number"
          ) {

            return null;
          }

          return {
            ...idea,

            score:
              rank1 +
              rank2
          };
        }
      )
      .filter(Boolean);

  if (
    scoredDates.length === 0
  ) {

    finalResult.style.display =
      "block";

    winningDate.innerHTML = `
      <p>
        We couldn't calculate
        a winner.
      </p>
    `;

    return;
  }

  const bestScore =
    Math.min(
      ...scoredDates.map(
        (idea) =>
          idea.score
      )
    );

  const winners =
    scoredDates.filter(
      (idea) =>
        idea.score ===
        bestScore
    );


  /* FINAL DATE ALREADY CHOSEN */

  if (
    roomData.finalDateId
  ) {

    const finalWinner =
      scoredDates.find(
        (idea) =>
          idea.id ===
          roomData.finalDateId
      );

    if (finalWinner) {

      if (
  roomData.finalScheduledDate &&
  roomData.finalScheduledTime &&
  currentPlayer === "player1"
) {

  showConcierge(
    roomData,
    finalWinner
  );

  return;
}
      
      if (
        roomData.revealMode ===
          "surprise" &&
        currentPlayer ===
          "player2"
      ) {

        surpriseSchedule.style.display =
          "block";

        renderScheduleState(
          roomData
        );

        return;
      }

      finalResult.style.display =
        "block";

      winningDate.innerHTML = `

        <div class="match-card">

          <h2>
            ${finalWinner.title}
          </h2>

          <p>
            ${finalWinner.description}
          </p>

        </div>
      `;

      renderScheduleState(
        roomData
      );

      return;
    }
  }


  /* ONE CLEAR WINNER */

  if (
    winners.length === 1
  ) {

    const winner =
      winners[0];

      
    if (
  roomData.finalScheduledDate &&
  roomData.finalScheduledTime &&
  currentPlayer === "player1"
) {

  showConcierge(
    roomData,
    winner
  );

  return;
}
    if (
      roomData.revealMode ===
        "surprise" &&
      currentPlayer ===
        "player2"
    ) {

      surpriseSchedule.style.display =
        "block";

      renderScheduleState(
        roomData
      );

      return;
    }

    finalResult.style.display =
      "block";

    winningDate.innerHTML = `

      <div class="match-card">

        <h2>
          ${winner.title}
        </h2>

        <p>
          ${winner.description}
        </p>

      </div>
    `;

    renderScheduleState(
      roomData
    );

    return;
  }


  /* THERE IS A TIE */

  if (
    roomData.revealMode ===
      "surprise" &&
    currentPlayer ===
      "player2"
  ) {

    surpriseSchedule.style.display =
      "block";

    renderScheduleState(
      roomData
    );

    return;
  }


  /* SHARED MODE PLAYER 2 */

  if (
    currentPlayer ===
      "player2"
  ) {

    finalResult.style.display =
      "block";

    winningDate.innerHTML = `

      <div class="match-card">

        <h2>
          You have a tie 💕
        </h2>

        <p>
          Your person is choosing
          between your shared
          favourites.
        </p>

      </div>
    `;

    return;
  }

/* PLAYER 1 BREAKS TIE */

  finalResult.style.display =
    "block";

  winningDate.innerHTML = `

    <p>
      You have a tie!
      Choose which date
      you'd like to plan.
    </p>
  `;

  winners.forEach(
    (winner) => {

      const card =
        document.createElement(
          "div"
        );

      card.classList.add(
        "match-card"
      );

      card.innerHTML = `

        <h2>
          ${winner.title}
        </h2>

        <p>
          ${winner.description}
        </p>

        <button
          class="choose-tie-winner"
        >
          Choose This Date
        </button>
      `;

      const chooseButton =
        card.querySelector(
          ".choose-tie-winner"
        );

      chooseButton.addEventListener(
        "click",
        async () => {

          /* VERIFY ACTIVE ADVENTURE */

          if (
            resultRoomCode !== currentRoomCode ||
            completedAdventureRoomCode === resultRoomCode ||
            requestId !== finalResultRequestId
          ) {

            return;
          }

          try {

            chooseButton.disabled =
              true;

            const roomRef =
              doc(
                db,
                "datePlannerRooms",
                resultRoomCode
              );

            await updateDoc(
              roomRef,
              {
                finalDateId:
                  winner.id
              }
            );

          } catch (error) {

            console.error(
              "Error choosing tie winner:",
              error
            );

            alert(
              "Firebase error:\n" +
              (error.code ||
                "unknown") +
              "\n" +
              error.message
            );

            chooseButton.disabled =
              false;
          }
        }
      );

      winningDate.appendChild(
        card
      );
    }
  );
}

/* -----------------------------
   CHECK IF BOTH FINISHED
----------------------------- */

async function checkForMatches() {

  const roomRef =
    doc(
      db,
      "datePlannerRooms",
      currentRoomCode
    );

  const roomSnap =
    await getDoc(
      roomRef
    );

  if (
    !roomSnap.exists()
  ) {

    return false;
  }

  const roomData =
    roomSnap.data();

  return (
    roomData.player1Finished === true &&
    roomData.player2Finished === true
  );
}
/* -----------------------------
   YES / NO CHOICE
----------------------------- */

async function chooseDate(
  choice
) {

  try {

    yesButton.disabled =
      true;

    noButton.disabled =
      true;

    await saveChoice(
      choice
    );

    currentDateIndex++;

    if (
      currentDateIndex >=
      dateIdeas.length
    ) {

      await finishPlayer();

      return;
    }

    showDateIdea();

  } catch (error) {

    console.error(
      "Error saving choice:",
      error
    );

    alert(
      "Firebase error:\n" +
      (error.code ||
        "unknown") +
      "\n" +
      error.message
    );

  } finally {

    yesButton.disabled =
      false;

    noButton.disabled =
      false;
  }
}


/* -----------------------------
   SHOW JOIN SCREEN
----------------------------- */

showJoinButton
  .addEventListener(
    "click",
    () => {

      hideAllScreens();

      roomCodeInput.value =
        "";

      joinScreen.style.display =
        "block";

      roomCodeInput.focus();
    }
  );


/* -----------------------------
   BACK BUTTON
----------------------------- */

backButton
  .addEventListener(
    "click",
    () => {

      hideAllScreens();

      intro.style.display =
        "block";
    }
  );


/* -----------------------------
   CREATE ROOM
----------------------------- */

createButton
  .addEventListener(
    "click",
    async () => {

      try {

        const user =
          await getSignedInUser();
        
/* VERIFY COUPLE CONNECTION */

const verifiedCouple =
  await getVerifiedCouple(user);
        
        if (
          allDateIdeas.length ===
          0
        ) {

          await loadAllDateIdeas();
        }

        let roomCode;
        let roomExists =
          true;

        while (
          roomExists
        ) {

          roomCode =
            generateRoomCode();

          const testRoomRef =
            doc(
              db,
              "datePlannerRooms",
              roomCode
            );

          const testRoomSnap =
            await getDoc(
              testRoomRef
            );

          roomExists =
            testRoomSnap.exists();
        }

        const roomRef =
          doc(
            db,
            "datePlannerRooms",
            roomCode
          );

        await setDoc(
          roomRef,
          {

            createdAt:
              serverTimestamp(),

            player1Uid: user.uid,

player2Uid: null,

...(verifiedCouple
  ? { coupleId: verifiedCouple.coupleId }
  : {}),

            player1Finished:
              false,

            player2Finished:
              false,

            player1Choices:
              {},

            player2Choices:
              {},

            player1Rankings:
              {},

            player2Rankings:
              {},

            rankingFinished1:
              false,

            rankingFinished2:
              false,

            selectedDateIds:
              [],

            revealMode:
              null,

            finalDateId:
              null,

            finalScheduledDate:
              null,

            finalScheduledTime:
              null,

            filters:
              null
          }
        );

        currentRoomCode =
          roomCode;

        currentPlayer =
          "player1";

        hideAllScreens();

        revealModeScreen.style.display =
          "block";

      } catch (error) {

        console.error(
          "Error creating room:",
          error
        );

        alert(
          "Firebase error:\n" +
          (error.code ||
            "unknown") +
          "\n" +
          error.message
        );
      }
    }
  );


/* -----------------------------
   REVEAL MODE
----------------------------- */

surpriseModeButton
  .addEventListener(
    "click",
    async () => {

      try {

        const roomRef =
          doc(
            db,
            "datePlannerRooms",
            currentRoomCode
          );

        await updateDoc(
          roomRef,
          {
            revealMode:
              "surprise"
          }
        );

        showFilterScreen();

      } catch (error) {

        console.error(
          "Error saving reveal mode:",
          error
        );

        alert(
          "Firebase error:\n" +
          (error.code ||
            "unknown") +
          "\n" +
          error.message
        );
      }
    }
  );


sharedModeButton
  .addEventListener(
    "click",
    async () => {

      try {

        const roomRef =
          doc(
            db,
            "datePlannerRooms",
            currentRoomCode
          );

        await updateDoc(
          roomRef,
          {
            revealMode:
              "shared"
          }
        );

        showFilterScreen();

      } catch (error) {

        console.error(
          "Error saving reveal mode:",
          error
        );

        alert(
          "Firebase error:\n" +
          (error.code ||
            "unknown") +
          "\n" +
          error.message
        );
      }
    }
  );


/* -----------------------------
   PLAYER 1 SAVES FILTERS
----------------------------- */

startFilteredGameButton
  .addEventListener(
    "click",
    async () => {

      try {

        const filters = {

          budget:
            budgetFilter.value,

          energy:
            energyFilter.value,

          setting:
            settingFilter.value
        };

        if (
          allDateIdeas.length ===
          0
        ) {

          await loadAllDateIdeas();
        }

        applyFilters(
          filters
        );

        if (
          dateIdeas.length <
          DATES_PER_ROUND
        ) {

          alert(
            `That combination only has ${dateIdeas.length} date ideas right now. Try choosing Any for one of the filters so we can give you a full 12-date round.`
          );

          return;
        }

        const selectedDates =
          chooseTwelveDates(
            dateIdeas
          );

        const selectedDateIds =
          selectedDates.map(
            (idea) =>
              idea.id
          );

        const roomRef =
          doc(
            db,
            "datePlannerRooms",
            currentRoomCode
          );

        await updateDoc(
          roomRef,
          {
            filters:
              filters,

            selectedDateIds:
              selectedDateIds
          }
        );
try {

    await createGameInvitation(currentRoomCode);

} catch (invitationError) {

    console.error(
        "Unable to create partner invitation:",
        invitationError
    );

    alert(
        "Your game is ready, but we couldn't send your partner an invitation. You can still share your room code."
    );

}
        await openGame(
          currentRoomCode,
          "player1"
        );

      } catch (error) {

        console.error(
          "Error saving filters:",
          error
        );

        alert(
          "Firebase error:\n" +
          (error.code ||
            "unknown") +
          "\n" +
          error.message
        );
      }
    }
  );


/* -----------------------------
   JOIN ROOM
----------------------------- */

joinButton
  .addEventListener(
    "click",
    async () => {

    const invitationCode =
    new URLSearchParams(
        window.location.search
    ).get("room");

const enteredCode =
    (
        invitationCode ||
        roomCodeInput.value
    )
    .trim()
    .toUpperCase();

      if (
        !enteredCode
      ) {

        alert(
          "Enter your date code first."
        );

        return;
      }

      try {

        const user =
          await getSignedInUser();

        if (
          allDateIdeas.length ===
          0
        ) {

          await loadAllDateIdeas();
        }

        const roomRef =
          doc(
            db,
            "datePlannerRooms",
            enteredCode
          );

        const roomSnap =
          await getDoc(
            roomRef
          );

        if (
          !roomSnap.exists()
        ) {

          alert(
            "That date code doesn't exist."
          );

          return;
        }

        const roomData =
          roomSnap.data();

        /* =====================================
   VERIFY CONNECTED PARTNER
===================================== */

if (roomData.coupleId) {

  const verifiedCouple =
    await getVerifiedCouple(user);

  if (
    !verifiedCouple ||

    verifiedCouple.coupleId !==
      roomData.coupleId ||

    verifiedCouple.partnerUid !==
      roomData.player1Uid
  ) {

    alert(
      "This game belongs to another couple."
    );

    return;
  }
}

        if (
          roomData.player1Uid ===
          user.uid
        ) {

          alert(
            "Open this date code in your partner's browser or device."
          );

          return;
        }

        if (
          roomData.player2Uid &&
          roomData.player2Uid !==
            user.uid
        ) {

          alert(
            "This date room already has two players."
          );

          return;
        }

        if (
          !roomData.filters ||
          !roomData.selectedDateIds ||
          roomData.selectedDateIds.length !==
            DATES_PER_ROUND
        ) {

          alert(
            "Your partner is still setting up the date round. Try again in a moment."
          );

          return;
        }

        if (
          !roomData.player2Uid
        ) {

          await updateDoc(
            roomRef,
            {
              player2Uid:
                user.uid
            }
          );
        }
        
/* MARK INVITATION AS IN PROGRESS */

if (roomData.coupleId) {

    try {

        await updateGameInvitationStatus(
            enteredCode,
            "in-progress"
        );

    } catch (invitationError) {

        console.error(
            "Unable to update game invitation:",
            invitationError
        );

    }

}
        await openGame(
          enteredCode,
          "player2"
        );

      } catch (error) {

        console.error(
          "Error joining room:",
          error
        );

        alert(
          "Firebase error:\n" +
          (error.code ||
            "unknown") +
          "\n" +
          error.message
        );
      }
    }
  );


/* -----------------------------
   SAVE AVAILABILITY
----------------------------- */

async function saveAvailability(
  dateValue,
  timeValue
) {

  if (
    !dateValue ||
    !timeValue
  ) {

    alert(
      "Choose both a date and a time."
    );

    return false;
  }

  const roomRef =
    doc(
      db,
      "datePlannerRooms",
      currentRoomCode
    );

  const dateField =
    currentPlayer ===
      "player1"

      ? "player1Date"

      : "player2Date";

  const timeField =
    currentPlayer ===
      "player1"

      ? "player1Time"

      : "player2Time";

  await updateDoc(
    roomRef,
    {
      [dateField]:
        dateValue,

      [timeField]:
        timeValue
    }
  );

  return true;
}


/* -----------------------------
   SAVE NORMAL SCHEDULE
----------------------------- */

saveFinalScheduleButton
  .addEventListener(
    "click",
    async () => {

      try {

        const saved =
          await saveAvailability(
            finalDateInput.value,
            finalTimeInput.value
          );

        if (saved) {

          finalScheduleMessage.style.display =
            "block";
        }

      } catch (error) {

        console.error(
          "Error saving availability:",
          error
        );

        alert(
          "Firebase error:\n" +
          (error.code ||
            "unknown") +
          "\n" +
          error.message
        );
      }
    }
  );


/* -----------------------------
   SAVE SURPRISE SCHEDULE
----------------------------- */

saveSurpriseScheduleButton
  .addEventListener(
    "click",
    async () => {

      try {

        const saved =
          await saveAvailability(
            surpriseDateInput.value,
            surpriseTimeInput.value
          );

        if (saved) {

          surpriseScheduleMessage.style.display =
            "block";
        }

      } catch (error) {

        console.error(
          "Error saving availability:",
          error
        );

        alert(
          "Firebase error:\n" +
          (error.code ||
            "unknown") +
          "\n" +
          error.message
        );
      }
    }
  );


/* -----------------------------
   ENTER KEY
----------------------------- */

roomCodeInput
  .addEventListener(
    "keydown",
    (event) => {

      if (
        event.key ===
        "Enter"
      ) {

        joinButton.click();
      }
    }
  );


/* -----------------------------
   YES BUTTON
----------------------------- */

yesButton
  .addEventListener(
    "click",
    async () => {

      await chooseDate(
        true
      );
    }
  );


/* -----------------------------
   NO BUTTON
----------------------------- */

noButton
  .addEventListener(
    "click",
    async () => {

      await chooseDate(
        false
      );
    }
  );

/* ==========================================
   AUTOMATIC PARTNER GAME JOIN
   ADVENTURE RESUME SUPPORT
========================================== */

async function autoJoinPartnerGame() {

  /* READ ADVENTURE URL */

  const params = new URLSearchParams(
    window.location.search
  );

  const requestedRoom =
    params.get("room");

  if (!requestedRoom) {

    return;
  }

  const roomCode =
    requestedRoom.trim().toUpperCase();


  /* VALIDATE ROOM CODE */

  if (!/^[A-HJ-NP-Z2-9]{6}$/.test(roomCode)) {

    alert("Invalid game invitation.");

    return;
  }


  /* WAIT FOR FIREBASE AUTHENTICATION */

  await auth.authStateReady();

  const user = auth.currentUser;

  if (!user || user.isAnonymous) {

    alert(
      "Please log in to open your adventure."
    );

    return;
  }


  /* VERIFY PARTNER CONNECTION */

  const verifiedCouple =
    await getVerifiedCouple(user);

  if (!verifiedCouple) {

    alert(
      "You need an active partner connection."
    );

    return;
  }


  /* LOAD ADVENTURE */

  const roomRef = doc(
    db,
    "datePlannerRooms",
    roomCode
  );

  const roomSnap =
    await getDocFromServer(roomRef);

  if (!roomSnap.exists()) {

    alert(
      "This adventure could not be found."
    );

    return;
  }

  const roomData = roomSnap.data();


  /* VERIFY ADVENTURE ACCESS */

  if (
    roomData.coupleId !== verifiedCouple.coupleId ||
    roomData.accessRevoked === true ||
    roomData.selectedDateIds?.length !== DATES_PER_ROUND ||
    auth.currentUser?.uid !== user.uid
  ) {

    alert(
      "This adventure is unavailable."
    );

    return;
  }


  /* ==========================================
     PLAYER 1 — RESUME OWN ADVENTURE
  ========================================== */

  if (
    roomData.player1Uid === user.uid &&
    (
      roomData.player2Uid === null ||
      roomData.player2Uid === verifiedCouple.partnerUid
    )
  ) {

    await openGame(
      roomCode,
      "player1"
    );

    return;
  }


  /* ==========================================
     PLAYER 2 — RESUME EXISTING ADVENTURE
  ========================================== */

  if (
    roomData.player2Uid === user.uid &&
    roomData.player1Uid === verifiedCouple.partnerUid
  ) {

    /* REPAIR INTERRUPTED INVITATION UPDATE */

    try {

      await updateGameInvitationStatus(
        roomCode,
        "in-progress"
      );

    } catch (invitationError) {

      console.error(
        "Unable to reconcile invitation:",
        invitationError
      );

    }


    /* RESUME SAVED PROGRESS */

    await openGame(
      roomCode,
      "player2"
    );

    return;
  }


  /* ==========================================
     PLAYER 2 — JOIN NEW ADVENTURE
  ========================================== */

  if (
    roomData.player2Uid === null &&
    roomData.player1Uid === verifiedCouple.partnerUid
  ) {

    hideAllScreens();

    joinScreen.style.display =
      "block";

    roomCodeInput.value =
      roomCode;

    joinButton.click();

    return;
  }


  /* REJECT UNAUTHORIZED ACCESS */

  alert(
    "You do not have access to this adventure."
  );

}


/* ==========================================
   OPEN REQUESTED ADVENTURE
========================================== */

autoJoinPartnerGame().catch(error => {

  console.error(
    "Unable to open adventure:",
    error
  );

  alert(
    "Unable to open your adventure. Please try again."
  );

});
