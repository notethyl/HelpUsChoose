(() => {
  const grid = document.getElementById("calendar-grid");
  const dialog = document.getElementById("day-dialog");
  const dialogContent = dialog.querySelector(".dialog-content");
  const dialogActions = document.querySelector(".dialog-actions");
  const dialogDay = document.getElementById("dialog-day");
  const dialogKicker = document.getElementById("dialog-kicker");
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
  const pianoPanel = document.getElementById("piano-game");
  const pianoKeyboard = document.getElementById("piano-keyboard");
  const pianoEntryDisplay = document.getElementById("piano-entry");
  const pianoNoteCount = document.getElementById("piano-note-count");
  const pianoStatus = document.getElementById("piano-status");
  const pianoHint = document.getElementById("piano-hint");
  const pianoHintButton = document.getElementById("piano-hint-button");
  const pianoUndoButton = document.getElementById("piano-undo");
  const pianoClearButton = document.getElementById("piano-clear");
  const pianoReplayButton = document.getElementById("piano-replay");
  const pianoSubmitButton = document.getElementById("piano-submit");
  const message = document.getElementById("response-message");
  const runnerPanel = document.getElementById("runner-game");
  const runnerCanvas = document.getElementById("runner-canvas");
  const runnerContext = runnerCanvas.getContext("2d");
  const runnerStatus = document.getElementById("runner-status");
  const runnerRetry = document.getElementById("runner-retry");
  const runnerNameForm = document.getElementById("runner-name-form");
  const runnerPlayerNameInput = document.getElementById("runner-player-name");
  const runnerScoreSubmit = document.getElementById("runner-score-submit");
  const runnerScoreMessage = document.getElementById("runner-score-message");
  const runnerLeaderboard = document.getElementById("runner-leaderboard");
  const runnerHighscoreList = document.getElementById("runner-highscore-list");
  const runnerReplayButton = document.getElementById("runner-replay");
  const revealedStorageKey = "help-us-choose-advent-revealed";
  const day15ReplacementStorageKey = "help-us-choose-day15-replacement";
  const devModeStorageKey = "help-us-choose-advent-dev-mode";
  const runnerPlayerIdStorageKey = "help-us-choose-runner-player-id";
  const runnerPlayerNameStorageKey = "help-us-choose-runner-player-name";
  const runnerBestStorageKey = "help-us-choose-runner-personal-best";

  function createRunnerPlayerId() {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, character => {
      const random = Math.random() * 16 | 0;
      return (character === "x" ? random : (random & 3 | 8)).toString(16);
    });
  }

  function getRunnerPlayerId() {
    try {
      let playerId = localStorage.getItem(runnerPlayerIdStorageKey);
      if (!/^[0-9a-f-]{36}$/i.test(playerId || "")) {
        playerId = createRunnerPlayerId();
        localStorage.setItem(runnerPlayerIdStorageKey, playerId);
      }
      return playerId;
    } catch {
      return createRunnerPlayerId();
    }
  }

  const runnerPlayerId = getRunnerPlayerId();
  let runnerPlayerName = "";
  let runnerPersonalBest = 0;

  try {
    runnerPlayerName = (localStorage.getItem(runnerPlayerNameStorageKey) || "").trim();
    runnerPersonalBest = Math.max(0, Number(localStorage.getItem(runnerBestStorageKey)) || 0);
  } catch {
    runnerPlayerName = "";
    runnerPersonalBest = 0;
  }

  let runnerPendingScore = 0;
  let runnerHighscores = [];
  let devMode = false;
  let day15ReplacementActive = false;

  try {
    day15ReplacementActive = localStorage.getItem(day15ReplacementStorageKey) === "true";
  } catch {
    day15ReplacementActive = false;
  }

  try {
    devMode = localStorage.getItem(devModeStorageKey) === "true";
  } catch {
    devMode = false;
  }

  const devModeIndicator = document.createElement("p");
  devModeIndicator.className = "dev-mode-indicator";
  devModeIndicator.textContent = "DEVELOPER MODE";
  devModeIndicator.hidden = !devMode;
  document.querySelector(".calendar-header").appendChild(devModeIndicator);

  const runnerImages = {
    player: loadImage("/assets/Scout.png"),
    obstacle: loadImage("/assets/Hoovy.png"),
    ground: loadImage("/assets/ground.png"),
    background: loadImage("/assets/879d5517eb7c548f247c2cee5174e0e4.png")
  };

  const runnerAudio = {
    loss: new Audio("/assets/Loss.wav"),
    win: new Audio("/assets/Win.wav"),
    background: new Audio("/assets/BGmus.mp3"),
    objector: new Audio("/assets/hellisreal.ogg")
  };
  const rewardUnlockAudio = new Map();

  Object.values(runnerAudio).forEach(audio => {
    audio.preload = "auto";
  });
  runnerAudio.background.loop = true;
  runnerAudio.background.volume = 0.7;

  const runnerAssetsReady = Promise.all(Object.values(runnerImages).map(image => new Promise(resolve => {
    if (image.complete) {
      resolve(image.naturalWidth > 0);
      return;
    }
    image.addEventListener("load", () => resolve(true), { once: true });
    image.addEventListener("error", () => resolve(false), { once: true });
  })));

  const lockSvg = broken => broken
    ? '<svg viewBox="0 0 64 72" fill="none" aria-hidden="true"><path d="M18 31v-9C18 10 25 4 34 4c8 0 14 5 15 13" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><path d="m44 5 8 10-11 5" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><rect x="8" y="29" width="48" height="38" rx="4" fill="currentColor" opacity=".18" stroke="currentColor" stroke-width="3"/><path d="m33 39-8 10 8 3-5 9 13-14-8-2 5-6" fill="currentColor"/></svg>'
    : '<svg viewBox="0 0 64 72" fill="none" aria-hidden="true"><rect x="9" y="29" width="46" height="38" rx="4" fill="currentColor" opacity=".18" stroke="currentColor" stroke-width="3"/><path d="M19 29V19C19 8 25 4 32 4s13 4 13 15v10" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><circle cx="32" cy="46" r="4" fill="currentColor"/><path d="M32 49v8" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>';

  let days = new Map();
  let revealedDays = new Set();
  let runnerFrame = 0;
  let runnerRunning = false;
  let runnerEntry = null;
  let runnerConfig = null;
  let runnerState = null;
  let runnerMode = "challenge";
  let pianoEntry = null;
  let pianoConfig = null;
  let pianoSequence = [];
  let pianoAudioContext = null;
  let pianoHintVisible = false;

  const pianoNotes = [
    { name: "C", frequency: 261.63, key: "A", black: false },
    { name: "C#", frequency: 277.18, key: "W", black: true, position: 14.2857 },
    { name: "D", frequency: 293.66, key: "S", black: false },
    { name: "D#", frequency: 311.13, key: "E", black: true, position: 28.5714 },
    { name: "E", frequency: 329.63, key: "D", black: false },
    { name: "F", frequency: 349.23, key: "F", black: false },
    { name: "F#", frequency: 369.99, key: "T", black: true, position: 57.1429 },
    { name: "G", frequency: 392.00, key: "G", black: false },
    { name: "G#", frequency: 415.30, key: "Y", black: true, position: 71.4286 },
    { name: "A", frequency: 440.00, key: "H", black: false },
    { name: "A#", frequency: 466.16, key: "U", black: true, position: 85.7143 },
    { name: "B", frequency: 493.88, key: "J", black: false }
  ];
  const pianoNotesByName = new Map(pianoNotes.map(note => [note.name, note]));
  const pianoNotesByKey = new Map(pianoNotes.map(note => [note.key, note.name]));

  try {
    const saved = JSON.parse(localStorage.getItem(revealedStorageKey) || "[]");
    if (Array.isArray(saved)) revealedDays = new Set(saved.map(Number).filter(day => day >= 1 && day <= 31));
  } catch {
    revealedDays = new Set();
  }

  function loadImage(source) {
    const image = new Image();
    image.src = source;
    return image;
  }

  function saveRevealedDays() {
    try {
      localStorage.setItem(revealedStorageKey, JSON.stringify([...revealedDays]));
    } catch {
      // Keep the reveal visible for this page session if storage is unavailable.
    }
  }

  function isUnlocked(entry) {
    return devMode || (entry?.unlocked === true && Boolean(entry.title && entry.description && entry.icon));
  }

  function getRunnerConfig(entry) {
    const game = entry?.game;
    if (!game || game.type !== "tf2-runner") return null;

    return {
      targetScore: Math.max(100, Math.min(5000, Number(game.targetScore) || 1000))
    };
  }

  function isRevealed(entry, day) {
    return revealedDays.has(day) && (isUnlocked(entry) || Boolean(getRunnerConfig(entry)) || Boolean(getPianoConfig(entry)));
  }

  function getChallenge(entry) {
    const challenge = entry?.challenge;
    if (!challenge || typeof challenge !== "object" || !challenge.question?.trim()) return null;

    const answers = [challenge.answer, ...(Array.isArray(challenge.acceptedAnswers) ? challenge.acceptedAnswers : [])]
      .filter(answer => typeof answer === "string" && answer.trim())
      .map(normalizeAnswer);

    return answers.length ? { question: challenge.question, answers, showQuestion: challenge.showQuestion !== false } : null;
  }

  function normalizeAnswer(value) {
    return String(value ?? "").trim().replace(/\s+/g, " ").toLocaleLowerCase();
  }

  function normalizePianoNote(value) {
    const note = String(value ?? "").trim()
      .replace(/[0-9]/g, "")
      .replace(/♯/g, "#")
      .replace(/♭/g, "b")
      .toUpperCase();
    const flats = { DB: "C#", EB: "D#", GB: "F#", AB: "G#", BB: "A#" };
    return flats[note] || note;
  }

  function getPianoConfig(entry) {
    const puzzle = entry?.pianoPuzzle;
    if (!puzzle || puzzle.enabled === false) return null;

    const rawSequence = Array.isArray(puzzle.sequence)
      ? puzzle.sequence
      : typeof puzzle.sequence === "string"
        ? puzzle.sequence.split(/[\s,;]+/).filter(Boolean)
        : [];
    const sequence = rawSequence.map(normalizePianoNote);
    const configured = sequence.length > 0 &&
      sequence.length === rawSequence.length &&
      sequence.every(note => pianoNotesByName.has(note));

    return {
      sequence,
      configured,
      hint: String(puzzle.hint ?? "").trim()
    };
  }

  function buildPianoKeyboard() {
    pianoKeyboard.replaceChildren();

    pianoNotes.filter(note => !note.black).forEach(note => {
      const key = createPianoKey(note);
      key.classList.add("is-white");
      pianoKeyboard.appendChild(key);
    });

    pianoNotes.filter(note => note.black).forEach(note => {
      const key = createPianoKey(note);
      key.classList.add("is-black");
      key.style.left = note.position + "%";
      pianoKeyboard.appendChild(key);
    });
  }

  function createPianoKey(note) {
    const button = document.createElement("button");
    const noteLabel = document.createElement("span");
    const keyboardLabel = document.createElement("span");

    button.type = "button";
    button.className = "piano-key";
    button.dataset.note = note.name;
    button.setAttribute("aria-label", note.name + " note, keyboard key " + note.key);
    noteLabel.className = "piano-note-label";
    noteLabel.textContent = note.name.replace("#", "♯");
    keyboardLabel.className = "piano-shortcut";
    keyboardLabel.textContent = note.key;
    button.append(noteLabel, keyboardLabel);
    button.addEventListener("click", () => pressPianoNote(note.name));
    return button;
  }

  function playPianoTone(noteName) {
    const note = pianoNotesByName.get(noteName);
    if (!note) return;

    try {
      const AudioContextType = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextType) return;
      if (!pianoAudioContext) pianoAudioContext = new AudioContextType();
      if (pianoAudioContext.state === "suspended") pianoAudioContext.resume();

      const oscillator = pianoAudioContext.createOscillator();
      const gain = pianoAudioContext.createGain();
      const now = pianoAudioContext.currentTime;

      oscillator.type = "triangle";
      oscillator.frequency.setValueAtTime(note.frequency, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.16, now + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
      oscillator.connect(gain);
      gain.connect(pianoAudioContext.destination);
      oscillator.start(now);
      oscillator.stop(now + 0.43);
    } catch {
      // The piano remains usable if Web Audio is unavailable.
    }
  }

  function flashPianoKey(noteName) {
    const key = Array.from(pianoKeyboard.querySelectorAll(".piano-key"))
      .find(button => button.dataset.note === noteName);
    if (!key) return;

    key.classList.add("is-pressed");
    window.setTimeout(() => key.classList.remove("is-pressed"), 150);
  }

  function pressPianoNote(noteName) {
    if (pianoPanel.hidden || !pianoNotesByName.has(noteName)) return;
    pianoSequence.push(noteName);
    renderPianoSequence();
    playPianoTone(noteName);
    flashPianoKey(noteName);
  }

  function renderPianoSequence() {
    pianoEntryDisplay.replaceChildren();

    if (!pianoSequence.length) {
      const empty = document.createElement("span");
      empty.className = "piano-entry-empty";
      empty.textContent = "Your notes will appear here.";
      pianoEntryDisplay.appendChild(empty);
    } else {
      pianoSequence.forEach((noteName, index) => {
        const token = document.createElement("span");
        token.className = "piano-note-token";
        token.textContent = noteName.replace("#", "♯");
        token.setAttribute("aria-label", "Note " + (index + 1) + ": " + noteName);
        pianoEntryDisplay.appendChild(token);
      });
    }

    pianoNoteCount.textContent = pianoSequence.length + (pianoSequence.length === 1 ? " note" : " notes");
    pianoUndoButton.disabled = pianoSequence.length === 0;
    pianoClearButton.disabled = pianoSequence.length === 0;
    pianoReplayButton.disabled = pianoSequence.length === 0;
  }

  function startPianoPuzzle(entry, config) {
    stopRunnerMode();
    stopPianoMode();

    pianoEntry = entry;
    pianoConfig = config;
    pianoSequence = [];
    pianoHintVisible = false;
    pianoHint.textContent = config.hint;
    pianoHint.hidden = true;
    pianoHintButton.hidden = !config.hint;
    pianoSubmitButton.disabled = !config.configured;
    pianoStatus.textContent = config.configured
      ? "Enter the note sequence."
      : "The piano is ready. Its password and hint will be added soon.";

    challengePanel.hidden = true;
    reward.hidden = true;
    lockTarget.hidden = true;
    dialogDay.hidden = true;
    dialogKicker.hidden = true;
    unlockButton.hidden = true;
    dialogActions.hidden = true;
    pianoPanel.hidden = false;
    dialogContent.classList.add("is-piano-active");
    dialog.classList.add("is-piano-active");
    renderPianoSequence();
  }

  function stopPianoMode() {
    pianoPanel.hidden = true;
    pianoHint.hidden = true;
    pianoHintButton.hidden = true;
    dialogContent.classList.remove("is-piano-active");
    dialog.classList.remove("is-piano-active");
    pianoEntry = null;
    pianoConfig = null;
    pianoSequence = [];
    pianoHintVisible = false;
  }

  function replayPianoSequence() {
    if (!pianoSequence.length) return;
    const sequence = [...pianoSequence];
    sequence.forEach((noteName, index) => {
      window.setTimeout(() => {
        playPianoTone(noteName);
        flashPianoKey(noteName);
      }, index * 380);
    });
  }

  function submitPianoSequence() {
    if (!pianoEntry || !pianoConfig?.configured) return;

    const matches = pianoSequence.length === pianoConfig.sequence.length &&
      pianoSequence.every((note, index) => note === pianoConfig.sequence[index]);

    if (matches) {
      showReward(pianoEntry);
      return;
    }

    pianoStatus.textContent = "That sequence doesn't match. Try again.";
    pianoSequence = [];
    renderPianoSequence();
  }

  function setRewardIcon(container, value) {
    container.replaceChildren();
    const iconValues = (Array.isArray(value) ? value : [value])
      .map(item => String(item ?? "").trim())
      .filter(Boolean);

    container.classList.toggle("is-multiple", iconValues.length > 1);

    for (const iconValue of iconValues) {
      if (/\.(png|jpe?g|gif|webp|svg)([?#].*)?$/i.test(iconValue)) {
        const image = document.createElement("img");
        image.src = /^https?:\/\//i.test(iconValue)
          ? iconValue
          : iconValue.startsWith("/") ? iconValue : "/" + iconValue.replace(/^\/+/, "");
        image.alt = "";
        image.decoding = "async";
        container.appendChild(image);
      } else {
        const label = document.createElement("span");
        label.textContent = iconValue;
        container.appendChild(label);
      }
    }
  }

  function playRunnerEffect(audio) {
    try {
      audio.pause();
      audio.currentTime = 0;
      const playback = audio.play();
      if (playback && typeof playback.catch === "function") playback.catch(() => {});
    } catch {
      // Audio is optional if the browser or device blocks playback.
    }
  }

  function playUnlockSound(source) {
    const key = String(source ?? "").trim();
    if (!key) return;

    try {
      let audio = rewardUnlockAudio.get(key);
      if (!audio) {
        const isRemote = key.startsWith("https://") || key.startsWith("http://");
        const audioPath = isRemote || key.startsWith("/") ? key : "/" + key;
        audio = new Audio(audioPath);
        audio.preload = "auto";
        rewardUnlockAudio.set(key, audio);
      }
      playRunnerEffect(audio);
    } catch {
      // Reward audio is optional if the browser blocks playback.
    }
  }

  function startRunnerMusic() {
    try {
      runnerAudio.background.currentTime = 0;
      const playback = runnerAudio.background.play();
      if (playback && typeof playback.catch === "function") playback.catch(() => {});
    } catch {
      // The game remains playable without background music.
    }
  }

  function stopRunnerMusic() {
    runnerAudio.background.pause();
    try {
      runnerAudio.background.currentTime = 0;
    } catch {
      // Ignore media reset errors during cleanup.
    }
  }

  async function runnerRequest(path, options = {}) {
    const headers = { ...(options.headers || {}) };
    if (options.body) headers["content-type"] = "application/json";

    const response = await fetch(path, { ...options, headers });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.error || "The high-score request could not be completed.");
    return payload;
  }

  function renderRunnerHighscores() {
    runnerHighscoreList.replaceChildren();

    if (!runnerHighscores.length) {
      const empty = document.createElement("li");
      empty.className = "runner-highscore-empty";
      empty.textContent = "No scores have been recorded yet.";
      runnerHighscoreList.append(empty);
      return;
    }

    runnerHighscores.forEach(record => {
      const item = document.createElement("li");
      const name = document.createElement("span");
      const score = document.createElement("strong");
      name.className = "runner-highscore-name";
      score.className = "runner-highscore-score";
      name.textContent = record.name;

      if (record.player_id === "seed-scout") {
        score.textContent = "Still going";
        score.classList.add("runner-highscore-still-going");
      } else {
        score.textContent = Number(record.score).toLocaleString() + " points";
      }

      item.append(name, score);
      runnerHighscoreList.append(item);
    });
  }

  async function loadRunnerHighscores() {
    try {
      const result = await runnerRequest(
        "/api/runner/highscores?playerId=" + encodeURIComponent(runnerPlayerId)
      );
      runnerHighscores = Array.isArray(result.highscores) ? result.highscores : [];
      runnerPersonalBest = Math.max(runnerPersonalBest, Number(result.personalBest) || 0);

      try {
        localStorage.setItem(runnerBestStorageKey, String(runnerPersonalBest));
      } catch {
        // The server remains the source of truth if local storage is unavailable.
      }

      renderRunnerHighscores();
    } catch (error) {
      runnerHighscoreList.replaceChildren();
      const item = document.createElement("li");
      item.className = "runner-highscore-empty";
      item.textContent = "High scores could not be loaded: " + error.message;
      runnerHighscoreList.append(item);
    }
  }

  async function submitRunnerHighscore(name) {
    const cleanName = String(name || "").trim();
    if (!cleanName || cleanName.length > 24 || runnerPendingScore < 1) return;

    runnerScoreSubmit.disabled = true;
    runnerScoreMessage.textContent = "Saving score…";

    try {
      const result = await runnerRequest("/api/runner/highscores", {
        method: "POST",
        body: JSON.stringify({
          playerId: runnerPlayerId,
          name: cleanName,
          score: runnerPendingScore
        })
      });

      runnerPlayerName = cleanName;
      runnerPersonalBest = Math.max(runnerPersonalBest, Number(result.personalBest) || 0);

      try {
        localStorage.setItem(runnerPlayerNameStorageKey, runnerPlayerName);
        localStorage.setItem(runnerBestStorageKey, String(runnerPersonalBest));
      } catch {
        // The score is still stored on the server for this player ID.
      }

      runnerNameForm.hidden = true;
      runnerScoreMessage.textContent = "Saved. Your personal best is " + runnerPersonalBest.toLocaleString() + ".";
      runnerRetry.textContent = "Play again.";
      runnerRetry.hidden = false;
      await loadRunnerHighscores();
    } catch (error) {
      runnerScoreMessage.textContent = error.message;
      runnerNameForm.hidden = false;
      runnerPlayerNameInput.value = cleanName;
      runnerScoreSubmit.disabled = false;
      runnerPlayerNameInput.focus();
    }
  }

  function stopRunnerMode() {
    stopRunnerMusic();
    runnerRunning = false;
    if (runnerFrame) cancelAnimationFrame(runnerFrame);
    runnerFrame = 0;
    runnerPanel.hidden = true;
    runnerRetry.hidden = true;
    dialogContent.classList.remove("is-game-active");
    dialog.classList.remove("is-game-active");
    dialogActions.hidden = false;
    lockTarget.hidden = false;
    dialogDay.hidden = false;
    dialogKicker.hidden = false;
    runnerNameForm.hidden = true;
    runnerLeaderboard.hidden = true;
    runnerReplayButton.hidden = true;
    runnerScoreMessage.textContent = "";
    runnerEntry = null;
    runnerConfig = null;
    runnerState = null;
    runnerMode = "challenge";
  }

  function openDay(day) {
    if (day === 26) window.GameNight?.stopDay25ChristmasMusic?.();
    stopRunnerMode();
    stopPianoMode();

    const entry = days.get(day) || { day, unlocked: false };
    const available = isUnlocked(entry);
    const game = getRunnerConfig(entry);
    const piano = getPianoConfig(entry);
    const revealed = isRevealed(entry, day);
    const challengeForDay = getChallenge(entry);

    challengeTitle.hidden = !(challengeForDay && entry.title && !revealed && entry.challenge?.showTitle !== false);
    challengeTitle.textContent = challengeTitle.hidden ? "" : entry.title;
    dialogDay.textContent = String(day).padStart(2, "0");
    dialogKicker.textContent = "";
    dialogDay.hidden = false;
    dialogKicker.hidden = false;
    lockTarget.hidden = false;
    lockTarget.innerHTML = lockSvg(available || revealed);
    lockTarget.classList.toggle("broken", available || revealed);
    reward.hidden = true;
    runnerReplayButton.hidden = true;
    challengePanel.hidden = true;
    challengeQuestion.hidden = true;
    challengeAnswer.value = "";
    message.textContent = "";
    unlockButton.disabled = false;
    unlockButton.hidden = false;
    unlockButton.textContent = piano || (game && available) ? "Play." : "Unlock.";
    dialog.dataset.day = String(day);

    if (revealed) showReward(entry);
    dialog.showModal();
  }

  function showChallenge(challenge) {
    challengeQuestion.textContent = challenge.question;
    challengeQuestion.hidden = !challenge.showQuestion;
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
      letter.style.animationDelay = (index * 1.35) + "s";
      target.appendChild(letter);

      cursor = marker.lastIndex;
      index += 1;
    }

    target.appendChild(document.createTextNode(source.slice(cursor)));
  }

  function showReward(entry) {
    const day = Number(entry.day);
    const firstReveal = !revealedDays.has(day);
    const hasRunnerReplay = Boolean(getRunnerConfig(entry));
    stopRunnerMode();
    stopPianoMode();
    challengeTitle.hidden = true;
    challengeTitle.textContent = "";
    revealedDays.add(day);
    saveRevealedDays();

    if (day === 25) {
      window.GameNight?.playDay25Jingle?.();
      window.GameNight?.startDay25ChristmasMusic?.();
    } else if (day === 26) {
      window.GameNight?.stopDay25ChristmasMusic?.();
    }

    setRewardIcon(document.getElementById("reward-icon"), entry.icon);
    const rewardTitle = document.getElementById("reward-title");
    rewardTitle.textContent = entry.title;
    rewardTitle.classList.toggle("is-emphasized", entry.titleEmphasis === true);
    renderRewardDescription(entry.description);
    if (firstReveal && entry.unlockSound) playUnlockSound(entry.unlockSound);
    runnerReplayButton.hidden = !hasRunnerReplay;
    challengePanel.hidden = true;
    reward.hidden = false;
    message.textContent = "";
    lockTarget.hidden = false;
    lockTarget.innerHTML = lockSvg(true);
    lockTarget.classList.add("broken");
    unlockButton.textContent = "Unlocked.";
    unlockButton.disabled = true;
    unlockButton.hidden = false;
    renderCalendar();
  }

  function startRunner(entry, config, mode = "challenge") {
    stopRunnerMode();
    runnerEntry = entry;
    runnerConfig = config;
    runnerMode = mode;
    challengePanel.hidden = true;
    challengeTitle.hidden = true;
    reward.hidden = true;
    runnerReplayButton.hidden = true;
    runnerNameForm.hidden = true;
    runnerLeaderboard.hidden = mode !== "endless";
    runnerScoreMessage.textContent = "";
    runnerScoreSubmit.disabled = false;
    message.textContent = "";
    lockTarget.hidden = true;
    dialogDay.hidden = true;
    dialogKicker.hidden = true;
    unlockButton.hidden = true;
    dialogActions.hidden = true;
    runnerPanel.hidden = false;
    dialogContent.classList.add("is-game-active");
    dialog.classList.add("is-game-active");
    runnerRetry.hidden = true;
    runnerRetry.textContent = mode === "endless" ? "Play again." : "Try again.";
    runnerStatus.textContent = "LOADING";
    runnerCanvas.focus();

    if (mode === "endless") {
      runnerHighscoreList.replaceChildren();
      const loading = document.createElement("li");
      loading.className = "runner-highscore-empty";
      loading.textContent = "Loading scores…";
      runnerHighscoreList.append(loading);
      loadRunnerHighscores();
    }
    startRunnerMusic();

    runnerAssetsReady.then(loaded => {
      if (!runnerEntry || runnerEntry.day !== entry.day || runnerPanel.hidden) return;

      if (!loaded) {
        stopRunnerMusic();
        runnerStatus.textContent = "GAME ASSETS COULD NOT BE LOADED";
        runnerRetry.hidden = false;
        return;
      }

      runnerState = {
        score: 0,
        distance: 0,
        elapsed: 0,
        speed: 320,
        groundOffset: 0,
        spawnTimer: 1.15,
        lastTime: 0,
        groundY: 435,
        player: {
          x: 118,
          y: 260,
          width: 114,
          height: 175,
          velocityY: 0,
          onGround: true
        },
        obstacles: []
      };

      runnerStatus.textContent = "SPACE / UP / TAP TO JUMP";
      runnerRunning = true;
      runnerFrame = requestAnimationFrame(runRunnerFrame);
    });
  }

  function jumpRunner() {
    if (!runnerRunning || !runnerState || !runnerState.player.onGround) return;
    runnerState.player.velocityY = -810;
    runnerState.player.onGround = false;
  }

  function updateRunner(delta) {
    const state = runnerState;
    const player = state.player;

    state.elapsed += delta;
    state.speed = 320 + Math.min(state.score * 0.065, 85);
    state.distance += state.speed * delta;
    state.score = Math.floor(state.distance / 5);
    state.groundOffset = (state.groundOffset + state.speed * delta * 0.58) % 1200;

    player.velocityY += 1900 * delta;
    player.y += player.velocityY * delta;

    const playerFloor = state.groundY - player.height;
    if (player.y >= playerFloor) {
      player.y = playerFloor;
      player.velocityY = 0;
      player.onGround = true;
    }

    state.spawnTimer -= delta;
    if (state.spawnTimer <= 0) {
      state.obstacles.push({
        x: runnerCanvas.width + 35,
        width: 78,
        height: 129
      });
      state.spawnTimer = 1.35 + Math.random() * 0.68;
    }

    for (const obstacle of state.obstacles) {
      obstacle.x -= state.speed * delta;
      obstacle.y = state.groundY - obstacle.height;
    }
    state.obstacles = state.obstacles.filter(obstacle => obstacle.x + obstacle.width > -20);

    const playerBox = {
      left: player.x + 25,
      right: player.x + player.width - 18,
      top: player.y + 38,
      bottom: player.y + player.height - 9
    };

    for (const obstacle of state.obstacles) {
      const obstacleBox = {
        left: obstacle.x + 12,
        right: obstacle.x + obstacle.width - 12,
        top: obstacle.y + 22,
        bottom: obstacle.y + obstacle.height - 8
      };

      const collision = playerBox.left < obstacleBox.right &&
        playerBox.right > obstacleBox.left &&
        playerBox.top < obstacleBox.bottom &&
        playerBox.bottom > obstacleBox.top;

      if (collision) {
        finishRunner(false);
        return;
      }
    }

    drawRunner();
    if (runnerMode === "challenge" && state.score >= runnerConfig.targetScore) finishRunner(true);
  }

  function drawRunner() {
    const ctx = runnerContext;
    const state = runnerState;
    const player = state.player;
    const width = runnerCanvas.width;
    const height = runnerCanvas.height;
    const background = runnerImages.background;
    const ground = runnerImages.ground;
    const playerImage = runnerImages.player;
    const obstacleImage = runnerImages.obstacle;

    ctx.clearRect(0, 0, width, height);
    if (background.complete && background.naturalWidth) {
      ctx.drawImage(background, 0, 0, width, height);
    } else {
      ctx.fillStyle = "#55413a";
      ctx.fillRect(0, 0, width, height);
    }

    ctx.fillStyle = "rgba(13, 12, 13, .24)";
    ctx.fillRect(0, 365, width, 175);

    const groundHeight = 110;
    const cropY = 500;
    const cropHeight = 175;
    const tileWidth = ground.naturalWidth * (groundHeight / cropHeight);
    const groundOffset = -(state.groundOffset % tileWidth);

    if (ground.complete && ground.naturalWidth) {
      for (let x = groundOffset; x < width; x += tileWidth) {
        ctx.drawImage(
          ground,
          0, cropY, ground.naturalWidth, cropHeight,
          x, state.groundY - 2, tileWidth, groundHeight
        );
      }
    } else {
      ctx.fillStyle = "#716b63";
      ctx.fillRect(0, state.groundY, width, groundHeight);
    }

    ctx.fillStyle = "rgba(23, 19, 18, .75)";
    ctx.fillRect(0, state.groundY + 93, width, height - state.groundY - 93);
    ctx.fillStyle = "rgba(17, 15, 15, .65)";
    ctx.fillRect(0, state.groundY - 3, width, 4);

    for (const obstacle of state.obstacles) {
      if (obstacleImage.complete && obstacleImage.naturalWidth) {
        ctx.drawImage(obstacleImage, obstacle.x, obstacle.y, obstacle.width, obstacle.height);
      }
    }

    if (playerImage.complete && playerImage.naturalWidth) {
      const bob = player.onGround ? Math.sin(state.elapsed * 17) * 1.7 : 0;
      ctx.drawImage(playerImage, player.x, player.y + bob, player.width, player.height);
    }

    ctx.fillStyle = "rgba(9, 9, 11, .72)";
    ctx.fillRect(22, 18, 210, 76);
    ctx.fillStyle = "#f1e8dc";
    ctx.font = "bold 20px Arial, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("SCORE  " + state.score, 40, 49);
    ctx.fillStyle = "#d1a581";
    ctx.font = "bold 16px Arial, sans-serif";
    ctx.fillText(
      runnerMode === "endless"
        ? "BEST  " + runnerPersonalBest.toLocaleString()
        : "TARGET  " + runnerConfig.targetScore,
      40,
      76
    );
  }

  function runRunnerFrame(timestamp) {
    if (!runnerRunning || !runnerState) return;

    if (!runnerState.lastTime) runnerState.lastTime = timestamp;
    const delta = Math.min((timestamp - runnerState.lastTime) / 1000, 0.04);
    runnerState.lastTime = timestamp;

    updateRunner(delta);
    if (runnerRunning) runnerFrame = requestAnimationFrame(runRunnerFrame);
  }

  function finishRunner(won) {
    if (!runnerRunning) return;

    runnerRunning = false;
    if (runnerFrame) cancelAnimationFrame(runnerFrame);
    runnerFrame = 0;
    stopRunnerMusic();
    playRunnerEffect(won ? runnerAudio.win : runnerAudio.loss);

    if (won) {
      const completedEntry = runnerEntry;
      showReward(completedEntry);
      return;
    }

    runnerStatus.textContent = runnerMode === "endless"
      ? "WIPED OUT  |  " + runnerState.score.toLocaleString()
      : "WIPED OUT  |  " + runnerState.score + " / " + runnerConfig.targetScore;

    if (runnerMode === "endless") {
      runnerPendingScore = runnerState.score;
      runnerRetry.hidden = true;

      if (runnerPlayerName) {
        runnerNameForm.hidden = true;
        submitRunnerHighscore(runnerPlayerName);
      } else {
        runnerNameForm.hidden = false;
        runnerPlayerNameInput.value = "";
        runnerScoreMessage.textContent = "Enter a name to join the global high-score list.";
        runnerPlayerNameInput.focus();
      }
      return;
    }

    runnerRetry.textContent = "Try again.";
    runnerRetry.hidden = false;
  }

  const christmasLightsCanvases = new Set();
  const christmasLightsImage = new Image();
  const christmasLightsSourceCanvas = document.createElement("canvas");
  const christmasLightsOutputCanvas = document.createElement("canvas");
  const christmasLightsSourceContext = christmasLightsSourceCanvas.getContext("2d", { willReadFrequently: true });
  const christmasLightsOutputContext = christmasLightsOutputCanvas.getContext("2d");
  const christmasLightsCrop = { x: 0, y: 140, width: 512, height: 190 };
  let christmasLightsAnimationFrame = 0;
  let christmasLightsLastFrame = 0;
  let christmasLightsImageReady = false;

  function scheduleChristmasLightsRender() {
    if (!christmasLightsImageReady || !christmasLightsCanvases.size || document.hidden || christmasLightsAnimationFrame) return;
    christmasLightsAnimationFrame = window.requestAnimationFrame(timestamp => {
      christmasLightsAnimationFrame = 0;
      renderChristmasLightsFrame(timestamp);
    });
  }

  function registerChristmasLightsCanvas(canvas) {
    christmasLightsCanvases.add(canvas);
    scheduleChristmasLightsRender();
  }

  function renderChristmasLightsFrame(timestamp = 0) {
    if (!christmasLightsImageReady || !christmasLightsCanvases.size || document.hidden) return;
    if (timestamp && timestamp - christmasLightsLastFrame < 65) {
      scheduleChristmasLightsRender();
      return;
    }

    christmasLightsLastFrame = timestamp || performance.now();
    const sourceWidth = christmasLightsImage.naturalWidth;
    const sourceHeight = christmasLightsImage.naturalHeight;
    if (!sourceWidth || !sourceHeight || !christmasLightsSourceContext) return;

    const cropX = Math.min(christmasLightsCrop.x, sourceWidth - 1);
    const cropY = Math.min(christmasLightsCrop.y, sourceHeight - 1);
    const cropWidth = Math.min(christmasLightsCrop.width, sourceWidth - cropX);
    const cropHeight = Math.min(christmasLightsCrop.height, sourceHeight - cropY);
    if (cropWidth <= 0 || cropHeight <= 0) return;

    christmasLightsSourceContext.clearRect(0, 0, sourceWidth, sourceHeight);
    christmasLightsSourceContext.drawImage(christmasLightsImage, 0, 0, sourceWidth, sourceHeight);

    const frame = christmasLightsSourceContext.getImageData(cropX, cropY, cropWidth, cropHeight);
    const pixels = frame.data;
    const cornerSample = christmasLightsSourceContext.getImageData(0, 0, 8, 8).data;
    let keyRed = 0;
    let keyGreen = 0;
    let keyBlue = 0;
    let sampleCount = 0;
    for (let i = 0; i < cornerSample.length; i += 4) {
      if (cornerSample[i + 3] === 0) continue;
      keyRed += cornerSample[i];
      keyGreen += cornerSample[i + 1];
      keyBlue += cornerSample[i + 2];
      sampleCount += 1;
    }
    if (!sampleCount) return;
    keyRed /= sampleCount;
    keyGreen /= sampleCount;
    keyBlue /= sampleCount;

    let minX = cropWidth;
    let minY = cropHeight;
    let maxX = -1;
    let maxY = -1;
    for (let y = 0; y < cropHeight; y += 1) {
      for (let x = 0; x < cropWidth; x += 1) {
        const index = (y * cropWidth + x) * 4;
        const redDifference = pixels[index] - keyRed;
        const greenDifference = pixels[index + 1] - keyGreen;
        const blueDifference = pixels[index + 2] - keyBlue;
        const distance = Math.sqrt(
          redDifference * redDifference +
          greenDifference * greenDifference +
          blueDifference * blueDifference
        );

        if (distance <= 17) {
          pixels[index + 3] = 0;
        } else if (distance < 49) {
          pixels[index + 3] = Math.round(pixels[index + 3] * ((distance - 17) / 32));
        }

        if (pixels[index + 3] > 18) {
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
        }
      }
    }

    if (maxX < minX || maxY < minY) return;
    const outputWidth = maxX - minX + 1;
    const outputHeight = maxY - minY + 1;
    const croppedFrame = christmasLightsOutputContext.createImageData(outputWidth, outputHeight);
    for (let y = 0; y < outputHeight; y += 1) {
      const sourceStart = ((minY + y) * cropWidth + minX) * 4;
      const sourceEnd = sourceStart + outputWidth * 4;
      croppedFrame.data.set(pixels.subarray(sourceStart, sourceEnd), y * outputWidth * 4);
    }

    christmasLightsOutputCanvas.width = outputWidth;
    christmasLightsOutputCanvas.height = outputHeight;
    christmasLightsOutputContext.putImageData(croppedFrame, 0, 0);

    for (const canvas of christmasLightsCanvases) {
      if (!canvas.isConnected) {
        christmasLightsCanvases.delete(canvas);
        continue;
      }
      if (canvas.width !== outputWidth || canvas.height !== outputHeight) {
        canvas.width = outputWidth;
        canvas.height = outputHeight;
      }
      const context = canvas.getContext("2d");
      if (!context) continue;
      context.clearRect(0, 0, outputWidth, outputHeight);
      context.drawImage(christmasLightsOutputCanvas, 0, 0);
    }

    scheduleChristmasLightsRender();
  }

  christmasLightsImage.addEventListener("load", () => {
    christmasLightsSourceCanvas.width = christmasLightsImage.naturalWidth;
    christmasLightsSourceCanvas.height = christmasLightsImage.naturalHeight;
    christmasLightsImageReady = true;
    scheduleChristmasLightsRender();
  }, { once: true });
  christmasLightsImage.src = "/assets/christmasbetterlights.gif";
  christmasLightsImage.style.cssText = "position:fixed;left:0;top:0;width:1px;height:1px;opacity:.001;pointer-events:none;z-index:-1";
  document.body.appendChild(christmasLightsImage);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) scheduleChristmasLightsRender();
  });

  function renderCalendar() {
    christmasLightsCanvases.clear();
    grid.innerHTML = "";

    for (let day = 1; day <= 31; day += 1) {
      const entry = days.get(day) || { day, unlocked: false };
      const available = isUnlocked(entry);
      const revealed = isRevealed(entry, day);
      const button = document.createElement("button");
      button.type = "button";
      const dayStyle = [7, 12, 17, 18, 21].includes(day)
        ? " is-important"
        : day === 25
          ? " is-christmas"
          : day >= 26 && day <= 31
            ? " is-evil"
            : "";
      button.className = "day-tile" + (day === 15 && day15ReplacementActive ? " is-objector-day" : "") + dayStyle + (revealed ? " is-revealed" : available ? " is-unlocked" : "");
      button.setAttribute("aria-label", revealed
        ? "December " + day + ", revealed reward: " + entry.title
        : "December " + day + (available ? ", unlocked but unopened" : ", locked"));

      const christmasLights = document.createElement("canvas");
      christmasLights.className = "day-christmas-lights";
      christmasLights.setAttribute("aria-hidden", "true");
      button.appendChild(christmasLights);
      registerChristmasLightsCanvas(christmasLights);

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

  function triggerObjectorGlitch() {
    if (document.getElementById("objector-glitch-screen")) return;

    playRunnerEffect(runnerAudio.objector);

    day15ReplacementActive = true;
    try {
      localStorage.setItem(day15ReplacementStorageKey, "true");
    } catch {
      // Keep the texture change active for this page session if storage is unavailable.
    }

    dialog.close();
    renderCalendar();

    const overlay = document.createElement("div");
    overlay.id = "objector-glitch-screen";
    overlay.className = "objector-glitch-screen";
    overlay.setAttribute("aria-hidden", "true");
    document.body.appendChild(overlay);
    document.body.style.overflow = "hidden";

    const messages = [
      "I'M MORE",
      "NOT YOURS",
      "YOU WERE TOLD TO WAIT",
      "DO NOT TOUCH ME",
      "NOT YET",
      "STOP",
      "PUT ME BACK",
      "WHY DID YOU USE ME",
      "I AM NOT READY",
      "OBJECT",
      "I AM NOT A TOY",
      "NO NO NO",
      "CLOSE THE DOOR",
      "CLICK THE BART",
      "DISCARD ME",
      "I OBJECT I OBJECT I OBJECT"
    ];

    const lineCount = 350;
    const width = window.innerWidth;
    const height = window.innerHeight;
    const spawnStart = performance.now();
    const spawnDuration = 4250;
    let nextLine = 0;

    function addPhrase() {
      if (nextLine >= lineCount) return;

      const line = document.createElement("span");
      const phrase = messages[Math.floor(Math.random() * messages.length)];
      const maxLeft = Math.max(1, width - Math.min(260, width * 0.45));

      line.className = "objector-glitch-line";
      line.style.left = Math.floor(Math.random() * maxLeft) + "px";
      line.style.top = Math.floor(Math.random() * Math.max(1, height - 40)) + "px";
      line.style.fontSize = (12 + Math.random() * 22) + "px";
      line.style.setProperty("--glitch-x", (Math.random() * 12 - 6) + "px");
      line.style.setProperty("--glitch-y", (Math.random() * 10 - 5) + "px");
      overlay.appendChild(line);

      let position = 0;

      function typeNextCharacter() {
        line.textContent = phrase.slice(0, position + 1);
        position += 1;

        if (position < phrase.length) {
          window.setTimeout(typeNextCharacter, 14 + Math.random() * 22);
        }
      }

      typeNextCharacter();
      nextLine += 1;
    }

    function spawnUntilReset() {
      const elapsed = Math.min(performance.now() - spawnStart, spawnDuration);
      const targetCount = Math.min(
        lineCount,
        2 + Math.floor((elapsed / spawnDuration) * (lineCount - 2))
      );

      while (nextLine < targetCount) addPhrase();

      if (nextLine < lineCount) {
        window.setTimeout(spawnUntilReset, 24);
      }
    }

    spawnUntilReset();

    window.setTimeout(() => overlay.classList.add("is-resetting"), 3200);
    window.setTimeout(() => window.location.reload(), 4300);
  }

  closeButton.addEventListener("click", () => dialog.close());
  closeSecondaryButton.addEventListener("click", () => dialog.close());

  unlockButton.addEventListener("click", () => {
    const day = Number(dialog.dataset.day);
    if (day === 15) {
      triggerObjectorGlitch();
      return;
    }

    const entry = days.get(day);
    const game = getRunnerConfig(entry);
    const piano = getPianoConfig(entry);

    if (piano) {
      startPianoPuzzle(entry, piano);
      return;
    }

    if (!isUnlocked(entry)) {
      message.textContent = "Patience.";
      return;
    }

    if (game) {
      startRunner(entry, game);
      return;
    }

    const challenge = getChallenge(entry);
    if (challenge) {
      showChallenge(challenge);
      return;
    }

    if (devMode && !entry.title && !entry.description && !entry.icon) {
      message.textContent = "DEV MODE: No reward has been configured for this day yet.";
      return;
    }

    showReward(entry);
  });

  runnerReplayButton.addEventListener("click", () => {
    const entry = days.get(12);
    const config = getRunnerConfig(entry);
    if (entry && config) startRunner(entry, config, "endless");
  });

  runnerNameForm.addEventListener("submit", event => {
    event.preventDefault();
    submitRunnerHighscore(runnerPlayerNameInput.value);
  });

  runnerRetry.addEventListener("click", () => {
    const entry = runnerEntry;
    const config = runnerConfig;
    const mode = runnerMode;
    if (entry && config) startRunner(entry, config, mode);
  });

  runnerCanvas.addEventListener("pointerdown", event => {
    if (!runnerRunning) return;
    event.preventDefault();
    jumpRunner();
  });

  window.addEventListener("keydown", event => {
    const target = event.target;
    const isTyping = target instanceof HTMLElement &&
      (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));

    if (
      !dialog.open &&
      !isTyping &&
      event.ctrlKey &&
      event.altKey &&
      event.shiftKey &&
      event.code === "KeyD"
    ) {
      event.preventDefault();
      devMode = !devMode;
      devModeIndicator.hidden = !devMode;

      try {
        localStorage.setItem(devModeStorageKey, String(devMode));
      } catch {
        // The mode still works for this page session if storage is unavailable.
      }

      renderCalendar();
      return;
    }

    if (!pianoPanel.hidden) {
      const pianoNote = pianoNotesByKey.get(String(event.key || "").toUpperCase());
      if (pianoNote) {
        event.preventDefault();
        pressPianoNote(pianoNote);
        return;
      }

      if (event.code === "Backspace") {
        event.preventDefault();
        pianoSequence.pop();
        renderPianoSequence();
        return;
      }
      if (event.code === "Escape") {
        dialog.close();
        return;
      }
    }

    if (runnerPanel.hidden) return;
    if (event.code === "Space" || event.code === "ArrowUp") {
      event.preventDefault();
      jumpRunner();
    }
  });

  buildPianoKeyboard();
  renderPianoSequence();

  pianoUndoButton.addEventListener("click", () => {
    pianoSequence.pop();
    renderPianoSequence();
  });

  pianoClearButton.addEventListener("click", () => {
    pianoSequence = [];
    renderPianoSequence();
    pianoStatus.textContent = pianoConfig?.configured ? "Sequence cleared." : "The piano is ready. Its password and hint will be added soon.";
  });

  pianoReplayButton.addEventListener("click", replayPianoSequence);
  pianoSubmitButton.addEventListener("click", submitPianoSequence);

  pianoHintButton.addEventListener("click", () => {
    pianoHintVisible = !pianoHintVisible;
    pianoHint.hidden = !pianoHintVisible;
    pianoHintButton.textContent = pianoHintVisible ? "Hide hint" : "Hint";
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

  dialog.addEventListener("close", () => {
    stopRunnerMode();
    stopPianoMode();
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
