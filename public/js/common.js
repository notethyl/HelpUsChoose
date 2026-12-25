(() => {
  const day26OpenedStorageKey = "help-us-choose-day26-opened-v2";
  const christmasStartedAtStorageKey = "help-us-choose-christmas-started-at";
  const christmasMusic = new Audio("/christmas.mp3");
  const day25Jingle = new Audio("/jingle.mp3");

  christmasMusic.loop = true;
  christmasMusic.volume = 0.24;
  christmasMusic.preload = "auto";
  day25Jingle.volume = 0.34;
  day25Jingle.preload = "auto";

  function getChristmasStartedAt() {
    let startedAt = Number(localStorage.getItem(christmasStartedAtStorageKey));
    if (!Number.isFinite(startedAt) || startedAt <= 0) {
      startedAt = Date.now();
      localStorage.setItem(christmasStartedAtStorageKey, String(startedAt));
    }
    return startedAt;
  }

  function syncChristmasMusicPosition() {
    if (localStorage.getItem(day26OpenedStorageKey) === "true") return;
    const duration = christmasMusic.duration;
    if (!Number.isFinite(duration) || duration <= 0) return;
    const elapsed = Math.max(0, Date.now() - getChristmasStartedAt()) / 1000;
    const targetTime = elapsed % duration;
    if (Math.abs(christmasMusic.currentTime - targetTime) > 1.25) {
      try {
        christmasMusic.currentTime = targetTime;
      } catch {}
    }
  }

  function stopChristmasMusicPlayback() {
    christmasMusic.pause();
    try {
      christmasMusic.currentTime = 0;
    } catch {}
  }

  function playChristmasMusicIfActive() {
    if (localStorage.getItem(day26OpenedStorageKey) === "true") {
      stopChristmasMusicPlayback();
      return;
    }

    syncChristmasMusicPosition();
    if (!christmasMusic.paused) return;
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
    playChristmasMusicIfActive();
  }

  function stopDay25ChristmasMusic() {
    localStorage.setItem(day26OpenedStorageKey, "true");
    localStorage.removeItem(christmasStartedAtStorageKey);
    stopChristmasMusicPlayback();
  }

  christmasMusic.addEventListener("loadedmetadata", () => {
    syncChristmasMusicPosition();
    playChristmasMusicIfActive();
  });

  playChristmasMusicIfActive();
  document.addEventListener("pointerdown", playChristmasMusicIfActive, true);
  document.addEventListener("click", playChristmasMusicIfActive, true);
  document.addEventListener("keydown", playChristmasMusicIfActive, true);
  window.addEventListener("pageshow", playChristmasMusicIfActive);
  window.addEventListener("focus", playChristmasMusicIfActive);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) playChristmasMusicIfActive();
  });

  window.addEventListener("storage", event => {
    if (event.key === day26OpenedStorageKey && event.newValue === "true") {
      localStorage.removeItem(christmasStartedAtStorageKey);
      stopChristmasMusicPlayback();
    } else if (event.key === christmasStartedAtStorageKey && event.newValue) {
      syncChristmasMusicPosition();
      playChristmasMusicIfActive();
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
