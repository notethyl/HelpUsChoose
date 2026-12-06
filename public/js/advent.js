(() => {
  const grid = document.getElementById("calendar-grid");
  const dialog = document.getElementById("day-dialog");
  const closeButton = document.getElementById("close-day");
  const closeSecondaryButton = document.getElementById("close-day-secondary");
  const unlockButton = document.getElementById("unlock-day");
  const lockTarget = document.getElementById("large-lock");
  const reward = document.getElementById("reward");
  const challengePanel = document.getElementById("challenge");
  const challengeForm = document.getElementById("challenge-form");
  const challengeQuestion = document.getElementById("challenge-question");
  const challengeTitle = document.getElementById("challenge-title");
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
      // Keep the reveal visible for this page session if storage is unavailable.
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

  function setRewardIcon(container, value) {
    container.replaceChildren();
    const iconValue = String(value ?? "").trim();

    if (/\.(png|jpe?g|gif|webp|svg)([?#].*)?$/i.test(iconValue)) {
      const image = document.createElement("img");
      image.src = iconValue.startsWith("/") ? iconValue : "/" + iconValue.replace(/^\/+/, "");
      image.alt = "";
      image.decoding = "async";
      container.appendChild(image);
    } else {
      container.textContent = iconValue;
    }
  }

  function openDay(day) {
    const entry = days.get(day) || { day, unlocked: false };
    const available = isUnlocked(entry);
    const revealed = available && revealedDays.has(day);
    const challengeForDay = getChallenge(entry);
    challengeTitle.hidden = !(challengeForDay && entry.title && !revealed);
    challengeTitle.textContent = challengeTitle.hidden ? "" : entry.title;

    document.getElementById("dialog-day").textContent = String(day).padStart(2, "0");
    document.getElementById("dialog-kicker").textContent = "";
    lockTarget.innerHTML = lockSvg(available);
    lockTarget.classList.toggle("broken", available);
    reward.hidden = true;
    challengePanel.hidden = true;
    challengeAnswer.value = "";
    message.textContent = "";
    unlockButton.disabled = false;
    unlockButton.hidden = false;
    unlockButton.textContent = "Unlock.";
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

  function renderRewardDescription(value) {
    const target = document.getElementById("reward-description");
    const source = String(value ?? "");
    const marker = /\(([A-Za-z])\)/g;
    const plainText = source.replace(marker, "$1");
    marker.lastIndex = 0;

    target.replaceChildren();
    target.setAttribute("aria-label", plainText);

    let cursor = 0;
    let index = 0;
    let match;

    while ((match = marker.exec(source)) !== null) {
      target.appendChild(document.createTextNode(source.slice(cursor, match.index)));

      const letter = document.createElement("span");
      letter.className = "secret-letter";
      letter.textContent = match[1];
      letter.style.animationDelay = `${index * 1.35}s`;
      target.appendChild(letter);

      cursor = marker.lastIndex;
      index += 1;
    }

    target.appendChild(document.createTextNode(source.slice(cursor)));
  }

  function showReward(entry) {
    const day = Number(entry.day);
    challengeTitle.hidden = true;
    challengeTitle.textContent = "";
    revealedDays.add(day);
    saveRevealedDays();

    setRewardIcon(document.getElementById("reward-icon"), entry.icon);
    document.getElementById("reward-title").textContent = entry.title;
    renderRewardDescription(entry.description);
    challengePanel.hidden = true;
    reward.hidden = false;
    message.textContent = "";
    lockTarget.innerHTML = lockSvg(true);
    lockTarget.classList.add("broken");
    unlockButton.textContent = "Unlocked.";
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
      const dayStyle = [7, 14, 21].includes(day)
        ? " is-important"
        : day === 25
          ? " is-christmas"
          : day >= 26 && day <= 31
            ? " is-evil"
            : "";
      button.className = "day-tile" + dayStyle + (revealed ? " is-revealed" : available ? " is-unlocked" : "");
      button.setAttribute("aria-label", revealed
        ? "December " + day + ", revealed reward: " + entry.title
        : "December " + day + (available ? ", unlocked but unopened" : ", locked"));

      if (revealed) {
        const icon = document.createElement("span");
        icon.className = "tile-reward-icon";
        setRewardIcon(icon, entry.icon);
        button.appendChild(icon);
      } else {
        const number = document.createElement("span");
        number.className = "day-number";
        number.textContent = String(day).padStart(2, "0");
        button.appendChild(number);

        const lock = document.createElement("span");
        lock.className = "tile-lock";
        lock.innerHTML = lockSvg(available);
        button.appendChild(lock);
      }

      button.addEventListener("click", () => openDay(day));
      grid.appendChild(button);
    }
  }

  closeButton.addEventListener("click", () => dialog.close());
  closeSecondaryButton.addEventListener("click", () => dialog.close());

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
      message.textContent = "Not quite. Try again.";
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
    });
})();
