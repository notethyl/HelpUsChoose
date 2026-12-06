CREATE TABLE IF NOT EXISTS runner_highscores (
  player_id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  score INTEGER NOT NULL CHECK (score > 0),
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS runner_highscores_score_idx
  ON runner_highscores(score DESC, updated_at ASC);
