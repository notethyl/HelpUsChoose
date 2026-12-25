(() => {
  const day26OpenedStorageKey = "help-us-choose-day26-actually-opened-v3";
  const christmasProgressStorageKey = "help-us-choose-christmas-progress-v2";
  const legacyChristmasStartedAtKey = "help-us-choose-christmas-started-at";
  const christmasMusic = new Audio("/christmas.mp3");
  const day25Jingle = new Audio("/jingle.mp3");

  christmasMusic.loop = true;
  christmasMusic.volume = 0.24;
  christmasMusic.preload = "auto";
  day25Jingle.volume = 0.34;
  day25Jingle.preload = "auto";

  let christmasShouldPlay = true;
  let christmasPositionRestored = false;
  let lastChristmasPositionSave = 0;

  function christmasMusicStoppedPermanently() {
    return localStorage.getItem(day26OpenedStorageKey) === "true";
  }

  function saveChristmasMusicPosition(force = false) {
    if (christmasMusicStoppedPermanently()) return;
    const now = Date.now();
    if (!force && now - lastChristmasPositionSave < 900) return;
    if (!Number.isFinite(christmasMusic.currentTime)) return;

    lastChristmasPositionSave = now;
    try {
      localStorage.setItem(christmasProgressStorageKey, JSON.stringify({
        position: christmasMusic.currentTime,
        savedAt: now,
        wasPlaying: !christmasMusic.paused && !christmasMusic.ended
      }));
    } catch {}
  }

  function restoreChristmasMusicPosition() {
    if (christmasPositionRestored || !Number.isFinite(christmasMusic.duration) || christmasMusic.duration <= 0) return;
    christmasPositionRestored = true;

    try {
      const saved = JSON.parse(localStorage.getItem(christmasProgressStorageKey) || "null");
      if (saved && Number.isFinite(Number(saved.position))) {
        const elapsed = saved.wasPlaying ? Math.max(0, Date.now() - Number(saved.savedAt || Date.now())) / 1000 : 0;
        const target = (Math.max(0, Number(saved.position)) + elapsed) % christmasMusic.duration;
        christmasMusic.currentTime = target;
        return;
      }

      const legacyStart = Number(localStorage.getItem(legacyChristmasStartedAtKey));
      if (Number.isFinite(legacyStart) && legacyStart > 0) {
        const elapsed = Math.max(0, Date.now() - legacyStart) / 1000;
        christmasMusic.currentTime = elapsed % christmasMusic.duration;
        localStorage.setItem(christmasProgressStorageKey, JSON.stringify({
          position: christmasMusic.currentTime,
          savedAt: Date.now(),
          wasPlaying: true
        }));
      } else {
        localStorage.setItem(legacyChristmasStartedAtKey, String(Date.now()));
      }
    } catch {}
  }

  function stopChristmasMusicPlayback() {
    christmasShouldPlay = false;
    christmasMusic.pause();
    try {
      christmasMusic.currentTime = 0;
    } catch {}
  }

  function attemptChristmasMusicPlayback() {
    if (christmasMusicStoppedPermanently()) {
      stopChristmasMusicPlayback();
      return;
    }

    christmasShouldPlay = true;
    restoreChristmasMusicPosition();

    if (!christmasMusic.paused && !christmasMusic.ended) return;
    const playback = christmasMusic.play();
    if (playback && typeof playback.catch === "function") {
      playback.catch(() => {
        // Browser autoplay restrictions are retried on the next real user gesture.
      });
    }
  }

  function playChristmasMusicIfActive() {
    if (christmasMusicStoppedPermanently()) {
      stopChristmasMusicPlayback();
      return;
    }
    attemptChristmasMusicPlayback();
  }

  function playDay25Jingle() {
    day25Jingle.pause();
    day25Jingle.currentTime = 0;
    const playback = day25Jingle.play();
    if (playback && typeof playback.catch === "function") playback.catch(() => {});
  }

  function startDay25ChristmasMusic() {
    playChristmasMusicIfActive();
  }

  function stopDay25ChristmasMusic() {
    localStorage.setItem(day26OpenedStorageKey, "true");
    localStorage.removeItem(christmasProgressStorageKey);
    localStorage.removeItem(legacyChristmasStartedAtKey);
    stopChristmasMusicPlayback();
  }

  christmasMusic.addEventListener("loadedmetadata", () => {
    restoreChristmasMusicPosition();
    if (christmasShouldPlay) attemptChristmasMusicPlayback();
  });

  christmasMusic.addEventListener("timeupdate", () => saveChristmasMusicPosition());
  christmasMusic.addEventListener("pause", () => saveChristmasMusicPosition(true));
  christmasMusic.addEventListener("waiting", () => saveChristmasMusicPosition(true));
  christmasMusic.addEventListener("stalled", () => saveChristmasMusicPosition(true));
  christmasMusic.addEventListener("canplay", () => {
    if (christmasShouldPlay && !christmasMusicStoppedPermanently() && christmasMusic.paused) {
      attemptChristmasMusicPlayback();
    }
  });
  christmasMusic.addEventListener("ended", () => {
    if (christmasShouldPlay && !christmasMusicStoppedPermanently()) {
      christmasMusic.currentTime = 0;
      attemptChristmasMusicPlayback();
    }
  });

  window.addEventListener("pagehide", () => saveChristmasMusicPosition(true));
  window.addEventListener("beforeunload", () => saveChristmasMusicPosition(true));
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) saveChristmasMusicPosition(true);
    else playChristmasMusicIfActive();
  });

  playChristmasMusicIfActive();
  document.addEventListener("pointerdown", playChristmasMusicIfActive, true);
  document.addEventListener("click", playChristmasMusicIfActive, true);
  document.addEventListener("keydown", playChristmasMusicIfActive, true);
  window.addEventListener("pageshow", playChristmasMusicIfActive);
  window.addEventListener("focus", playChristmasMusicIfActive);

  window.addEventListener("storage", event => {
    if (event.key === day26OpenedStorageKey && event.newValue === "true") {
      localStorage.removeItem(christmasProgressStorageKey);
      localStorage.removeItem(legacyChristmasStartedAtKey);
      stopChristmasMusicPlayback();
    } else if (event.key === christmasProgressStorageKey && !christmasPositionRestored) {
      restoreChristmasMusicPosition();
    }
  });

  function installPixelSnowfall() {
    if (document.getElementById("pixel-snow-canvas") || !document.body) return;

    const canvas = document.createElement("canvas");
    canvas.id = "pixel-snow-canvas";
    canvas.setAttribute("aria-hidden", "true");
    document.body.appendChild(canvas);

    const context = canvas.getContext("2d");
    if (!context) {
      canvas.remove();
      return;
    }

    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
    let width = 0;
    let height = 0;
    let pixelRatio = 1;
    let flakes = [];
    let lastFrame = 0;
    let animationFrameId = null;

    function scheduleAnimation() {
      if (reducedMotion || document.hidden || animationFrameId !== null) return;
      animationFrameId = window.requestAnimationFrame(timestamp => {
        animationFrameId = null;
        animate(timestamp);
      });
    }

    function createFlake(randomY = true) {
      const size = Math.random() < 0.72 ? 2 : (Math.random() < 0.75 ? 3 : 4);
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -size,
        size,
        speed: 12 + Math.random() * 23,
        drift: (Math.random() - 0.5) * 10,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.13 + Math.random() * 0.2
      };
    }

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * pixelRatio));
      canvas.height = Math.max(1, Math.floor(height * pixelRatio));
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      context.imageSmoothingEnabled = false;
      const count = Math.min(110, Math.max(28, Math.round((width * height) / 22000)));
      flakes = Array.from({ length: count }, () => createFlake());
      draw();
    }

    function draw() {
      context.clearRect(0, 0, width, height);
      for (const flake of flakes) {
        context.fillStyle = "rgba(225, 238, 255, " + flake.alpha.toFixed(3) + ")";
        context.fillRect(Math.round(flake.x), Math.round(flake.y), flake.size, flake.size);
      }
    }

    function animate(timestamp) {
      if (document.hidden) {
        lastFrame = 0;
        return;
      }

      const delta = lastFrame ? Math.min((timestamp - lastFrame) / 1000, 0.05) : 0;
      lastFrame = timestamp;

      for (const flake of flakes) {
        flake.y += flake.speed * delta;
        flake.x += (flake.drift + Math.sin(timestamp / 1700 + flake.phase) * 3) * delta;
        if (flake.y > height + flake.size) {
          Object.assign(flake, createFlake(false));
        }
        if (flake.x < -flake.size) flake.x = width + flake.size;
        else if (flake.x > width + flake.size) flake.x = -flake.size;
      }

      draw();
      scheduleAnimation();
    }

    window.addEventListener("resize", resize, { passive: true });
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && !reducedMotion) {
        lastFrame = 0;
        scheduleAnimation();
      }
    });

    resize();
    scheduleAnimation();
  }

  installPixelSnowfall();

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
