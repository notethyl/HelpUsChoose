(() => {
  const grid = document.querySelector("#games-grid");
  const form = document.querySelector("#vote-form");
  const nameInput = document.querySelector("#voter-name");
  const submitButton = document.querySelector("#submit-button");
  const message = document.querySelector("#form-message");
  const globalResetButton = document.querySelector("#global-reset-button");
  const positiveCount = document.querySelector("#positive-count");
  const negativeCount = document.querySelector("#negative-count");
  const votes = new Map();
  let games = [];

  function updateCounts() {
    let positive = 0;
    let negative = 0;

    for (const value of votes.values()) {
      if (value === 1) positive++;
      if (value === -1) negative++;
    }

    positiveCount.textContent = positive;
    negativeCount.textContent = negative;
  }

  function setVote(gameId, value) {
    if (value === 0) votes.delete(gameId);
    else votes.set(gameId, value);

    const card = grid.querySelector(`[data-game-id="${CSS.escape(gameId)}"]`);
    if (card) {
      card.classList.toggle("is-positive", value === 1);
      card.classList.toggle("is-negative", value === -1);
      card.setAttribute("aria-pressed", String(value !== 0));
      card.dataset.vote = String(value);
    }

    updateCounts();
  }

  function addCard(game) {
    const card = document.createElement("button");
    card.className = "game-card";
    card.type = "button";
    card.dataset.gameId = game.id;
    card.dataset.vote = "0";
    card.setAttribute("aria-pressed", "false");
    card.setAttribute("aria-label", `${game.name}. Click to vote for, right-click to vote against.`);

    const title = document.createElement("span");
    title.className = "game-title";
    title.textContent = game.name;

    const poster = document.createElement("span");
    poster.className = "poster-wrap";

    const image = document.createElement("img");
    image.src = game.cover;
    image.alt = `${game.name} cover art`;
    image.loading = "lazy";
    image.addEventListener("error", () => {
      image.src = "/covers/placeholder.svg";
    }, { once: true });

    poster.append(image);
    card.append(title, poster);

    card.addEventListener("click", () => {
      if (card.dataset.longPress === "true") {
        card.dataset.longPress = "false";
        return;
      }

      const current = Number(card.dataset.vote);
      setVote(game.id, current === 1 ? 0 : 1);
    });

    card.addEventListener("contextmenu", event => {
      event.preventDefault();
      const current = Number(card.dataset.vote);
      setVote(game.id, current === -1 ? 0 : -1);
    });

    let holdTimer;
    card.addEventListener("pointerdown", event => {
      if (event.pointerType !== "touch") return;
      card.dataset.longPress = "false";
      holdTimer = window.setTimeout(() => {
        card.dataset.longPress = "true";
        const current = Number(card.dataset.vote);
        setVote(game.id, current === -1 ? 0 : -1);
      }, 550);
    });

    ["pointerup", "pointercancel", "pointerleave"].forEach(type => {
      card.addEventListener(type, () => window.clearTimeout(holdTimer));
    });

    grid.append(card);
  }

  async function load() {
    try {
      const [catalog, saved] = await Promise.all([
        GameNight.request("/api/games"),
        GameNight.request(`/api/my-vote?token=${encodeURIComponent(GameNight.voterId)}`)
      ]);

      games = catalog.games;
      grid.replaceChildren();

      if (!games.length) {
        const empty = document.createElement("div");
        empty.className = "empty-state";
        empty.textContent = "No games have been added to public/games.json yet.";
        grid.append(empty);
      } else {
        games.forEach(addCard);
      }

      if (saved.vote) {
        nameInput.value = saved.vote.name;
        for (const [gameId, value] of Object.entries(saved.vote.votes)) {
          if (games.some(game => game.id === gameId)) setVote(gameId, value);
        }
      }

      updateCounts();
    } catch (error) {
      grid.innerHTML = '<div class="empty-state">The game list could not be loaded. Check the database setup and refresh the page.</div>';
      message.textContent = error.message;
    }
  }

  form.addEventListener("submit", async event => {
    event.preventDefault();
    const name = nameInput.value.trim();

    if (!name) {
      message.textContent = "Enter your name before submitting.";
      nameInput.focus();
      return;
    }

    submitButton.disabled = true;
    submitButton.textContent = "Submitting…";
    message.textContent = "";

    try {
      await GameNight.request("/api/vote", {
        method: "POST",
        body: JSON.stringify({
          token: GameNight.voterId,
          name,
          votes: Object.fromEntries(votes)
        })
      });
      window.location.assign("/results.html");
    } catch (error) {
      message.textContent = error.message;
      submitButton.disabled = false;
      submitButton.innerHTML = 'Submit vote <span aria-hidden="true">→</span>';
    }
  });

  globalResetButton.addEventListener("click", async () => {
    const confirmed = window.confirm(
      "This will permanently erase every submitted vote for everyone. This cannot be undone. Continue?"
    );
    if (!confirmed) return;

    globalResetButton.disabled = true;
    globalResetButton.textContent = "Clearing all votes…";

    try {
      await GameNight.request("/api/votes", { method: "DELETE" });
      window.alert("All submitted votes have been cleared.");
      window.location.reload();
    } catch (error) {
      window.alert(error.message);
      globalResetButton.disabled = false;
      globalResetButton.textContent = "Reset all votes";
    }
  });

  load();
})();
