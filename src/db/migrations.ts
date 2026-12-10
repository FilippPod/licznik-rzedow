import type { SQLiteDatabase } from 'expo-sqlite';

/**
 * Migracje uruchamiane przy starcie. Nowe zmiany schematu dopisujemy
 * jako kolejny element tablicy – nigdy nie edytujemy już wydanych.
 */
export const migrations: string[] = [
  // 1 – schemat z planu (sekcja 2) + ruler_step dla automatycznej linijki
  `
  CREATE TABLE projects (
    id            TEXT PRIMARY KEY,
    name          TEXT NOT NULL,
    status        TEXT NOT NULL DEFAULT 'active',
    current_row   INTEGER NOT NULL DEFAULT 0,
    goal_row      INTEGER,
    repeat_length INTEGER,
    cover_uri     TEXT,
    pattern_uri   TEXT,
    pattern_type  TEXT,
    ruler_y       REAL,
    ruler_step    REAL NOT NULL DEFAULT 0,
    notes         TEXT DEFAULT '',
    created_at    INTEGER NOT NULL,
    updated_at    INTEGER NOT NULL
  );

  CREATE TABLE sessions (
    id          TEXT PRIMARY KEY,
    project_id  TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    started_at  INTEGER NOT NULL,
    ended_at    INTEGER,
    rows_added  INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE row_events (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id  TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    delta       INTEGER NOT NULL,
    row_after   INTEGER NOT NULL,
    at          INTEGER NOT NULL
  );

  CREATE TABLE extra_counters (
    id          TEXT PRIMARY KEY,
    project_id  TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    label       TEXT NOT NULL,
    value       INTEGER NOT NULL DEFAULT 0,
    reset_every INTEGER
  );

  CREATE INDEX idx_sessions_project ON sessions(project_id, started_at);
  CREATE INDEX idx_events_at ON row_events(at);
  CREATE INDEX idx_events_project ON row_events(project_id, id);
  `,
  // 2 – linijka przyklejona do wzoru: kierunek ruchu przy +1, a ruler_y/ruler_step
  //     liczone odtąd jako ułamek wysokości dokumentu (stare wartości dotyczyły ekranu).
  `
  ALTER TABLE projects ADD COLUMN ruler_mode TEXT NOT NULL DEFAULT 'up';
  UPDATE projects SET ruler_step = 0;
  `,
  // 3 – linijka domyślnie stoi przy +1 (przesuwa się ją ręcznie).
  `
  UPDATE projects SET ruler_mode = 'off';
  `,
];

export function migrate(db: SQLiteDatabase) {
  db.execSync('CREATE TABLE IF NOT EXISTS schema_version (version INTEGER NOT NULL);');
  const row = db.getFirstSync<{ version: number }>('SELECT version FROM schema_version LIMIT 1');
  let current = row?.version ?? 0;
  if (!row) db.runSync('INSERT INTO schema_version (version) VALUES (0)');

  while (current < migrations.length) {
    const sql = migrations[current];
    db.withTransactionSync(() => {
      db.execSync(sql);
      db.runSync('UPDATE schema_version SET version = ?', current + 1);
    });
    current++;
  }
}
