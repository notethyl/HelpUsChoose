(() => {
  const grid = document.getElementById("calendar-grid");
  const dialog = document.getElementById("day-dialog");
  const closeButton = document.getElementById("close-day");
  const unlockButton = document.getElementById("unlock-day");
  const lockTarget = document.getElementById("large-lock");
  const reward = document.getElementById("reward");
  const message = document.getElementById("response-message");
  const escapeText = value => String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
  const lockSvg = broken => broken
    ? '<svg viewBox="0 0 64 72" fill="none" aria-hidden="true"><path d="M18 31v-9C18 10 25 4 34 4c8 0 14 5 15 13" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><path d="m44 5 8 10-11 5" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><rect x="8" y="29" width="48" height="38" rx="4" fill="currentColor" opacity=".18" stroke="currentColor" stroke-width="3"/><path d="m33 39-8 10 8 3-5 9 13-14-8-2 5-6" fill="currentColor"/></svg>'
    : '<svg viewBox="0 0 64 72" fill="none" aria-hidden="true"><rect x="9" y="29" width="46" height="38" rx="4" fill="currentColor" opacity=".18" stroke="currentColor" stroke-width="3"/><path d="M19 29V19C19 8 25 4 32 4s13 4 13 15v10" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><circle cx="32" cy="46" r="4" fill="currentColor"/><path d="M32 49v8" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>';
  let days = new Map();

  function openDay(day) {
    const entry = days.get(day) || { day, unlocked: false };
    const isUnlocked = entry.unlocked === true && Boolean(entry.title && entry.description && entry.icon);
    document.getElementById("dialog-day").textContent = "DAY " + String(day).padStart(2, "0");
    document.getElementById("dialog-code").textContent = "DEC // " + String(day).padStart(2, "0");
    document.getElementById("dialog-kicker").textContent = isUnlocked ? "ENTRY AVAILABLE" : "SEALED ENTRY";
    lockTarget.innerHTML = lockSvg(isUnlocked);
    lockTarget.classList.toggle("broken", isUnlocked);
    reward.hidden = true;
    message.textContent = "";
    unlockButton.disabled = false;
    unlockButton.textContent = "UNLOCK.";
    dialog.dataset.day = String(day);
    dialog.showModal();
  }

  function showReward(entry) {
    document.getElementById("reward-icon").textContent = entry.icon;
    document.getElementById("reward-title").textContent = entry.title;
    document.getElementById("reward-description").textContent = entry.description;
    reward.hidden = false;
    message.textContent = "";
    document.getElementById("dialog-kicker").textContent = "ENTRY RECOVERED";
    lockTarget.innerHTML = lockSvg(true);
    lockTarget.classList.add("broken");
    unlockButton.textContent = "UNLOCKED.";
    unlockButton.disabled = true;
  }

  function renderCalendar(entries) {
    days = new Map(entries.map(entry => [Number(entry.day), entry]));
    grid.innerHTML = "";
    for (let day = 1; day <= 31; day += 1) {
      const entry = days.get(day) || { day, unlocked: false };
      const isUnlocked = entry.unlocked === true && Boolean(entry.title && entry.description && entry.icon);
      const button = document.createElement("button");
      button.type = "button";
      button.className = "day-tile" + (isUnlocked ? " is-unlocked" : "");
      button.setAttribute("aria-label", "December " + day + (isUnlocked ? ", unlocked" : ", locked"));
      button.innerHTML = '<span class="day-number">' + String(day).padStart(2, "0") + '</span><span class="tile-lock">' + lockSvg(isUnlocked) + '</span><span class="tile-state">' + (isUnlocked ? "OPEN" : "LOCKED") + '</span>';
      button.addEventListener("click", () => openDay(day));
      grid.appendChild(button);
    }
  }

  closeButton.addEventListener("click", () => dialog.close());
  unlockButton.addEventListener("click", () => {
    const entry = days.get(Number(dialog.dataset.day));
    const isUnlocked = entry && entry.unlocked === true && entry.title && entry.description && entry.icon;
    if (isUnlocked) showReward(entry);
    else message.textContent = "Patience.";
  });
  dialog.addEventListener("click", event => {
    if (event.target === dialog) dialog.close();
  });

  fetch("/advent.json", { cache: "no-store" })
    .then(response => {
      if (!response.ok) throw new Error("Calendar data unavailable");
      return response.json();
    })
    .then(data => renderCalendar(Array.isArray(data.days) ? data.days : []))
    .catch(() => {
      renderCalendar([]);
      document.getElementById("status-text").textContent = "SIGNAL LOST // LOCKS ENGAGED";
    });
})();
