CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL DEFAULT '',
  auth_provider TEXT NOT NULL DEFAULT 'normal',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS short_links (
  id TEXT PRIMARY KEY,
  owner_id TEXT DEFAULT NULL,
  code TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  target_url TEXT NOT NULL,
  clicks INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  tags TEXT NOT NULL DEFAULT '',
  password_hash TEXT NOT NULL DEFAULT '',
  expires_at TEXT DEFAULT NULL,
  max_clicks INTEGER DEFAULT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS link_clicks (
  id TEXT PRIMARY KEY,
  short_link_id TEXT NOT NULL REFERENCES short_links(id) ON DELETE CASCADE,
  referrer TEXT NOT NULL DEFAULT 'Direct',
  user_agent TEXT NOT NULL DEFAULT '',
  clicked_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS link_hubs (
  id TEXT PRIMARY KEY,
  owner_id TEXT DEFAULT NULL,
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  handle TEXT NOT NULL,
  bio TEXT NOT NULL DEFAULT '',
  badge TEXT NOT NULL DEFAULT 'HACKLAB',
  theme TEXT NOT NULL DEFAULT 'electric',
  accent_color TEXT NOT NULL DEFAULT '#0066FF',
  avatar_text TEXT NOT NULL DEFAULT 'HL',
  social_links TEXT NOT NULL DEFAULT '{}',
  button_style TEXT NOT NULL DEFAULT 'glass',
  is_published INTEGER NOT NULL DEFAULT 1,
  views INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS hub_links (
  id TEXT PRIMARY KEY,
  hub_id TEXT NOT NULL REFERENCES link_hubs(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  url TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  icon TEXT NOT NULL DEFAULT 'link',
  sort_order INTEGER NOT NULL DEFAULT 0,
  clicks INTEGER NOT NULL DEFAULT 0,
  is_featured INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS qr_codes (
  id TEXT PRIMARY KEY,
  owner_id TEXT DEFAULT NULL,
  name TEXT NOT NULL,
  payload_type TEXT NOT NULL DEFAULT 'url',
  payload_value TEXT NOT NULL,
  fg_color TEXT NOT NULL DEFAULT '#0066FF',
  bg_color TEXT NOT NULL DEFAULT '#FFFFFF',
  frame_style TEXT NOT NULL DEFAULT 'badge',
  frame_label TEXT NOT NULL DEFAULT 'POWERED BY HACKLAB',
  include_logo INTEGER NOT NULL DEFAULT 1,
  error_level TEXT NOT NULL DEFAULT 'H',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
