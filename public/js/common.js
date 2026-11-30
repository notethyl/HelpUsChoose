(() => {
  const storageKey = "help-us-choose-voter-id";
  let voterId = localStorage.getItem(storageKey);

  if (!voterId) {
    voterId = crypto.randomUUID();
    localStorage.setItem(storageKey, voterId);
  }

  window.GameNight = {
    voterId,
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
