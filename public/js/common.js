(() => {
  const christmasMusicStorageKey = "help-us-choose-day25-christmas-music";
  const day26OpenedStorageKey = "help-us-choose-day26-opened";
  const christmasMusic = new Audio("/assets/christmas.mp3");
  const day25Jingle = new Audio("/assets/jingle.mp3");

  christmasMusic.loop = true;
  christmasMusic.volume = 0.24;
  christmasMusic.preload = "auto";
  day25Jingle.volume = 0.34;
  day25Jingle.preload = "auto";

  function playChristmasMusicIfActive() {
    if (localStorage.getItem(day26OpenedStorageKey) === "true") {
      localStorage.removeItem(christmasMusicStorageKey);
      christmasMusic.pause();
      christmasMusic.currentTime = 0;
      return;
    }

    if (localStorage.getItem(christmasMusicStorageKey) !== "true" || !christmasMusic.paused) return;
    const playback = christmasMusic.play();
    if (playback && typeof playback.catch === "function") playback.catch(() => {});
  }

  function playDay25Jingle() {
    day25Jingle.pause();
    day25Jingle.currentTime = 0;
    const playback = day25Jingle.play();
    if (playback && typeof playback.catch === "function") playback.catch(() => {});
  }

  function startDay25ChristmasMusic() {
    if (localStorage.getItem(day26OpenedStorageKey) === "true") return;
    localStorage.setItem(christmasMusicStorageKey, "true");
    playChristmasMusicIfActive();
  }

  function stopDay25ChristmasMusic() {
    localStorage.removeItem(christmasMusicStorageKey);
    localStorage.setItem(day26OpenedStorageKey, "true");
    christmasMusic.pause();
    christmasMusic.currentTime = 0;
  }

  playChristmasMusicIfActive();
  document.addEventListener("click", playChristmasMusicIfActive);
  document.addEventListener("keydown", playChristmasMusicIfActive);
  window.addEventListener("storage", event => {
    if (event.key === day26OpenedStorageKey && event.newValue === "true") {
      localStorage.removeItem(christmasMusicStorageKey);
      christmasMusic.pause();
      christmasMusic.currentTime = 0;
    } else if (event.key === christmasMusicStorageKey || event.key === day26OpenedStorageKey) {
      playChristmasMusicIfActive();
    }
  });

  const storageKey = "help-us-choose-voter-id";
  let voterId = localStorage.getItem(storageKey);

  if (!voterId) {
    voterId = crypto.randomUUID();
    localStorage.setItem(storageKey, voterId);
  }

  window.GameNight = {
    voterId,
    playDay25Jingle,
    startDay25ChristmasMusic,
    stopDay25ChristmasMusic,
    async request(path, options = {}) {
      const headers = { ...(options.headers || {}) };
      if (options.body) headers["content-type"] = "application/json";

      const response = await fetch(path, { ...options, headers });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || "The request could not be completed.");
      return payload;
    },
    escapeText(value) {
      return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      })[character]);
    }
  };
})();
