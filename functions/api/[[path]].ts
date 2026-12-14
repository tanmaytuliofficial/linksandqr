interface D1Prepared {
  bind(...values: unknown[]): D1Prepared;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  run(): Promise<{ meta?: { changes?: number } }>;
}

interface D1Like {
  prepare(query: string): D1Prepared;
}

interface Env {
  DB?: D1Like;
  JWT_SECRET?: string;
}

interface AuthUser {
  id: string;
  email: string;
  name: string;
  authProvider: 'normal' | 'hacklab_sso';
  adFree: boolean;
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function uid(prefix = ''): string {
  return `${prefix}${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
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

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function signJwt(user: AuthUser, secret: string): Promise<string> {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).replace(/=/g, '');
  const payload = btoa(
    JSON.stringify({ ...user, exp: Math.floor(Date.now() / 1000) + 14 * 86400 })
  ).replace(/=/g, '');
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${header}.${payload}`));
  const sigStr = btoa(String.fromCharCode(...new Uint8Array(sig)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '');
  return `${header}.${payload}.${sigStr}`;
}

async function verifyJwt(token: string, secret: string): Promise<AuthUser | null> {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/'))) as AuthUser & { exp?: number };
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) return null;
    const key = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify']
    );
    const sigBytes = Uint8Array.from(atob(parts[2].replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
    const ok = await crypto.subtle.verify(
      'HMAC',
      key,
      sigBytes,
      new TextEncoder().encode(`${parts[0]}.${parts[1]}`)
    );
    return ok ? payload : null;
  } catch {
    return null;
  }
}

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const part = token.split('.')[1];
    if (!part) return null;
    return JSON.parse(atob(part.replace(/-/g, '+').replace(/_/g, '/'))) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export const onRequest = async (context: { request: Request; env: Env }): Promise<Response> => {
  const db = context.env.DB;
  if (!db) {
    return json({ error: 'D1 database not bound yet', code: 'NO_D1_BINDING' }, 503);
  }

  const url = new URL(context.request.url);
  const path = url.pathname.replace(/^\/api/, '');
  const method = context.request.method.toUpperCase();
  const secret = context.env.JWT_SECRET || 'hacklab-links-edge-secret';

  const authHeader = context.request.headers.get('authorization');
  const bearer = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
  const user = bearer ? await verifyJwt(bearer, secret) : null;

  const body =
    method === 'POST' || method === 'PATCH'
      ? ((await context.request.json().catch(() => ({}))) as Record<string, unknown>)
      : {};

  if (path === '/health' && method === 'GET') {
    return json({ ok: true, service: 'hacklab-links-edge' });
  }

  if (path === '/auth/me' && method === 'GET') {
    return json({ user });
  }

  if (path === '/auth/register' && method === 'POST') {
    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    if (!name || !email.includes('@') || password.length < 6) {
      return json({ error: 'Valid name, email, and password (min 6 chars) required.' }, 400);
    }
    const exists = await db.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();
    if (exists) return json({ error: 'Account already exists.' }, 409);

    const id = uid('usr_');
    const hash = await sha256Hex(`${email}:${password}:${secret}`);
    await db
      .prepare(`INSERT INTO users (id, email, name, password_hash, auth_provider) VALUES (?, ?, ?, ?, 'normal')`)
      .bind(id, email, name, hash)
      .run();

    const u: AuthUser = { id, email, name, authProvider: 'normal', adFree: false };
    return json({ token: await signJwt(u, secret), user: u }, 201);
  }

  if (path === '/auth/login' && method === 'POST') {
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const row = await db
      .prepare('SELECT id, email, name, password_hash, auth_provider FROM users WHERE email = ?')
      .bind(email)
      .first<{ id: string; email: string; name: string; password_hash: string; auth_provider: string }>();

    const hash = await sha256Hex(`${email}:${password}:${secret}`);
    if (!row || row.password_hash !== hash) {
      return json({ error: 'Invalid email or password.' }, 401);
    }
    const provider = row.auth_provider === 'hacklab_sso' ? 'hacklab_sso' : 'normal';
    const u: AuthUser = {
      id: row.id,
      email: row.email,
      name: row.name,
      authProvider: provider,
      adFree: provider === 'hacklab_sso',
    };
    return json({ token: await signJwt(u, secret), user: u });
  }

  if (path === '/auth/sso-callback' && method === 'POST') {
    const accessToken = String(body.access_token || '');
    const decoded = accessToken ? decodeJwtPayload(accessToken) : null;
    const meta = (decoded?.user_metadata as Record<string, unknown> | undefined) || {};
    const email = String(decoded?.email || body.email || '').trim().toLowerCase();
    if (!email) return json({ error: 'Invalid HackLab SSO payload.' }, 400);

    const name = String(meta.full_name || meta.name || body.name || email.split('@')[0] || 'HackLab Member');
    const existing = await db.prepare('SELECT id FROM users WHERE email = ?').bind(email).first<{ id: string }>();
    let userId: string;
    if (existing) {
      userId = existing.id;
      await db.prepare(`UPDATE users SET auth_provider = 'hacklab_sso', name = ? WHERE id = ?`).bind(name, userId).run();
    } else {
      userId = uid('usr_');
      await db
        .prepare(`INSERT INTO users (id, email, name, password_hash, auth_provider) VALUES (?, ?, ?, '', 'hacklab_sso')`)
        .bind(userId, email, name)
        .run();
    }
    const u: AuthUser = { id: userId, email, name, authProvider: 'hacklab_sso', adFree: true };
    return json({ token: await signJwt(u, secret), user: u });
  }

  if (path === '/overview' && method === 'GET') {
    if (!user) {
      return json({
        shortLinks: 0,
        shortClicks: 0,
        linkHubs: 0,
        hubViews: 0,
        hubClicks: 0,
        savedQrs: 0,
        recentClicks: [],
      });
    }
    const shortStats = await db
      .prepare('SELECT COUNT(*) as totalLinks, COALESCE(SUM(clicks), 0) as totalClicks FROM short_links WHERE owner_id = ?')
      .bind(user.id)
      .first<{ totalLinks: number; totalClicks: number }>();
    const hubStats = await db
      .prepare('SELECT COUNT(*) as totalHubs, COALESCE(SUM(views), 0) as totalViews FROM link_hubs WHERE owner_id = ?')
      .bind(user.id)
      .first<{ totalHubs: number; totalViews: number }>();
    const qrStats = await db
      .prepare('SELECT COUNT(*) as totalQrs FROM qr_codes WHERE owner_id = ?')
      .bind(user.id)
      .first<{ totalQrs: number }>();
    const recent = await db
      .prepare(
        `SELECT c.id, c.referrer, c.clicked_at, s.code, s.title
         FROM link_clicks c JOIN short_links s ON s.id = c.short_link_id
         WHERE s.owner_id = ? ORDER BY c.clicked_at DESC LIMIT 8`
      )
      .bind(user.id)
      .all();

    return json({
      shortLinks: shortStats?.totalLinks ?? 0,
      shortClicks: shortStats?.totalClicks ?? 0,
      linkHubs: hubStats?.totalHubs ?? 0,
      hubViews: hubStats?.totalViews ?? 0,
      hubClicks: 0,
      savedQrs: qrStats?.totalQrs ?? 0,
      recentClicks: recent.results,
    });
  }

  if (path === '/links' && method === 'GET') {
    if (!user) return json([]);
    const rows = await db.prepare('SELECT * FROM short_links WHERE owner_id = ? ORDER BY created_at DESC').bind(user.id).all();
    return json(rows.results);
  }

  if (path === '/links' && method === 'POST') {
    const targetUrl = String(body.target_url || '').trim();
    if (!isValidHttpUrl(targetUrl)) return json({ error: 'Valid http/https URL required.' }, 400);
    const finalCode = body.code ? sanitizeCode(String(body.code)) : `hl-${uid('').slice(0, 5)}`;
    const existing = await db.prepare('SELECT id FROM short_links WHERE code = ?').bind(finalCode).first();
    if (existing) return json({ error: `Short code "${finalCode}" is already taken.` }, 409);

    const id = uid('lnk_');
    const title = String(body.title || '').trim() || new URL(targetUrl).hostname;
    const tags = String(body.tags || '').trim();
    await db
      .prepare('INSERT INTO short_links (id, owner_id, code, title, target_url, tags) VALUES (?, ?, ?, ?, ?, ?)')
      .bind(id, user?.id ?? null, finalCode, title, targetUrl, tags)
      .run();
    const created = await db.prepare('SELECT * FROM short_links WHERE id = ?').bind(id).first();
    return json(created, 201);
  }

  if (path === '/hubs' && method === 'GET') {
    if (!user) return json([]);
    const hubsRes = await db.prepare('SELECT * FROM link_hubs WHERE owner_id = ? ORDER BY created_at DESC').bind(user.id).all();
    const enriched = await Promise.all(
      hubsRes.results.map(async (h) => {
        const links = await db.prepare('SELECT * FROM hub_links WHERE hub_id = ? ORDER BY sort_order ASC').bind(h.id).all();
        return { ...h, links: links.results };
      })
    );
    return json(enriched);
  }

  if (path === '/hubs' && method === 'POST') {
    const slug = sanitizeCode(String(body.slug || ''));
    const title = String(body.title || '').trim();
    if (!slug || !title) return json({ error: 'Hub slug and title required.' }, 400);
    const exists = await db.prepare('SELECT id FROM link_hubs WHERE slug = ?').bind(slug).first();
    if (exists) return json({ error: `Hub slug "${slug}" already exists.` }, 409);
    const id = uid('hub_');
    const handle = String(body.handle || `@${slug}`).trim();
    await db
      .prepare(
        `INSERT INTO link_hubs (id, owner_id, slug, title, handle, bio, badge, theme, accent_color, avatar_text)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        id,
        user?.id ?? null,
        slug,
        title,
        handle.startsWith('@') ? handle : `@${handle}`,
        String(body.bio || ''),
        'HACKLAB HUB',
        String(body.theme || 'electric'),
        String(body.accent_color || '#0066FF'),
        title.slice(0, 2).toUpperCase()
      )
      .run();
    const created = await db.prepare('SELECT * FROM link_hubs WHERE id = ?').bind(id).first();
    return json({ ...created, links: [] }, 201);
  }

  if (path === '/qrs' && method === 'GET') {
    if (!user) return json([]);
    const rows = await db.prepare('SELECT * FROM qr_codes WHERE owner_id = ? ORDER BY created_at DESC').bind(user.id).all();
    return json(rows.results);
  }

  if (path === '/qrs' && method === 'POST') {
    if (!user) return json({ error: 'Sign in to save QR presets.' }, 401);
    const id = uid('qr_');
    await db
      .prepare(
        `INSERT INTO qr_codes (id, owner_id, name, payload_type, payload_value, fg_color, bg_color, frame_style, frame_label, include_logo, error_level)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        id,
        user.id,
        String(body.name || 'HackLab QR'),
        String(body.payload_type || 'url'),
        String(body.payload_value || ''),
        String(body.fg_color || '#0066FF'),
        String(body.bg_color || '#FFFFFF'),
        String(body.frame_style || 'badge'),
        String(body.frame_label || 'SCAN • HACKLAB'),
        body.include_logo === false ? 0 : 1,
        String(body.error_level || 'H')
      )
      .run();
    return json(await db.prepare('SELECT * FROM qr_codes WHERE id = ?').bind(id).first(), 201);
  }

  return json({ error: 'Not found' }, 404);
};
