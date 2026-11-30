CREATE TABLE IF NOT EXISTS voters (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS votes (
  voter_id TEXT NOT NULL REFERENCES voters(id) ON DELETE CASCADE,
  game_id TEXT NOT NULL,
  value INTEGER NOT NULL CHECK (value IN (-1, 1)),
  PRIMARY KEY (voter_id, game_id)
);

CREATE INDEX IF NOT EXISTS votes_game_id_idx ON votes(game_id);
