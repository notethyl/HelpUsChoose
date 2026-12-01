(() => {
  const grid = document.getElementById("calendar-grid");
  const dialog = document.getElementById("day-dialog");
  const closeButton = document.getElementById("close-day");
  const unlockButton = document.getElementById("unlock-day");
  const lockTarget = document.getElementById("large-lock");
  const reward = document.getElementById("reward");
  const challengePanel = document.getElementById("challenge");
  const challengeForm = document.getElementById("challenge-form");
  const challengeQuestion = document.getElementById("challenge-question");
  const challengeAnswer = document.getElementById("challenge-answer");
  const message = document.getElementById("response-message");
  const revealedStorageKey = "help-us-choose-advent-revealed";

  const lockSvg = broken => broken
    ? '<svg viewBox="0 0 64 72" fill="none" aria-hidden="true"><path d="M18 31v-9C18 10 25 4 34 4c8 0 14 5 15 13" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><path d="m44 5 8 10-11 5" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><rect x="8" y="29" width="48" height="38" rx="4" fill="currentColor" opacity=".18" stroke="currentColor" stroke-width="3"/><path d="m33 39-8 10 8 3-5 9 13-14-8-2 5-6" fill="currentColor"/></svg>'
    : '<svg viewBox="0 0 64 72" fill="none" aria-hidden="true"><rect x="9" y="29" width="46" height="38" rx="4" fill="currentColor" opacity=".18" stroke="currentColor" stroke-width="3"/><path d="M19 29V19C19 8 25 4 32 4s13 4 13 15v10" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><circle cx="32" cy="46" r="4" fill="currentColor"/><path d="M32 49v8" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>';

  let days = new Map();
  let revealedDays = new Set();

  try {
    const saved = JSON.parse(localStorage.getItem(revealedStorageKey) || "[]");
    if (Array.isArray(saved)) revealedDays = new Set(saved.map(Number).filter(day => day >= 1 && day <= 31));
  } catch {
    revealedDays = new Set();
  }

  function saveRevealedDays() {
    try {
      localStorage.setItem(revealedStorageKey, JSON.stringify([...revealedDays]));
    } catch {
      // The reveal remains visible for this page session if storage is unavailable.
    }
  }

  function isUnlocked(entry) {
    return entry?.unlocked === true && Boolean(entry.title && entry.description && entry.icon);
  }

  function getChallenge(entry) {
    const challenge = entry?.challenge;
    if (!challenge || typeof challenge !== "object" || !challenge.question?.trim()) return null;

    const answers = [challenge.answer, ...(Array.isArray(challenge.acceptedAnswers) ? challenge.acceptedAnswers : [])]
      .filter(answer => typeof answer === "string" && answer.trim())
      .map(normalizeAnswer);

    return answers.length ? { question: challenge.question, answers } : null;
  }

  function normalizeAnswer(value) {
    return String(value ?? "").trim().replace(/\s+/g, " ").toLocaleLowerCase();
  }

  function openDay(day) {
    const entry = days.get(day) || { day, unlocked: false };
    const available = isUnlocked(entry);
    const revealed = available && revealedDays.has(day);

    document.getElementById("dialog-day").textContent = "DAY " + String(day).padStart(2, "0");
    document.getElementById("dialog-code").textContent = "DEC // " + String(day).padStart(2, "0");
    document.getElementById("dialog-kicker").textContent = revealed ? "ENTRY RECOVERED" : available ? "ENTRY AVAILABLE" : "SEALED ENTRY";
    lockTarget.innerHTML = lockSvg(available);
    lockTarget.classList.toggle("broken", available);
    reward.hidden = true;
    challengePanel.hidden = true;
    challengeAnswer.value = "";
    message.textContent = "";
    unlockButton.disabled = false;
    unlockButton.hidden = false;
    unlockButton.textContent = "UNLOCK.";
    dialog.dataset.day = String(day);

    if (revealed) showReward(entry);
    dialog.showModal();
  }

  function showChallenge(challenge) {
    challengeQuestion.textContent = challenge.question;
    challengePanel.hidden = false;
    reward.hidden = true;
    unlockButton.hidden = true;
    message.textContent = "";
    challengeAnswer.value = "";
    challengeAnswer.focus();
  }

  function showReward(entry) {
    const day = Number(entry.day);
    revealedDays.add(day);
    saveRevealedDays();

    document.getElementById("reward-icon").textContent = entry.icon;
    document.getElementById("reward-title").textContent = entry.title;
    document.getElementById("reward-description").textContent = entry.description;
    challengePanel.hidden = true;
    reward.hidden = false;
    message.textContent = "";
    document.getElementById("dialog-kicker").textContent = "ENTRY RECOVERED";
    lockTarget.innerHTML = lockSvg(true);
    lockTarget.classList.add("broken");
    unlockButton.textContent = "UNLOCKED.";
    unlockButton.disabled = true;
    unlockButton.hidden = false;
    renderCalendar();
  }

  function renderCalendar() {
    grid.innerHTML = "";

    for (let day = 1; day <= 31; day += 1) {
      const entry = days.get(day) || { day, unlocked: false };
      const available = isUnlocked(entry);
      const revealed = available && revealedDays.has(day);
      const button = document.createElement("button");
      button.type = "button";
      button.className = "day-tile" + (revealed ? " is-revealed" : available ? " is-unlocked" : "");
      button.setAttribute("aria-label", revealed
        ? "December " + day + ", revealed reward: " + entry.title
        : "December " + day + (available ? ", unlocked but unopened" : ", locked"));

      if (revealed) {
        const icon = document.createElement("span");
        icon.className = "tile-reward-icon";
        icon.textContent = entry.icon;
        button.appendChild(icon);

        const state = document.createElement("span");
        state.className = "tile-state";
        state.textContent = "REVEALED";
        button.appendChild(state);
      } else {
        const number = document.createElement("span");
        number.className = "day-number";
        number.textContent = String(day).padStart(2, "0");
        button.appendChild(number);

        const lock = document.createElement("span");
        lock.className = "tile-lock";
        lock.innerHTML = lockSvg(available);
        button.appendChild(lock);

        const state = document.createElement("span");
        state.className = "tile-state";
        state.textContent = available ? "UNOPENED" : "LOCKED";
        button.appendChild(state);
      }

      button.addEventListener("click", () => openDay(day));
      grid.appendChild(button);
    }
  }

  closeButton.addEventListener("click", () => dialog.close());

  unlockButton.addEventListener("click", () => {
    const entry = days.get(Number(dialog.dataset.day));
    if (!isUnlocked(entry)) {
      message.textContent = "Patience.";
      return;
    }

    const challenge = getChallenge(entry);
    if (challenge) showChallenge(challenge);
    else showReward(entry);
  });

  challengeForm.addEventListener("submit", event => {
    event.preventDefault();
    const entry = days.get(Number(dialog.dataset.day));
    const challenge = getChallenge(entry);
    if (!isUnlocked(entry) || !challenge) return;

    if (challenge.answers.includes(normalizeAnswer(challengeAnswer.value))) {
      showReward(entry);
    } else {
      message.textContent = "INCORRECT. TRY AGAIN.";
      challengeAnswer.select();
    }
  });

  dialog.addEventListener("click", event => {
    if (event.target === dialog) dialog.close();
  });

  fetch("/advent.json", { cache: "no-store" })
    .then(response => {
      if (!response.ok) throw new Error("Calendar data unavailable");
      return response.json();
    })
    .then(data => {
      days = new Map((Array.isArray(data.days) ? data.days : []).map(entry => [Number(entry.day), entry]));
      renderCalendar();
    })
    .catch(() => {
      days = new Map();
      renderCalendar();
      document.getElementById("status-text").textContent = "SIGNAL LOST // LOCKS ENGAGED";
    });
})();
