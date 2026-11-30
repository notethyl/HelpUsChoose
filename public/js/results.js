(() => {
  const chart = document.querySelector("#vote-chart");
  const chartArea = document.querySelector("#chart-area");
  const chartEmpty = document.querySelector("#chart-empty");
  const chartTotal = document.querySelector("#chart-total");
  const chartLegend = document.querySelector("#chart-legend");
  const gameCount = document.querySelector("#game-count");
  const detail = document.querySelector("#game-detail");
  const participants = document.querySelector("#participant-list");
  const participantCount = document.querySelector("#participant-count");
  const includeNegative = document.querySelector("#include-negative");
  const resetButton = document.querySelector("#reset-button");
  const palette = ["#66c0f4", "#8bc7a5", "#d6a66b", "#b19be5", "#df8990", "#6dc6c0", "#a9b6c6", "#d0c36c"];

  let games = [];
  let submissions = [];
  let activeGameId = null;

  function svgElement(name, attributes = {}) {
    const element = document.createElementNS("http://www.w3.org/2000/svg", name);
    Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, value));
    return element;
  }

  function getVotes(gameId) {
    const forNames = [];
    const againstNames = [];
    let positive = 0;
    let negative = 0;

    for (const submission of submissions) {
      const value = submission.votes[gameId];
      if (value === 1) {
        positive++;
        forNames.push(submission.name);
      } else if (value === -1) {
        negative++;
        againstNames.push(submission.name);
      }
    }

    return { positive, negative, forNames, againstNames };
  }

  function getChartGames() {
    return games.map((game, index) => {
      const votes = getVotes(game.id);
      const score = includeNegative.checked
        ? Math.max(0, votes.positive - votes.negative)
        : votes.positive;

      return { ...game, ...votes, score, color: palette[index % palette.length] };
    }).filter(game => game.score > 0);
  }

  function showDetail(game) {
    if (!game) {
      detail.innerHTML = '<div class="detail-placeholder"><span class="detail-placeholder-icon">◌</span><strong>Explore the chart</strong><p>Hover over a game to see its votes and who cast them.</p></div>';
      return;
    }

    const score = includeNegative.checked
      ? Math.max(0, game.positive - game.negative)
      : game.positive;
    const forNames = game.forNames.length
      ? GameNight.escapeText(game.forNames.join(", "))
      : "Nobody yet";
    const againstNames = game.againstNames.length
      ? GameNight.escapeText(game.againstNames.join(", "))
      : "Nobody yet";

    detail.innerHTML = `
      <div class="detail-content">
        <div class="detail-cover"><img src="${GameNight.escapeText(game.cover)}" alt="${GameNight.escapeText(game.name)} cover art"></div>
        <div class="detail-heading">
          <p class="eyebrow">GAME DETAILS</p>
          <h3>${GameNight.escapeText(game.name)}</h3>
          <span class="detail-score">${score} net ${score === 1 ? "vote" : "votes"}</span>
        </div>
        <div class="detail-stats">
          <div class="detail-stat"><strong>${game.positive}</strong><span>Votes for</span></div>
          <div class="detail-stat negative"><strong>${game.negative}</strong><span>Votes against</span></div>
        </div>
        <div class="voter-groups">
          <div class="voter-group"><h4>Voted for</h4><div class="voter-names">${forNames}</div></div>
          <div class="voter-group against"><h4>Voted against</h4><div class="voter-names">${againstNames}</div></div>
        </div>
      </div>`;
  }

  function setActive(game, pinned = false) {
    activeGameId = game?.id || null;

    chart.querySelectorAll(".chart-slice").forEach(slice => {
      slice.classList.toggle("is-active", slice.dataset.gameId === activeGameId);
    });
    chartLegend.querySelectorAll(".legend-item").forEach(item => {
      item.classList.toggle("is-active", item.dataset.gameId === activeGameId);
    });

    showDetail(game);
    if (pinned) detail.dataset.pinned = "true";
    else delete detail.dataset.pinned;
  }

  function slicePath(cx, cy, radius, start, end) {
    const x1 = cx + radius * Math.cos(start);
    const y1 = cy + radius * Math.sin(start);
    const x2 = cx + radius * Math.cos(end);
    const y2 = cy + radius * Math.sin(end);
    const largeArc = end - start > Math.PI ? 1 : 0;
    return `M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} Z`;
  }

  function makeSlice(game, start, end, index, fullCircle = false) {
    const cx = 180;
    const cy = 180;
    const radius = 142;
    const middle = (start + end) / 2;
    const element = fullCircle
      ? svgElement("circle", { cx, cy, r: radius })
      : svgElement("path", { d: slicePath(cx, cy, radius, start, end) });

    element.classList.add("chart-slice");
    element.dataset.gameId = game.id;
    element.setAttribute("fill", game.color);
    element.setAttribute("tabindex", "0");
    element.setAttribute("role", "button");
    element.setAttribute("aria-label", `${game.name}: ${game.score} net votes`);
    element.style.animationDelay = `${index * 45}ms`;

    element.addEventListener("pointerenter", () => {
      setActive(game);
      const offset = 7;
      element.style.transform = `translate(${Math.cos(middle) * offset}px, ${Math.sin(middle) * offset}px) scale(1.045)`;
    });

    element.addEventListener("pointerleave", () => {
      element.style.transform = "";
      if (detail.dataset.pinned !== "true") setActive(null);
    });

    element.addEventListener("focus", () => setActive(game));
    element.addEventListener("blur", () => {
      if (detail.dataset.pinned !== "true") setActive(null);
    });
    element.addEventListener("click", () => setActive(game, true));

    return element;
  }

  function renderChart() {
    const chartGames = getChartGames();
    const total = chartGames.reduce((sum, game) => sum + game.score, 0);

    chart.replaceChildren();
    chartLegend.replaceChildren();
    chartTotal.textContent = total;
    gameCount.textContent = `${chartGames.length} ${chartGames.length === 1 ? "game" : "games"}`;
    chartEmpty.hidden = chartGames.length > 0;
    chartArea.hidden = chartGames.length === 0;

    if (!chartGames.length) {
      setActive(null);
      return;
    }

    let angle = -Math.PI / 2;

    chartGames.forEach((game, index) => {
      const sweep = (game.score / total) * Math.PI * 2;
      chart.append(makeSlice(game, angle, angle + sweep, index, chartGames.length === 1));
      angle += sweep;

      const item = document.createElement("button");
      item.className = "legend-item";
      item.type = "button";
      item.dataset.gameId = game.id;
      item.innerHTML = `<span class="legend-swatch" style="background:${game.color}"></span><span>${GameNight.escapeText(game.name)}</span><span class="legend-value">${game.score}</span>`;
      item.addEventListener("pointerenter", () => setActive(game));
      item.addEventListener("pointerleave", () => {
        if (detail.dataset.pinned !== "true") setActive(null);
      });
      item.addEventListener("click", () => setActive(game, true));
      chartLegend.append(item);
    });

    if (activeGameId) {
      const active = chartGames.find(game => game.id === activeGameId);
      if (active) setActive(active, detail.dataset.pinned === "true");
      else setActive(null);
    }
  }

  function renderParticipants() {
    participants.replaceChildren();
    participantCount.textContent = `${submissions.length} ${submissions.length === 1 ? "participant" : "participants"}`;

    if (!submissions.length) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      empty.textContent = "No votes have been submitted yet.";
      participants.append(empty);
      return;
    }

    submissions.forEach((submission, index) => {
      const card = document.createElement("article");
      card.className = "participant-card";
      card.style.animationDelay = `${Math.min(index * 45, 270)}ms`;

      const name = document.createElement("div");
      name.className = "participant-name";

      const avatar = document.createElement("span");
      avatar.className = "participant-avatar";
      avatar.textContent = submission.name.trim().charAt(0).toUpperCase() || "?";

      const nameText = document.createElement("span");
      nameText.textContent = submission.name;
      name.append(avatar, nameText);

      const voteList = document.createElement("div");
      voteList.className = "participant-votes";
      const entries = Object.entries(submission.votes);

      if (!entries.length) {
        const chip = document.createElement("span");
        chip.className = "vote-chip neutral";
        chip.textContent = "No games selected";
        voteList.append(chip);
      } else {
        entries.forEach(([gameId, value]) => {
          const game = games.find(item => item.id === gameId);
          if (!game) return;

          const chip = document.createElement("span");
          chip.className = `vote-chip ${value === -1 ? "against" : ""}`;
          chip.textContent = `${value === 1 ? "+" : "−"} ${game.name}`;
          voteList.append(chip);
        });
      }

      card.append(name, voteList);
      participants.append(card);
    });
  }

  async function load() {
    try {
      const [catalog, data] = await Promise.all([
        GameNight.request("/api/games"),
        GameNight.request("/api/results")
      ]);

      games = catalog.games;
      submissions = data.participants;
      renderChart();
      renderParticipants();
    } catch (error) {
      participants.replaceChildren();
      const message = document.createElement("div");
      message.className = "empty-state";
      message.textContent = error.message;
      participants.append(message);
    }
  }

  includeNegative.addEventListener("change", renderChart);

  resetButton.addEventListener("click", async () => {
    if (!window.confirm("Remove your vote and return to the selection page?")) return;

    resetButton.disabled = true;
    resetButton.textContent = "Resetting…";

    try {
      await GameNight.request(`/api/vote?token=${encodeURIComponent(GameNight.voterId)}`, {
        method: "DELETE"
      });
      window.location.assign("/");
    } catch (error) {
      window.alert(error.message);
      resetButton.disabled = false;
      resetButton.textContent = "Reset my vote";
    }
  });

  load();
})();
