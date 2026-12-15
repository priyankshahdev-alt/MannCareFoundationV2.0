-- Content tables for MANN Care Foundation.
-- site_sections is read by Neon Realtime, so it keeps a primary key and must not
-- have row-level security enabled. Only the Node API writes to it.

CREATE TABLE IF NOT EXISTS site_sections (
  section_key text PRIMARY KEY,
  content jsonb NOT NULL,
  version integer NOT NULL DEFAULT 1,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by text
);

CREATE TABLE IF NOT EXISTS admin_users (
  id uuid PRIMARY KEY,
  username text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS admin_sessions (
  token_hash text PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL
);

CREATE INDEX IF NOT EXISTS admin_sessions_expires_idx ON admin_sessions (expires_at);
CREATE INDEX IF NOT EXISTS admin_sessions_user_idx ON admin_sessions (user_id);

CREATE TABLE IF NOT EXISTS content_revisions (
  id bigserial PRIMARY KEY,
  section_key text NOT NULL,
  version integer NOT NULL,
  content jsonb NOT NULL,
  replaced_at timestamptz NOT NULL DEFAULT now(),
  replaced_by text
);

CREATE INDEX IF NOT EXISTS content_revisions_section_idx
  ON content_revisions (section_key, id DESC);
