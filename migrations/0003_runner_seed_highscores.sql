CREATE TABLE runner_highscores_new (
  player_id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  score INTEGER NOT NULL CHECK (score >= 0),
  updated_at INTEGER NOT NULL
);

INSERT INTO runner_highscores_new (player_id, name, score, updated_at)
SELECT player_id, name, score, updated_at
FROM runner_highscores;

DROP TABLE runner_highscores;

ALTER TABLE runner_highscores_new RENAME TO runner_highscores;

CREATE INDEX runner_highscores_score_idx
  ON runner_highscores(score DESC, updated_at ASC);

INSERT OR IGNORE INTO runner_highscores (player_id, name, score, updated_at) VALUES
  ('seed-hoovey', 'Hoovey', 0, 0),
  ('seed-scout', 'Scout', 0, 0),
  ('seed-binding', 'Binding', 999999, 0),
  ('seed-boring-andy', 'Boring Andy', 2000, 0),
  ('seed-badass-sniper-main', 'Badass Sniper Main', 3400, 0),
  ('seed-quick-fix-medic', 'Quick Fix Medic', 4000, 0),
  ('seed-stoner-engie', 'Stoner Engie', 4200, 0),
  ('seed-tryhard-scunt', 'Tryhard Scunt', 6666, 0),
  ('seed-secret-santa', 'Secret Santa', 7000, 0),
  ('seed-case-addict-soldier', 'Case Addict Soldier', 7777, 0),
  ('seed-probably-cheating-sniper', 'Probably Cheating Sniper', 10000, 0),
  ('seed-gaben', 'Gaben', 2, 0);
