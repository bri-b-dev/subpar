import { getDb } from './client'

export async function initDb(): Promise<void> {
  const db = await getDb()

  await db.execAsync(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS training_sessions (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL,
      date TEXT NOT NULL,
      duration_min INTEGER NOT NULL DEFAULT 0,
      type TEXT NOT NULL CHECK (type IN ('free', 'drill')),
      drill_template_id TEXT,
      result_value TEXT,
      hcp_at_session REAL,
      feeling INTEGER NOT NULL CHECK (feeling BETWEEN 1 AND 5),
      notes TEXT,
      synced_at TEXT
    );

    CREATE TABLE IF NOT EXISTS hcp_rounds (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL,
      date TEXT NOT NULL,
      course_name TEXT NOT NULL,
      course_rating REAL NOT NULL,
      slope INTEGER NOT NULL,
      score_differential REAL NOT NULL,
      gross_score INTEGER,
      source TEXT NOT NULL CHECK (source IN ('manual', 'pdf_import')),
      synced_at TEXT
    );

    CREATE TABLE IF NOT EXISTS hcp_snapshots (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL,
      date TEXT NOT NULL,
      handicap_index REAL NOT NULL
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_sessions_user_date
      ON training_sessions (user_id, date DESC);

    CREATE INDEX IF NOT EXISTS idx_rounds_user_date
      ON hcp_rounds (user_id, date DESC);

    CREATE INDEX IF NOT EXISTS idx_snapshots_user_date
      ON hcp_snapshots (user_id, date DESC);
  `)
}
