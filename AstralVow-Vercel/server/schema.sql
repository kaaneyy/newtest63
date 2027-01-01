-- v1. Run once per database (idempotent). Deploy future changes as migrations.
CREATE TABLE IF NOT EXISTS players (
  id uuid PRIMARY KEY, username varchar(20) UNIQUE NOT NULL, password_hash text NOT NULL,
  division int NOT NULL DEFAULT 0, lp int NOT NULL DEFAULT 0,
  games int NOT NULL DEFAULT 0, wins int NOT NULL DEFAULT 0,
  marks int NOT NULL DEFAULT 0, shards int NOT NULL DEFAULT 0, crowns int NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS sessions (
  digest text PRIMARY KEY, player uuid NOT NULL REFERENCES players ON DELETE CASCADE,
  expires double precision NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires);
CREATE TABLE IF NOT EXISTS stories (
  player uuid PRIMARY KEY REFERENCES players ON DELETE CASCADE,
  revision int NOT NULL, save jsonb NOT NULL
);
CREATE TABLE IF NOT EXISTS waiting (
  player uuid PRIMARY KEY REFERENCES players, mode text NOT NULL CHECK(mode IN ('league','cup')),
  team jsonb NOT NULL, power int NOT NULL, joined double precision NOT NULL, seen double precision NOT NULL
);
CREATE INDEX IF NOT EXISTS waiting_order ON waiting(mode,joined);
CREATE TABLE IF NOT EXISTS contests (
  id uuid PRIMARY KEY, mode text NOT NULL CHECK(mode IN ('league','cup')),
  roster jsonb NOT NULL, rounds jsonb NOT NULL, round int NOT NULL DEFAULT 1,
  status text NOT NULL CHECK(status IN ('preparing','playing','finished')),
  started double precision, deadline double precision NOT NULL, lease uuid
);
CREATE INDEX IF NOT EXISTS contest_due ON contests(status,deadline);
CREATE TABLE IF NOT EXISTS participants (
  player uuid PRIMARY KEY REFERENCES players, contest uuid NOT NULL REFERENCES contests ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS contest_seats ON participants(contest);
CREATE TABLE IF NOT EXISTS battles (
  contest uuid NOT NULL REFERENCES contests ON DELETE CASCADE, round int NOT NULL,
  a uuid NOT NULL REFERENCES players, b uuid NOT NULL REFERENCES players,
  winner uuid NOT NULL CHECK(winner=a OR winner=b), margin int NOT NULL,
  replay text NOT NULL, PRIMARY KEY(contest,round,a), UNIQUE(contest,round,b)
);
