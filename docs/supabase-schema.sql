-- Run this in the Supabase SQL Editor to set up SubPar tables

CREATE TABLE training_sessions (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES auth.users NOT NULL,
  date DATE NOT NULL,
  duration_min INTEGER NOT NULL DEFAULT 0,
  type TEXT NOT NULL CHECK (type IN ('free', 'drill')),
  drill_template_id TEXT,
  result_value TEXT,
  hcp_at_session REAL,
  feeling INTEGER NOT NULL CHECK (feeling BETWEEN 1 AND 5),
  notes TEXT,
  synced_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE hcp_rounds (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES auth.users NOT NULL,
  date DATE NOT NULL,
  course_name TEXT NOT NULL,
  course_rating REAL NOT NULL,
  slope INTEGER NOT NULL,
  score_differential REAL NOT NULL,
  gross_score INTEGER,
  source TEXT NOT NULL CHECK (source IN ('manual', 'pdf_import')),
  synced_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE hcp_snapshots (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES auth.users NOT NULL,
  date DATE NOT NULL,
  handicap_index REAL NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Row Level Security
ALTER TABLE training_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE hcp_rounds ENABLE ROW LEVEL SECURITY;
ALTER TABLE hcp_snapshots ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users see own sessions" ON training_sessions FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users see own rounds" ON hcp_rounds FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users see own snapshots" ON hcp_snapshots FOR ALL USING (auth.uid() = user_id);
