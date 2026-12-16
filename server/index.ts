import express, { type Request, type Response, type NextFunction } from 'express';
import http from 'node:http';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'node:path';
import fs from 'node:fs';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { db, initDatabase, uid } from './db.js';

dotenv.config();

initDatabase();

const app = express();
const PORT = Number(process.env.PORT || 4200);
const JWT_SECRET = process.env.JWT_SECRET || 'hacklab-links-dev-secret-change-in-prod';

interface AuthUser {
  id: string;
  email: string;
  name: string;
  authProvider: 'normal' | 'hacklab_sso';
  adFree: boolean;
}

interface AuthedRequest extends Request {
  user?: AuthUser;
}

app.use(cors());
app.use(express.json({ limit: '1mb' }));

function signUserToken(user: AuthUser): string {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      name: user.name,
      authProvider: user.authProvider,
      adFree: user.adFree,
    },
    JWT_SECRET,
    { expiresIn: '14d' }
  );
}

function optionalAuth(req: AuthedRequest, _res: Response, next: NextFunction): void {
  const header = req.get('authorization');
  if (header && header.startsWith('Bearer ')) {
    const token = header.slice(7).trim();
    try {
      const payload = jwt.verify(token, JWT_SECRET) as {
        sub: string;
        email: string;
        name: string;
        authProvider: 'normal' | 'hacklab_sso';
        adFree: boolean;
      };
      req.user = {
        id: payload.sub,
        email: payload.email,
        name: payload.name,
        authProvider: payload.authProvider,
        adFree: payload.authProvider === 'hacklab_sso',
      };
    } catch {
      // Invalid or expired token -> treat as guest
    }
  }
  next();
}

app.use(optionalAuth);

function p(v: string | string[]): string {
  return Array.isArray(v) ? v[0] ?? '' : v;
}

function sanitizeCode(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
}

function isValidHttpUrl(value: string): boolean {
  try {
    const u = new URL(value);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'hacklab-links', time: new Date().toISOString() });
});

// ========================
// AUTH & HACKLAB SSO API
// ========================
app.get('/api/auth/me', (req: AuthedRequest, res) => {
  res.json({ user: req.user ?? null });
});

app.post('/api/auth/register', (req, res) => {
  const { name, email, password } = req.body ?? {};
  if (!name || typeof name !== 'string' || !name.trim()) {
    res.status(400).json({ error: 'Name is required.' });
    return;
  }
  if (!email || typeof email !== 'string' || !email.includes('@')) {
    res.status(400).json({ error: 'Valid email is required.' });
    return;
  }
  if (!password || typeof password !== 'string' || password.length < 6) {
    res.status(400).json({ error: 'Password must be at least 6 characters.' });
    return;
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail);
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const id = uid('usr_');
  const hash = bcrypt.hashSync(password, 10);
  db.prepare(
    `INSERT INTO users (id, email, name, password_hash, auth_provider) VALUES (?, ?, ?, ?, 'normal')`
  ).run(id, normalizedEmail, name.trim(), hash);

  const user: AuthUser = {
    id,
    email: normalizedEmail,
    name: name.trim(),
    authProvider: 'normal',
    adFree: false,
  };
  res.status(201).json({ token: signUserToken(user), user });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body ?? {};
  if (!email || typeof email !== 'string' || !password || typeof password !== 'string') {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  const normalizedEmail = email.trim().toLowerCase();
  const row = db.prepare('SELECT * FROM users WHERE email = ?').get(normalizedEmail) as
    | { id: string; email: string; name: string; password_hash: string; auth_provider: string }
    | undefined;

  if (!row || !row.password_hash || !bcrypt.compareSync(password, row.password_hash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const provider = row.auth_provider === 'hacklab_sso' ? 'hacklab_sso' : 'normal';
  const user: AuthUser = {
    id: row.id,
    email: row.email,
    name: row.name,
    authProvider: provider,
    adFree: provider === 'hacklab_sso',
  };
  res.json({ token: signUserToken(user), user });
});

app.post('/api/auth/sso-callback', (req, res) => {
  const { access_token, email: fallbackEmail, name: fallbackName } = req.body ?? {};

  let ssoEmail = typeof fallbackEmail === 'string' ? fallbackEmail.trim().toLowerCase() : '';
  let ssoName = typeof fallbackName === 'string' ? fallbackName.trim() : '';

  if (typeof access_token === 'string' && access_token.trim()) {
    const decoded = jwt.decode(access_token.trim()) as
      | { email?: string; user_metadata?: { full_name?: string; name?: string }; sub?: string }
      | null;
    if (decoded?.email) {
      ssoEmail = decoded.email.trim().toLowerCase();
      ssoName =
        decoded.user_metadata?.full_name ||
        decoded.user_metadata?.name ||
        ssoEmail.split('@')[0] ||
        'HackLab Member';
    }
  }

  if (!ssoEmail) {
    res.status(400).json({ error: 'Invalid HackLab SSO payload.' });
    return;
  }
  if (!ssoName) {
    ssoName = ssoEmail.split('@')[0] || 'HackLab Member';
  }

  const existing = db.prepare('SELECT * FROM users WHERE email = ?').get(ssoEmail) as
    | { id: string; email: string; name: string }
    | undefined;

  let userId: string;
  if (existing) {
    userId = existing.id;
    db.prepare(`UPDATE users SET auth_provider = 'hacklab_sso', name = ? WHERE id = ?`).run(ssoName, userId);
  } else {
    userId = uid('usr_');
    db.prepare(
      `INSERT INTO users (id, email, name, password_hash, auth_provider) VALUES (?, ?, ?, '', 'hacklab_sso')`
    ).run(userId, ssoEmail, ssoName);
  }

  const user: AuthUser = {
    id: userId,
    email: ssoEmail,
    name: ssoName,
    authProvider: 'hacklab_sso',
    adFree: true,
  };
  res.json({ token: signUserToken(user), user });
});

// ========================
// OVERVIEW (Authenticated History Only)
// ========================
app.get('/api/overview', (req: AuthedRequest, res) => {
  if (!req.user) {
    res.json({
      shortLinks: 0,
      shortClicks: 0,
      linkHubs: 0,
      hubViews: 0,
      hubClicks: 0,
      savedQrs: 0,
      recentClicks: [],
    });
    return;
  }

  const ownerId = req.user.id;
  const shortStats = db
    .prepare('SELECT COUNT(*) as totalLinks, COALESCE(SUM(clicks), 0) as totalClicks FROM short_links WHERE owner_id = ?')
    .get(ownerId) as { totalLinks: number; totalClicks: number };
  const hubStats = db
    .prepare('SELECT COUNT(*) as totalHubs, COALESCE(SUM(views), 0) as totalViews FROM link_hubs WHERE owner_id = ?')
    .get(ownerId) as { totalHubs: number; totalViews: number };
  const hubLinkStats = db
    .prepare(
      `SELECT COALESCE(SUM(hl.clicks), 0) as totalHubClicks
       FROM hub_links hl
       JOIN link_hubs h ON h.id = hl.hub_id
       WHERE h.owner_id = ?`
    )
    .get(ownerId) as { totalHubClicks: number };
  const qrStats = db
    .prepare('SELECT COUNT(*) as totalQrs FROM qr_codes WHERE owner_id = ?')
    .get(ownerId) as { totalQrs: number };

  const recentClicks = db
    .prepare(
      `SELECT c.id, c.referrer, c.clicked_at, s.code, s.title
       FROM link_clicks c
       JOIN short_links s ON s.id = c.short_link_id
       WHERE s.owner_id = ?
       ORDER BY c.clicked_at DESC
       LIMIT 8`
    )
    .all(ownerId);

  res.json({
    shortLinks: shortStats.totalLinks,
    shortClicks: shortStats.totalClicks,
    linkHubs: hubStats.totalHubs,
    hubViews: hubStats.totalViews,
    hubClicks: hubLinkStats.totalHubClicks,
    savedQrs: qrStats.totalQrs,
    recentClicks,
  });
});

// ========================
// SHORT LINKS API
// ========================
app.get('/api/links', (req: AuthedRequest, res) => {
  if (!req.user) {
    res.json([]);
    return;
  }
  const rows = db.prepare('SELECT * FROM short_links WHERE owner_id = ? ORDER BY created_at DESC').all(req.user.id);
  res.json(rows);
});

app.post('/api/links', (req: AuthedRequest, res) => {
  const { title, target_url, code, tags } = req.body ?? {};
  if (!target_url || typeof target_url !== 'string' || !isValidHttpUrl(target_url.trim())) {
    res.status(400).json({ error: 'Please enter a valid http:// or https:// destination URL.' });
    return;
  }

  let finalCode = typeof code === 'string' && code.trim() ? sanitizeCode(code) : `hl-${uid('').slice(0, 5)}`;
  if (!finalCode || finalCode.length < 2) {
    res.status(400).json({ error: 'Short code must be at least 2 characters (letters, numbers, - or _).' });
    return;
  }

  const existing = db.prepare('SELECT id, owner_id FROM short_links WHERE code = ?').get(finalCode) as
    | { id: string; owner_id: string | null }
    | undefined;
  const cleanTitle = typeof title === 'string' && title.trim() ? title.trim() : new URL(target_url.trim()).hostname;
  const cleanTags = typeof tags === 'string' ? tags.trim() : '';

  if (existing) {
    if (existing.owner_id && existing.owner_id !== req.user?.id) {
      res.status(409).json({ error: `Short code "${finalCode}" is already taken.` });
      return;
    }
    db.prepare(
      "UPDATE short_links SET owner_id = ?, title = ?, target_url = ?, tags = ?, is_active = 1, updated_at = datetime('now') WHERE id = ?"
    ).run(req.user?.id ?? existing.owner_id ?? null, cleanTitle, target_url.trim(), cleanTags, existing.id);
    res.json(db.prepare('SELECT * FROM short_links WHERE id = ?').get(existing.id));
    return;
  }

  const id = uid('lnk_');

  db.prepare(
    'INSERT INTO short_links (id, owner_id, code, title, target_url, tags) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(id, req.user?.id ?? null, finalCode, cleanTitle, target_url.trim(), cleanTags);

  const created = db.prepare('SELECT * FROM short_links WHERE id = ?').get(id);
  res.status(201).json(created);
});

app.patch('/api/links/:id', (req: AuthedRequest, res) => {
  const id = p(req.params.id);
  const existing = db.prepare('SELECT * FROM short_links WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Short link not found.' });
    return;
  }
  if (existing.owner_id && existing.owner_id !== req.user?.id) {
    res.status(403).json({ error: 'Unauthorized.' });
    return;
  }

  const { title, target_url, is_active, tags } = req.body ?? {};
  const nextTitle = typeof title === 'string' && title.trim() ? title.trim() : existing.title;
  const nextUrl =
    typeof target_url === 'string' && target_url.trim()
      ? isValidHttpUrl(target_url.trim())
        ? target_url.trim()
        : null
      : existing.target_url;

  if (!nextUrl) {
    res.status(400).json({ error: 'Invalid destination URL.' });
    return;
  }

  const nextActive = typeof is_active === 'boolean' ? (is_active ? 1 : 0) : existing.is_active;
  const nextTags = typeof tags === 'string' ? tags.trim() : existing.tags;

  db.prepare(
    "UPDATE short_links SET title = ?, target_url = ?, is_active = ?, tags = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(nextTitle as string, nextUrl as string, nextActive as number, nextTags as string, id);

  res.json(db.prepare('SELECT * FROM short_links WHERE id = ?').get(id));
});

app.delete('/api/links/:id', (req: AuthedRequest, res) => {
  const id = p(req.params.id);
  const existing = db.prepare('SELECT owner_id FROM short_links WHERE id = ?').get(id) as
    | { owner_id: string | null }
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Short link not found.' });
    return;
  }
  if (existing.owner_id && existing.owner_id !== req.user?.id) {
    res.status(403).json({ error: 'Unauthorized.' });
    return;
  }
  db.prepare('DELETE FROM short_links WHERE id = ?').run(id);
  res.json({ deleted: true });
});

// ========================
// LINK HUBS API
// ========================
app.get('/api/hubs', (req: AuthedRequest, res) => {
  if (!req.user) {
    res.json([]);
    return;
  }
  const hubs = db
    .prepare('SELECT * FROM link_hubs WHERE owner_id = ? ORDER BY created_at DESC')
    .all(req.user.id) as Array<Record<string, unknown>>;
  const linksStmt = db.prepare('SELECT * FROM hub_links WHERE hub_id = ? ORDER BY sort_order ASC, id ASC');
  const enriched = hubs.map((h) => ({
    ...h,
    links: linksStmt.all(h.id as string),
  }));
  res.json(enriched);
});

app.get('/api/hubs/slug/:slug', (req, res) => {
  const slug = sanitizeCode(req.params.slug);
  const hub = db.prepare('SELECT * FROM link_hubs WHERE slug = ?').get(slug) as Record<string, unknown> | undefined;
  if (!hub) {
    res.status(404).json({ error: 'LinkHub not found.' });
    return;
  }
  const trackView = req.query.track === '1';
  if (trackView) {
    db.prepare('UPDATE link_hubs SET views = views + 1 WHERE id = ?').run(hub.id as string);
    hub.views = Number(hub.views ?? 0) + 1;
  }
  const links = db
    .prepare('SELECT * FROM hub_links WHERE hub_id = ? ORDER BY sort_order ASC, id ASC')
    .all(hub.id as string);
  res.json({ ...hub, links });
});

app.post('/api/hubs', (req: AuthedRequest, res) => {
  const { slug, title, handle, bio, badge, theme, accent_color, avatar_text } = req.body ?? {};
  const cleanSlug = typeof slug === 'string' ? sanitizeCode(slug) : '';
  if (!cleanSlug || cleanSlug.length < 2) {
    res.status(400).json({ error: 'Hub slug must be at least 2 characters.' });
    return;
  }
  if (!title || typeof title !== 'string' || !title.trim()) {
    res.status(400).json({ error: 'Hub title is required.' });
    return;
  }
  const exists = db.prepare('SELECT id FROM link_hubs WHERE slug = ?').get(cleanSlug);
  if (exists) {
    res.status(409).json({ error: `Hub slug "${cleanSlug}" already exists.` });
    return;
  }

  const id = uid('hub_');
  const cleanHandle =
    typeof handle === 'string' && handle.trim()
      ? handle.trim().startsWith('@')
        ? handle.trim()
        : `@${handle.trim()}`
      : `@${cleanSlug}`;
  const cleanAvatar =
    typeof avatar_text === 'string' && avatar_text.trim()
      ? avatar_text.trim().toUpperCase().slice(0, 3)
      : title.trim().slice(0, 2).toUpperCase();

  db.prepare(
    `INSERT INTO link_hubs (id, owner_id, slug, title, handle, bio, badge, theme, accent_color, avatar_text)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    req.user?.id ?? null,
    cleanSlug,
    title.trim(),
    cleanHandle,
    typeof bio === 'string' ? bio.trim() : '',
    typeof badge === 'string' && badge.trim() ? badge.trim().toUpperCase() : 'HACKLAB HUB',
    typeof theme === 'string' ? theme : 'electric',
    typeof accent_color === 'string' ? accent_color : '#0066FF',
    cleanAvatar
  );

  const created = db.prepare('SELECT * FROM link_hubs WHERE id = ?').get(id) as Record<string, unknown>;
  res.status(201).json({ ...created, links: [] });
});

app.patch('/api/hubs/:id', (req: AuthedRequest, res) => {
  const id = p(req.params.id);
  const existing = db.prepare('SELECT * FROM link_hubs WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!existing) {
    res.status(404).json({ error: 'LinkHub not found.' });
    return;
  }
  if (existing.owner_id && existing.owner_id !== req.user?.id) {
    res.status(403).json({ error: 'Unauthorized.' });
    return;
  }
  const { title, handle, bio, badge, theme, accent_color, avatar_text, is_published } = req.body ?? {};
  db.prepare(
    `UPDATE link_hubs
     SET title = ?, handle = ?, bio = ?, badge = ?, theme = ?, accent_color = ?, avatar_text = ?, is_published = ?, updated_at = datetime('now')
     WHERE id = ?`
  ).run(
    typeof title === 'string' && title.trim() ? title.trim() : (existing.title as string),
    typeof handle === 'string' && handle.trim() ? handle.trim() : (existing.handle as string),
    typeof bio === 'string' ? bio.trim() : (existing.bio as string),
    typeof badge === 'string' && badge.trim() ? badge.trim().toUpperCase() : (existing.badge as string),
    typeof theme === 'string' ? theme : (existing.theme as string),
    typeof accent_color === 'string' ? accent_color : (existing.accent_color as string),
    typeof avatar_text === 'string' && avatar_text.trim()
      ? avatar_text.trim().toUpperCase().slice(0, 3)
      : (existing.avatar_text as string),
    typeof is_published === 'boolean' ? (is_published ? 1 : 0) : (existing.is_published as number),
    id
  );
  const updated = db.prepare('SELECT * FROM link_hubs WHERE id = ?').get(id) as Record<string, unknown>;
  const links = db.prepare('SELECT * FROM hub_links WHERE hub_id = ? ORDER BY sort_order ASC, id ASC').all(id);
  res.json({ ...updated, links });
});

app.delete('/api/hubs/:id', (req: AuthedRequest, res) => {
  const id = p(req.params.id);
  const existing = db.prepare('SELECT owner_id FROM link_hubs WHERE id = ?').get(id) as
    | { owner_id: string | null }
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'LinkHub not found.' });
    return;
  }
  if (existing.owner_id && existing.owner_id !== req.user?.id) {
    res.status(403).json({ error: 'Unauthorized.' });
    return;
  }
  db.prepare('DELETE FROM link_hubs WHERE id = ?').run(id);
  res.json({ deleted: true });
});

app.post('/api/hubs/:id/links', (req, res) => {
  const hub = db.prepare('SELECT id FROM link_hubs WHERE id = ?').get(req.params.id);
  if (!hub) {
    res.status(404).json({ error: 'LinkHub not found.' });
    return;
  }
  const { label, url, description, icon, is_featured } = req.body ?? {};
  if (!label || typeof label !== 'string' || !label.trim()) {
    res.status(400).json({ error: 'Link label is required.' });
    return;
  }
  if (!url || typeof url !== 'string' || !isValidHttpUrl(url.trim())) {
    res.status(400).json({ error: 'Valid http:// or https:// URL is required.' });
    return;
  }

  const maxOrder = (
    db.prepare('SELECT COALESCE(MAX(sort_order), -1) as m FROM hub_links WHERE hub_id = ?').get(req.params.id) as {
      m: number;
    }
  ).m;

  const linkId = uid('hlk_');
  db.prepare(
    `INSERT INTO hub_links (id, hub_id, label, url, description, icon, sort_order, is_featured)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    linkId,
    req.params.id,
    label.trim(),
    url.trim(),
    typeof description === 'string' ? description.trim() : '',
    typeof icon === 'string' ? icon : 'link',
    maxOrder + 1,
    is_featured ? 1 : 0
  );

  res.status(201).json(db.prepare('SELECT * FROM hub_links WHERE id = ?').get(linkId));
});

app.patch('/api/hub-links/:linkId', (req, res) => {
  const existing = db.prepare('SELECT * FROM hub_links WHERE id = ?').get(req.params.linkId) as
    | Record<string, unknown>
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Hub link not found.' });
    return;
  }
  const { label, url, description, icon, is_featured, is_active, sort_order } = req.body ?? {};
  const nextUrl =
    typeof url === 'string' && url.trim()
      ? isValidHttpUrl(url.trim())
        ? url.trim()
        : null
      : existing.url;
  if (!nextUrl) {
    res.status(400).json({ error: 'Invalid URL.' });
    return;
  }
  db.prepare(
    `UPDATE hub_links
     SET label = ?, url = ?, description = ?, icon = ?, is_featured = ?, is_active = ?, sort_order = ?
     WHERE id = ?`
  ).run(
    typeof label === 'string' && label.trim() ? label.trim() : (existing.label as string),
    nextUrl as string,
    typeof description === 'string' ? description.trim() : (existing.description as string),
    typeof icon === 'string' ? icon : (existing.icon as string),
    typeof is_featured === 'boolean' ? (is_featured ? 1 : 0) : (existing.is_featured as number),
    typeof is_active === 'boolean' ? (is_active ? 1 : 0) : (existing.is_active as number),
    typeof sort_order === 'number' ? sort_order : (existing.sort_order as number),
    req.params.linkId
  );
  res.json(db.prepare('SELECT * FROM hub_links WHERE id = ?').get(req.params.linkId));
});

app.post('/api/hubs/:id/reorder', (req, res) => {
  const { orderedIds } = req.body ?? {};
  if (!Array.isArray(orderedIds)) {
    res.status(400).json({ error: 'orderedIds array is required.' });
    return;
  }
  const stmt = db.prepare('UPDATE hub_links SET sort_order = ? WHERE id = ? AND hub_id = ?');
  orderedIds.forEach((linkId: string, idx: number) => {
    stmt.run(idx, linkId, req.params.id);
  });
  const links = db.prepare('SELECT * FROM hub_links WHERE hub_id = ? ORDER BY sort_order ASC, id ASC').all(req.params.id);
  res.json(links);
});

app.delete('/api/hub-links/:linkId', (req, res) => {
  const info = db.prepare('DELETE FROM hub_links WHERE id = ?').run(req.params.linkId);
  if (info.changes === 0) {
    res.status(404).json({ error: 'Hub link not found.' });
    return;
  }
  res.json({ deleted: true });
});

app.post('/api/hub-links/:linkId/click', (req, res) => {
  const info = db.prepare('UPDATE hub_links SET clicks = clicks + 1 WHERE id = ?').run(req.params.linkId);
  if (info.changes === 0) {
    res.status(404).json({ error: 'Hub link not found.' });
    return;
  }
  res.json({ ok: true });
});

// ========================
// QR CODES API
// ========================
app.get('/api/qrs', (req: AuthedRequest, res) => {
  if (!req.user) {
    res.json([]);
    return;
  }
  const rows = db.prepare('SELECT * FROM qr_codes WHERE owner_id = ? ORDER BY created_at DESC').all(req.user.id);
  res.json(rows);
});

app.post('/api/qrs', (req: AuthedRequest, res) => {
  if (!req.user) {
    res.status(401).json({ error: 'Sign in to save QR presets to your HackLab library.' });
    return;
  }
  const { name, payload_type, payload_value, fg_color, bg_color, frame_style, frame_label, include_logo, error_level } =
    req.body ?? {};
  if (!payload_value || typeof payload_value !== 'string' || !payload_value.trim()) {
    res.status(400).json({ error: 'QR content payload is required.' });
    return;
  }
  const id = uid('qr_');
  db.prepare(
    `INSERT INTO qr_codes (id, owner_id, name, payload_type, payload_value, fg_color, bg_color, frame_style, frame_label, include_logo, error_level)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    req.user.id,
    typeof name === 'string' && name.trim() ? name.trim() : 'HackLab QR',
    typeof payload_type === 'string' ? payload_type : 'url',
    payload_value.trim(),
    typeof fg_color === 'string' ? fg_color : '#0066FF',
    typeof bg_color === 'string' ? bg_color : '#FFFFFF',
    typeof frame_style === 'string' ? frame_style : 'badge',
    typeof frame_label === 'string' ? frame_label.trim() : 'SCAN • HACKLAB',
    include_logo === false ? 0 : 1,
    typeof error_level === 'string' ? error_level : 'H'
  );
  res.status(201).json(db.prepare('SELECT * FROM qr_codes WHERE id = ?').get(id));
});

app.delete('/api/qrs/:id', (req: AuthedRequest, res) => {
  const id = p(req.params.id);
  const existing = db.prepare('SELECT owner_id FROM qr_codes WHERE id = ?').get(id) as
    | { owner_id: string | null }
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'QR preset not found.' });
    return;
  }
  if (existing.owner_id && existing.owner_id !== req.user?.id) {
    res.status(403).json({ error: 'Unauthorized.' });
    return;
  }
  db.prepare('DELETE FROM qr_codes WHERE id = ?').run(id);
  res.json({ deleted: true });
});

// ========================
// SHORT LINK REDIRECT (/s/:code)
// ========================
app.get('/s/:code', (req, res) => {
  const code = sanitizeCode(req.params.code);
  const link = db.prepare('SELECT * FROM short_links WHERE code = ?').get(code) as
    | { id: string; target_url: string; is_active: number }
    | undefined;

  if (!link || !link.is_active) {
    res.status(404).send(`
      <!doctype html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>HackLab Link — Not Found</title>
          <style>
            body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #050507; color: #f4f4f5; font-family: system-ui, sans-serif; }
            .card { max-width: 420px; padding: 32px; border-radius: 18px; background: #0d1017; border: 1px solid #1b2232; text-align: center; }
            .badge { display: inline-block; padding: 4px 10px; border-radius: 999px; font-size: 11px; letter-spacing: 0.12em; color: #38bdf8; background: rgba(0,102,255,0.14); border: 1px solid rgba(0,102,255,0.35); margin-bottom: 14px; }
            a { display: inline-block; margin-top: 18px; padding: 10px 18px; border-radius: 10px; background: #0066ff; color: white; text-decoration: none; font-weight: 600; font-size: 14px; }
          </style>
        </head>
        <body>
          <div class="card">
            <div class="badge">HACKLAB LINK UTILITY</div>
            <h1 style="margin: 0 0 8px; font-size: 22px;">Short link unavailable</h1>
            <p style="margin: 0; color: #9ca3af; font-size: 14px; line-height: 1.5;">
              The short code <strong>/s/${code}</strong> does not exist or has been paused by its HackLab owner.
            </p>
            <a href="/">Open HackLab Link &amp; QR Utility</a>
          </div>
        </body>
      </html>
    `);
    return;
  }

  db.prepare('UPDATE short_links SET clicks = clicks + 1 WHERE id = ?').run(link.id);
  const ref = req.get('referer') || 'Direct';
  const ua = req.get('user-agent') || '';
  db.prepare('INSERT INTO link_clicks (id, short_link_id, referrer, user_agent) VALUES (?, ?, ?, ?)').run(
    uid('clk_'),
    link.id,
    ref,
    ua.slice(0, 200)
  );

  const safeUrl = link.target_url.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const jsonUrl = JSON.stringify(link.target_url);
  let host = link.target_url;
  try {
    host = new URL(link.target_url).hostname;
  } catch {
    // keep raw
  }

  res.status(200).send(`<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Redirecting via HackLab...</title>
    <noscript><meta http-equiv="refresh" content="5;url=${safeUrl}" /></noscript>
    <style>
      * { box-sizing: border-box; margin: 0; padding: 0; }
      body { min-height: 100vh; display: grid; place-items: center; background: #050507; background-image: radial-gradient(ellipse 75% 45% at 50% 0%, rgba(0, 102, 255, 0.18), transparent 70%); color: #f4f4f5; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 20px; }
      .card { width: 100%; max-width: 420px; background: linear-gradient(180deg, rgba(14, 17, 25, 0.96), rgba(9, 11, 16, 0.98)); border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 24px; padding: 36px 28px; text-align: center; box-shadow: 0 24px 60px -15px rgba(0, 0, 0, 0.8), 0 0 50px -18px rgba(0, 102, 255, 0.45); }
      .logo-wrap { position: relative; width: 84px; height: 84px; margin: 0 auto 22px; display: grid; place-items: center; }
      .ring { position: absolute; inset: -6px; border-radius: 24px; border: 2px solid transparent; border-top-color: #0066ff; border-right-color: #38bdf8; animation: spin 1.6s linear infinite; }
      .logo-box { width: 76px; height: 76px; border-radius: 20px; background: #080a0f; border: 1px solid rgba(255, 255, 255, 0.1); display: grid; place-items: center; animation: pulseLogo 2.2s ease-in-out infinite; }
      @keyframes spin { to { transform: rotate(360deg); } }
      @keyframes pulseLogo { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.05); } }
      .pill { display: inline-block; padding: 4px 10px; border-radius: 999px; font-size: 10px; font-family: ui-monospace, monospace; letter-spacing: 0.16em; text-transform: uppercase; color: #38bdf8; background: rgba(0, 102, 255, 0.14); border: 1px solid rgba(0, 102, 255, 0.35); margin-bottom: 12px; }
      h1 { font-size: 20px; font-weight: 700; margin-bottom: 6px; }
      .dest { font-size: 13px; color: #9ca3af; font-family: ui-monospace, monospace; word-break: break-all; margin-bottom: 22px; }
      .bar-track { width: 100%; height: 6px; border-radius: 999px; background: rgba(255, 255, 255, 0.08); overflow: hidden; margin-bottom: 12px; }
      .bar-fill { height: 100%; width: 0%; border-radius: 999px; background: linear-gradient(90deg, #0066ff, #38bdf8); animation: fillBar 5s linear forwards; }
      @keyframes fillBar { from { width: 0%; } to { width: 100%; } }
      .meta { font-size: 12px; color: #9ca3af; font-family: ui-monospace, monospace; margin-bottom: 20px; }
      .btn { display: inline-block; padding: 10px 18px; border-radius: 12px; background: #0066ff; color: #fff; text-decoration: none; font-size: 13px; font-weight: 600; }
      .brand-foot { margin-top: 22px; font-size: 10px; font-family: ui-monospace, monospace; letter-spacing: 0.18em; color: #6b7280; text-transform: uppercase; }
    </style>
  </head>
  <body>
    <div class="card">
      <div class="logo-wrap"><div class="ring"></div><div class="logo-box">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="44" height="44" fill="none">
          <rect x="14" y="11" width="23" height="78" fill="#FFFFFF" />
          <rect x="63" y="11" width="23" height="78" fill="#FFFFFF" />
          <path d="M 37 10 L 47.5 10 L 47.5 38 C 47.5 44.5 50 47 56.5 47 L 65.5 47 C 75.5 47 82 51.5 85 59 L 49.5 59 C 41.5 59 37 55 37 47.5 Z" fill="#0066FF" />
          <path d="M 38.5 50.5 C 40.5 56 44.5 58.2 50 58.2 L 84 58.2" stroke="#38BDF8" stroke-width="2" stroke-linecap="round" />
        </svg>
      </div></div>
      <div class="pill">HACKLAB LINK • /s/${code}</div>
      <h1>Taking you to ${host.replace(/</g, '&lt;')}</h1>
      <p class="dest">${safeUrl}</p>
      <div class="bar-track"><div class="bar-fill"></div></div>
      <div class="meta">Redirecting in <span id="sec">5</span>s...</div>
      <a class="btn" href="${safeUrl}">Open Now &rarr;</a>
      <div class="brand-foot">Powered by HackLab Link &amp; QR</div>
    </div>
    <script>
      (function () {
        var target = ${jsonUrl};
        var left = 5;
        var el = document.getElementById('sec');
        var t = setInterval(function () {
          left -= 1;
          if (el && left >= 0) el.textContent = String(left);
          if (left <= 0) { clearInterval(t); window.location.replace(target); }
        }, 1000);
      })();
    </script>
  </body>
</html>`);
});

// ========================
// STATIC / SPA FALLBACK
// ========================
const distDir = path.join(process.cwd(), 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

const server = http.createServer({ maxHeaderSize: 65536 }, app);
server.listen(PORT, () => {
  console.log(`HackLab Link & QR Utility server running on http://localhost:${PORT}`);
});
