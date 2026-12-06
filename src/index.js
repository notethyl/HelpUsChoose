const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store"
  }
});

const validToken = value => typeof value === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

async function getGames(request, env) {
  const response = await env.ASSETS.fetch(new Request(new URL("/games.json", request.url)));
  if (!response.ok) throw new Error("Game catalogue unavailable");
  const games = await response.json();
  if (!Array.isArray(games)) throw new Error("Invalid game catalogue");
  return games;
}

async function getMyVote(request, env) {
  const token = new URL(request.url).searchParams.get("token");
  if (!validToken(token)) return json({ vote: null });

  const voter = await env.DB.prepare("SELECT name FROM voters WHERE id = ?").bind(token).first();
  if (!voter) return json({ vote: null });

  const result = await env.DB.prepare(
    "SELECT game_id, value FROM votes WHERE voter_id = ?"
  ).bind(token).all();

  return json({
    vote: {
      name: voter.name,
      votes: Object.fromEntries(result.results.map(row => [row.game_id, row.value]))
    }
  });
}

async function saveVote(request, env) {
  const body = await request.json();
  const token = body.token;
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const votes = body.votes && typeof body.votes === "object" && !Array.isArray(body.votes)
    ? body.votes
    : {};

  if (!validToken(token)) return json({ error: "Your voting session is invalid. Refresh the page and try again." }, 400);
  if (!name || name.length > 32) return json({ error: "Enter a name between 1 and 32 characters." }, 400);

  const games = await getGames(request, env);
  const gameIds = new Set(games.map(game => game.id));
  const entries = Object.entries(votes);

  if (entries.length > games.length || entries.some(([id, value]) =>
    !gameIds.has(id) || (value !== 1 && value !== -1)
  )) {
    return json({ error: "One or more game votes are invalid. Refresh the page and try again." }, 400);
  }

  const now = Math.floor(Date.now() / 1000);
  const statements = [
    env.DB.prepare(
      `INSERT INTO voters (id, name, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET name = excluded.name, updated_at = excluded.updated_at`
    ).bind(token, name, now),
    env.DB.prepare("DELETE FROM votes WHERE voter_id = ?").bind(token),
    ...entries.map(([gameId, value]) => env.DB.prepare(
      "INSERT INTO votes (voter_id, game_id, value) VALUES (?, ?, ?)"
    ).bind(token, gameId, value))
  ];

  await env.DB.batch(statements);
  return json({ saved: true });
}

async function resetVote(request, env) {
  const token = new URL(request.url).searchParams.get("token");
  if (!validToken(token)) return json({ error: "Your voting session is invalid." }, 400);

  await env.DB.batch([
    env.DB.prepare("DELETE FROM votes WHERE voter_id = ?").bind(token),
    env.DB.prepare("DELETE FROM voters WHERE id = ?").bind(token)
  ]);

  return json({ deleted: true });
}

async function resetAllVotes(env) {
  await env.DB.batch([
    env.DB.prepare("DELETE FROM votes"),
    env.DB.prepare("DELETE FROM voters")
  ]);

  return json({ deleted: true });
}

const runnerSeedScores = [
  ["seed-hoovey", "Hoovey", 0],
  ["seed-scout", "Scout", 0],
  ["seed-binding", "Binding", 999999],
  ["seed-boring-andy", "Boring Andy", 2000],
  ["seed-badass-sniper-main", "Badass Sniper Main", 3400],
  ["seed-quick-fix-medic", "Quick Fix Medic", 4000],
  ["seed-stoner-engie", "Stoner Engie", 4200],
  ["seed-tryhard-scunt", "Tryhard Scunt", 6666],
  ["seed-secret-santa", "Secret Santa", 7000],
  ["seed-case-addict-soldier", "Case Addict Soldier", 7777],
  ["seed-probably-cheating-sniper", "Probably Cheating Sniper", 10000],
  ["seed-gaben", "Gaben", 2]
];

async function ensureRunnerLeaderboard(env) {
  await env.DB.prepare(`
    CREATE TABLE IF NOT EXISTS runner_leaderboard (
      player_id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      score INTEGER NOT NULL CHECK (score >= 0),
      updated_at INTEGER NOT NULL
    )
  `).run();

  await env.DB.prepare(`
    CREATE INDEX IF NOT EXISTS runner_leaderboard_score_idx
    ON runner_leaderboard(score DESC, updated_at ASC)
  `).run();

  try {
    await env.DB.prepare(`
      INSERT OR IGNORE INTO runner_leaderboard (player_id, name, score, updated_at)
      SELECT player_id, name, score, updated_at FROM runner_highscores
    `).run();
  } catch {
    // Older deployments may not have the original table yet.
  }

  await env.DB.batch(runnerSeedScores.map(([playerId, name, score]) =>
    env.DB.prepare(`
      INSERT OR IGNORE INTO runner_leaderboard (player_id, name, score, updated_at)
      VALUES (?, ?, ?, 0)
    `).bind(playerId, name, score)
  ));
}

async function getRunnerHighscores(request, env) {
  await ensureRunnerLeaderboard(env);
  const playerId = new URL(request.url).searchParams.get("playerId");
  const result = await env.DB.prepare(`
    SELECT player_id, name, score
    FROM runner_leaderboard
    ORDER BY
      CASE WHEN player_id = 'seed-scout' THEN 0 ELSE 1 END ASC,
      score DESC,
      updated_at ASC,
      name COLLATE NOCASE ASC
    LIMIT 20
  `).all();

  let personalBest = 0;
  if (validToken(playerId)) {
    const personal = await env.DB.prepare(
      "SELECT score FROM runner_leaderboard WHERE player_id = ?"
    ).bind(playerId).first();
    personalBest = personal?.score || 0;
  }

  return json({ highscores: result.results, personalBest });
}

async function saveRunnerHighscore(request, env) {
  await ensureRunnerLeaderboard(env);
  const body = await request.json();
  const playerId = body.playerId;
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const score = body.score;

  if (!validToken(playerId)) {
    return json({ error: "Your high-score session is invalid. Refresh and try again." }, 400);
  }
  if (!name || name.length > 24) {
    return json({ error: "Choose a name between 1 and 24 characters." }, 400);
  }
  if (!Number.isSafeInteger(score) || score < 1 || score > 1000000) {
    return json({ error: "That score is not valid." }, 400);
  }

  const now = Math.floor(Date.now() / 1000);
  await env.DB.prepare(`
    INSERT INTO runner_leaderboard (player_id, name, score, updated_at)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(player_id) DO UPDATE SET
      name = excluded.name,
      score = excluded.score,
      updated_at = excluded.updated_at
    WHERE excluded.score > runner_leaderboard.score
  `).bind(playerId, name, score, now).run();

  const personal = await env.DB.prepare(
    "SELECT name, score FROM runner_leaderboard WHERE player_id = ?"
  ).bind(playerId).first();

  return json({ saved: true, personalBest: personal.score, name: personal.name });
}

async function getResults(env) {
  const result = await env.DB.prepare(`
    SELECT voters.id, voters.name, votes.game_id, votes.value
    FROM voters
    LEFT JOIN votes ON votes.voter_id = voters.id
    ORDER BY voters.updated_at ASC, voters.name COLLATE NOCASE ASC
  `).all();

  const participants = new Map();

  for (const row of result.results) {
    if (!participants.has(row.id)) participants.set(row.id, { name: row.name, votes: {} });
    if (row.game_id && row.value) participants.get(row.id).votes[row.game_id] = row.value;
  }

  return json({ participants: [...participants.values()] });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(request);

    try {
      if (url.pathname === "/api/games" && request.method === "GET") {
        return json({ games: await getGames(request, env) });
      }
      if (url.pathname === "/api/my-vote" && request.method === "GET") return getMyVote(request, env);
      if (url.pathname === "/api/results" && request.method === "GET") return getResults(env);
      if (url.pathname === "/api/runner/highscores" && request.method === "GET") return getRunnerHighscores(request, env);
      if (url.pathname === "/api/runner/highscores" && request.method === "POST") return saveRunnerHighscore(request, env);
      if (url.pathname === "/api/vote" && request.method === "POST") return saveVote(request, env);
      if (url.pathname === "/api/vote" && request.method === "DELETE") return resetVote(request, env);
      if (url.pathname === "/api/votes" && request.method === "DELETE") return resetAllVotes(env);
      return json({ error: "Not found." }, 404);
    } catch (error) {
      console.error("Worker request failed:", error);
      if (url.pathname.startsWith("/api/runner/highscores")) {
        return json({ error: "Leaderboard database error: " + (error?.message || "Unknown error.") }, 500);
      }
      return json({ error: "The request could not be completed. Check the database setup and try again." }, 500);
    }
  }
};
