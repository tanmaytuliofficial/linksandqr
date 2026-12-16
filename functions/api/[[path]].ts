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

    const allClicks = await db
      .prepare(
        `SELECT c.referrer, c.user_agent, c.clicked_at
         FROM link_clicks c JOIN short_links s ON s.id = c.short_link_id
         WHERE s.owner_id = ? ORDER BY c.clicked_at DESC LIMIT 500`
      )
      .bind(user.id)
      .all<{ referrer: string; user_agent: string; clicked_at: string }>();

    const dayMap = new Map<string, number>();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
      dayMap.set(d, 0);
    }
    let mobile = 0;
    let desktop = 0;
    const refMap = new Map<string, number>();
    for (const row of allClicks.results) {
      const day = String(row.clicked_at || '').slice(0, 10);
      if (dayMap.has(day)) dayMap.set(day, (dayMap.get(day) || 0) + 1);
      if (/mobile|android|iphone|ipad/i.test(row.user_agent || '')) mobile++;
      else desktop++;
      const ref = row.referrer || 'Direct';
      refMap.set(ref, (refMap.get(ref) || 0) + 1);
    }

    const dailyClicks = Array.from(dayMap.entries()).map(([day, count]) => ({ day, count }));
    const topReferrers = Array.from(refMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([referrer, count]) => ({ referrer, count }));

    return json({
      shortLinks: shortStats?.totalLinks ?? 0,
      shortClicks: shortStats?.totalClicks ?? 0,
      linkHubs: hubStats?.totalHubs ?? 0,
      hubViews: hubStats?.totalViews ?? 0,
      hubClicks: 0,
      savedQrs: qrStats?.totalQrs ?? 0,
      recentClicks: recent.results,
      dailyClicks,
      deviceSplit: { mobile, desktop },
      topReferrers,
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
    const existing = await db
      .prepare('SELECT id, owner_id FROM short_links WHERE code = ?')
      .bind(finalCode)
      .first<{ id: string; owner_id: string | null }>();
    const title = String(body.title || '').trim() || new URL(targetUrl).hostname;
    const tags = String(body.tags || '').trim();
    const rawPass = typeof body.password === 'string' ? body.password.trim() : '';
    const passHash = rawPass ? await sha256Hex(rawPass) : '';
    const expiresAt = typeof body.expires_at === 'string' && body.expires_at.trim() ? body.expires_at.trim() : null;
    const maxClicks = typeof body.max_clicks === 'number' && body.max_clicks > 0 ? Math.floor(body.max_clicks) : null;

    if (existing) {
      if (existing.owner_id && existing.owner_id !== user?.id) {
        return json({ error: `Short code "${finalCode}" is already taken.` }, 409);
      }
      await db
        .prepare(
          "UPDATE short_links SET owner_id = ?, title = ?, target_url = ?, tags = ?, password_hash = ?, expires_at = ?, max_clicks = ?, is_active = 1, updated_at = datetime('now') WHERE id = ?"
        )
        .bind(user?.id ?? existing.owner_id ?? null, title, targetUrl, tags, passHash, expiresAt, maxClicks, existing.id)
        .run();
      return json(await db.prepare('SELECT * FROM short_links WHERE id = ?').bind(existing.id).first());
    }

    const id = uid('lnk_');
    await db
      .prepare(
        'INSERT INTO short_links (id, owner_id, code, title, target_url, tags, password_hash, expires_at, max_clicks) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
      )
      .bind(id, user?.id ?? null, finalCode, title, targetUrl, tags, passHash, expiresAt, maxClicks)
      .run();
    const created = await db.prepare('SELECT * FROM short_links WHERE id = ?').bind(id).first();
    return json(created, 201);
  }

  if (path.startsWith('/links/') && method === 'PATCH') {
    const id = path.slice('/links/'.length);
    const existing = await db.prepare('SELECT * FROM short_links WHERE id = ?').bind(id).first<Record<string, unknown>>();
    if (!existing) return json({ error: 'Short link not found.' }, 404);
    if (existing.owner_id && existing.owner_id !== user?.id) return json({ error: 'Unauthorized.' }, 403);
    const nextUrl = body.target_url ? String(body.target_url).trim() : String(existing.target_url);
    if (!isValidHttpUrl(nextUrl)) return json({ error: 'Invalid URL.' }, 400);
    const nextTitle = body.title ? String(body.title).trim() : String(existing.title);
    const nextActive = typeof body.is_active === 'boolean' ? (body.is_active ? 1 : 0) : Number(existing.is_active);
    const nextTags = typeof body.tags === 'string' ? body.tags.trim() : String(existing.tags || '');
    await db
      .prepare("UPDATE short_links SET title = ?, target_url = ?, is_active = ?, tags = ?, updated_at = datetime('now') WHERE id = ?")
      .bind(nextTitle, nextUrl, nextActive, nextTags, id)
      .run();
    return json(await db.prepare('SELECT * FROM short_links WHERE id = ?').bind(id).first());
  }

  if (path.startsWith('/links/') && method === 'DELETE') {
    const id = path.slice('/links/'.length);
    const existing = await db.prepare('SELECT owner_id FROM short_links WHERE id = ?').bind(id).first<{ owner_id: string | null }>();
    if (!existing) return json({ error: 'Short link not found.' }, 404);
    if (existing.owner_id && existing.owner_id !== user?.id) return json({ error: 'Unauthorized.' }, 403);
    await db.prepare('DELETE FROM short_links WHERE id = ?').bind(id).run();
    return json({ deleted: true });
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

  if (path.startsWith('/og/hub/') && method === 'GET') {
    const slug = sanitizeCode(decodeURIComponent(path.slice('/og/hub/'.length)));
    const hub = await db
      .prepare('SELECT title, handle, bio, badge, accent_color FROM link_hubs WHERE slug = ?')
      .bind(slug)
      .first<{ title: string; handle: string; bio: string; badge: string; accent_color: string }>();

    const esc = (s: string) =>
      s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

    const title = esc(hub?.title || 'HackLab LinkHub');
    const handle = esc(hub?.handle || `@${slug}`);
    const bio = esc((hub?.bio || 'All my important links in one HackLab LinkHub.').slice(0, 110));
    const badge = esc(hub?.badge || 'HACKLAB HUB');
    const accent = esc(hub?.accent_color || '#0066FF');

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" fill="none">
      <defs>
        <radialGradient id="g" cx="50%" cy="0%" r="75%">
          <stop offset="0%" stop-color="${accent}" stop-opacity="0.32" />
          <stop offset="100%" stop-color="#050507" stop-opacity="0" />
        </radialGradient>
      </defs>
      <rect width="1200" height="630" fill="#050507" />
      <rect width="1200" height="630" fill="url(#g)" />
      <rect x="64" y="64" width="1072" height="502" rx="32" fill="#0B0E15" stroke="rgba(255,255,255,0.1)" stroke-width="2" />
      <g transform="translate(120, 120) scale(0.72)">
        <rect x="14" y="11" width="23" height="78" fill="#FFFFFF" />
        <rect x="63" y="11" width="23" height="78" fill="#FFFFFF" />
        <path d="M 37 10 L 47.5 10 L 47.5 38 C 47.5 44.5 50 47 56.5 47 L 65.5 47 C 75.5 47 82 51.5 85 59 L 49.5 59 C 41.5 59 37 55 37 47.5 Z" fill="${accent}" />
      </g>
      <rect x="216" y="132" width="220" height="36" rx="18" fill="${accent}" fill-opacity="0.16" stroke="${accent}" stroke-opacity="0.45" />
      <text x="326" y="155" text-anchor="middle" fill="#38BDF8" font-family="monospace" font-size="14" font-weight="700" letter-spacing="2">${badge}</text>
      <text x="120" y="275" fill="#FFFFFF" font-family="system-ui, -apple-system, sans-serif" font-size="56" font-weight="800">${title}</text>
      <text x="120" y="330" fill="#38BDF8" font-family="monospace" font-size="24">${handle}</text>
      <text x="120" y="395" fill="#A1A1AA" font-family="system-ui, -apple-system, sans-serif" font-size="24">${bio}</text>
      <text x="120" y="510" fill="#71717A" font-family="monospace" font-size="18" letter-spacing="2">POWERED BY HACKLAB LINK &amp; QR</text>
      <text x="1080" y="510" text-anchor="end" fill="#52525B" font-family="monospace" font-size="18">/h/${esc(slug)}</text>
    </svg>`;

    return new Response(svg, {
      status: 200,
      headers: { 'Content-Type': 'image/svg+xml; charset=utf-8', 'Cache-Control': 'public, max-age=300' },
    });
  }

  if (path.startsWith('/hubs/slug/') && method === 'GET') {
    const slug = sanitizeCode(decodeURIComponent(path.slice('/hubs/slug/'.length)));
    const hub = await db.prepare('SELECT * FROM link_hubs WHERE slug = ?').bind(slug).first<Record<string, unknown>>();
    if (!hub) return json({ error: 'LinkHub not found.' }, 404);
    if (url.searchParams.get('track') === '1') {
      await db.prepare('UPDATE link_hubs SET views = views + 1 WHERE id = ?').bind(hub.id).run();
      hub.views = Number(hub.views ?? 0) + 1;
    }
    const links = await db.prepare('SELECT * FROM hub_links WHERE hub_id = ? ORDER BY sort_order ASC, id ASC').bind(hub.id).all();
    return json({ ...hub, links: links.results });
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

  const hubLinksMatch = path.match(/^\/hubs\/([^/]+)\/links$/);
  if (hubLinksMatch && method === 'POST') {
    const hubId = hubLinksMatch[1];
    const hub = await db.prepare('SELECT id FROM link_hubs WHERE id = ?').bind(hubId).first();
    if (!hub) return json({ error: 'LinkHub not found.' }, 404);
    const label = String(body.label || '').trim();
    const target = String(body.url || '').trim();
    if (!label || !isValidHttpUrl(target)) return json({ error: 'Valid label and URL required.' }, 400);
    const maxRow = await db.prepare('SELECT COALESCE(MAX(sort_order), -1) as m FROM hub_links WHERE hub_id = ?').bind(hubId).first<{ m: number }>();
    const linkId = uid('hlk_');
    await db
      .prepare('INSERT INTO hub_links (id, hub_id, label, url, description, icon, sort_order, is_featured) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(linkId, hubId, label, target, String(body.description || ''), String(body.icon || 'link'), (maxRow?.m ?? -1) + 1, body.is_featured ? 1 : 0)
      .run();
    return json(await db.prepare('SELECT * FROM hub_links WHERE id = ?').bind(linkId).first(), 201);
  }

  const hubReorderMatch = path.match(/^\/hubs\/([^/]+)\/reorder$/);
  if (hubReorderMatch && method === 'POST') {
    const hubId = hubReorderMatch[1];
    const orderedIds = Array.isArray(body.orderedIds) ? (body.orderedIds as string[]) : [];
    for (let i = 0; i < orderedIds.length; i++) {
      await db.prepare('UPDATE hub_links SET sort_order = ? WHERE id = ? AND hub_id = ?').bind(i, orderedIds[i], hubId).run();
    }
    const links = await db.prepare('SELECT * FROM hub_links WHERE hub_id = ? ORDER BY sort_order ASC, id ASC').bind(hubId).all();
    return json(links.results);
  }

  if (path.startsWith('/hubs/') && !path.startsWith('/hubs/slug/') && method === 'PATCH') {
    const id = path.slice('/hubs/'.length);
    const existing = await db.prepare('SELECT * FROM link_hubs WHERE id = ?').bind(id).first<Record<string, unknown>>();
    if (!existing) return json({ error: 'LinkHub not found.' }, 404);
    if (existing.owner_id && existing.owner_id !== user?.id) return json({ error: 'Unauthorized.' }, 403);
    const socialStr =
      typeof body.social_links === 'string'
        ? body.social_links
        : body.social_links && typeof body.social_links === 'object'
        ? JSON.stringify(body.social_links)
        : String(existing.social_links || '{}');
    const buttonStyle = String(body.button_style || existing.button_style || 'glass');
    await db
      .prepare(
        `UPDATE link_hubs SET title = ?, handle = ?, bio = ?, badge = ?, theme = ?, accent_color = ?, avatar_text = ?, social_links = ?, button_style = ?, updated_at = datetime('now') WHERE id = ?`
      )
      .bind(
        String(body.title || existing.title),
        String(body.handle || existing.handle),
        String(body.bio ?? existing.bio ?? ''),
        String(body.badge || existing.badge).toUpperCase(),
        String(body.theme || existing.theme),
        String(body.accent_color || existing.accent_color),
        String(body.avatar_text || existing.avatar_text).toUpperCase().slice(0, 3),
        socialStr,
        buttonStyle,
        id
      )
      .run();
    const updated = await db.prepare('SELECT * FROM link_hubs WHERE id = ?').bind(id).first<Record<string, unknown>>();
    const links = await db.prepare('SELECT * FROM hub_links WHERE hub_id = ? ORDER BY sort_order ASC, id ASC').bind(id).all();
    return json({ ...updated, links: links.results });
  }

  if (path.startsWith('/hubs/') && !path.startsWith('/hubs/slug/') && method === 'DELETE') {
    const id = path.slice('/hubs/'.length);
    const existing = await db.prepare('SELECT owner_id FROM link_hubs WHERE id = ?').bind(id).first<{ owner_id: string | null }>();
    if (!existing) return json({ error: 'LinkHub not found.' }, 404);
    if (existing.owner_id && existing.owner_id !== user?.id) return json({ error: 'Unauthorized.' }, 403);
    await db.prepare('DELETE FROM link_hubs WHERE id = ?').bind(id).run();
    return json({ deleted: true });
  }

  const hubClickMatch = path.match(/^\/hub-links\/([^/]+)\/click$/);
  if (hubClickMatch && method === 'POST') {
    await db.prepare('UPDATE hub_links SET clicks = clicks + 1 WHERE id = ?').bind(hubClickMatch[1]).run();
    return json({ ok: true });
  }

  if (path.startsWith('/hub-links/') && method === 'PATCH') {
    const linkId = path.slice('/hub-links/'.length);
    const existing = await db.prepare('SELECT * FROM hub_links WHERE id = ?').bind(linkId).first<Record<string, unknown>>();
    if (!existing) return json({ error: 'Hub link not found.' }, 404);
    await db
      .prepare('UPDATE hub_links SET label = ?, url = ?, description = ?, icon = ?, is_featured = ?, is_active = ? WHERE id = ?')
      .bind(
        String(body.label || existing.label),
        String(body.url || existing.url),
        String(body.description ?? existing.description ?? ''),
        String(body.icon || existing.icon),
        typeof body.is_featured === 'boolean' ? (body.is_featured ? 1 : 0) : Number(existing.is_featured),
        typeof body.is_active === 'boolean' ? (body.is_active ? 1 : 0) : Number(existing.is_active),
        linkId
      )
      .run();
    return json(await db.prepare('SELECT * FROM hub_links WHERE id = ?').bind(linkId).first());
  }

  if (path.startsWith('/hub-links/') && method === 'DELETE') {
    await db.prepare('DELETE FROM hub_links WHERE id = ?').bind(path.slice('/hub-links/'.length)).run();
    return json({ deleted: true });
  }

  if (path.startsWith('/qrs/') && method === 'DELETE') {
    const id = path.slice('/qrs/'.length);
    const existing = await db.prepare('SELECT owner_id FROM qr_codes WHERE id = ?').bind(id).first<{ owner_id: string | null }>();
    if (!existing) return json({ error: 'QR preset not found.' }, 404);
    if (existing.owner_id && existing.owner_id !== user?.id) return json({ error: 'Unauthorized.' }, 403);
    await db.prepare('DELETE FROM qr_codes WHERE id = ?').bind(id).run();
    return json({ deleted: true });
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
