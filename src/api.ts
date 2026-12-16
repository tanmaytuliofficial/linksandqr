import type { AuthUser, HubLink, LinkHub, OverviewStats, QrCodePreset, ShortLink } from './types';

const TOKEN_KEY = 'hl_links_token';
const LOCAL_USER_KEY = 'hl_local_user';
const LOCAL_LINKS_KEY = 'hl_local_links';
const LOCAL_HUBS_KEY = 'hl_local_hubs';
const LOCAL_QRS_KEY = 'hl_local_qrs';

export function getAuthToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(LOCAL_USER_KEY);
  }
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, val: unknown): void {
  localStorage.setItem(key, JSON.stringify(val));
}

function localUid(prefix: string): string {
  return `${prefix}${Math.random().toString(36).slice(2, 10)}`;
}

function decodeJwtEmail(token: string): { email: string; name: string } {
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))) as {
      email?: string;
      user_metadata?: { full_name?: string; name?: string };
    };
    const email = payload.email || 'member@hacklab.community';
    const name = payload.user_metadata?.full_name || payload.user_metadata?.name || email.split('@')[0];
    return { email, name };
  } catch {
    return { email: 'member@hacklab.community', name: 'HackLab Member' };
  }
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options?.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(url, {
    ...options,
    headers,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error((data as { error?: string }).error || `Request failed (${res.status})`) as Error & {
      status?: number;
      code?: string;
    };
    err.status = res.status;
    err.code = (data as { code?: string }).code;
    throw err;
  }
  return data as T;
}

async function withFallback<T>(remote: () => Promise<T>, local: () => T): Promise<T> {
  try {
    return await remote();
  } catch (err) {
    const e = err as { status?: number; code?: string };
    if (e.status === 503 || e.status === 404 || e.code === 'NO_D1_BINDING' || !e.status) {
      return local();
    }
    throw err;
  }
}

export const api = {
  getMe: () =>
    withFallback(
      () => request<{ user: AuthUser | null }>('/api/auth/me'),
      () => ({ user: readJson<AuthUser | null>(LOCAL_USER_KEY, null) })
    ),

  register: (payload: { name: string; email: string; password: string }) =>
    withFallback(
      () => request<{ token: string; user: AuthUser }>('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
      () => {
        const user: AuthUser = {
          id: localUid('usr_'),
          email: payload.email.trim().toLowerCase(),
          name: payload.name.trim(),
          authProvider: 'normal',
          adFree: false,
        };
        writeJson(LOCAL_USER_KEY, user);
        return { token: `local_${user.id}`, user };
      }
    ),

  login: (payload: { email: string; password: string }) =>
    withFallback(
      () => request<{ token: string; user: AuthUser }>('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
      () => {
        const email = payload.email.trim().toLowerCase();
        const user: AuthUser = {
          id: localUid('usr_'),
          email,
          name: email.split('@')[0] || 'User',
          authProvider: 'normal',
          adFree: false,
        };
        writeJson(LOCAL_USER_KEY, user);
        return { token: `local_${user.id}`, user };
      }
    ),

  ssoCallback: (payload: { access_token?: string; email?: string; name?: string }) =>
    withFallback(
      () => request<{ token: string; user: AuthUser }>('/api/auth/sso-callback', { method: 'POST', body: JSON.stringify(payload) }),
      () => {
        const decoded = payload.access_token
          ? decodeJwtEmail(payload.access_token)
          : { email: payload.email || 'member@hacklab.community', name: payload.name || 'HackLab Member' };
        const user: AuthUser = {
          id: localUid('usr_'),
          email: decoded.email,
          name: decoded.name,
          authProvider: 'hacklab_sso',
          adFree: true,
        };
        writeJson(LOCAL_USER_KEY, user);
        return { token: `local_sso_${user.id}`, user };
      }
    ),

  getOverview: () =>
    withFallback(
      () => request<OverviewStats>('/api/overview'),
      () => {
        const links = readJson<ShortLink[]>(LOCAL_LINKS_KEY, []);
        const hubs = readJson<LinkHub[]>(LOCAL_HUBS_KEY, []);
        const qrs = readJson<QrCodePreset[]>(LOCAL_QRS_KEY, []);
        const dayMap = new Map<string, number>();
        for (let i = 6; i >= 0; i--) {
          dayMap.set(new Date(Date.now() - i * 86400000).toISOString().slice(0, 10), 0);
        }
        return {
          shortLinks: links.length,
          shortClicks: links.reduce((a, b) => a + b.clicks, 0),
          linkHubs: hubs.length,
          hubViews: hubs.reduce((a, b) => a + b.views, 0),
          hubClicks: hubs.reduce((a, h) => a + h.links.reduce((x, l) => x + l.clicks, 0), 0),
          savedQrs: qrs.length,
          recentClicks: [],
          dailyClicks: Array.from(dayMap.entries()).map(([day, count]) => ({ day, count })),
          deviceSplit: { mobile: 0, desktop: links.reduce((a, b) => a + b.clicks, 0) },
          topReferrers: links.length ? [{ referrer: 'Direct', count: links.reduce((a, b) => a + b.clicks, 0) }] : [],
        };
      }
    ),

  // Short Links
  getLinks: () =>
    withFallback(
      () => request<ShortLink[]>('/api/links'),
      () => readJson<ShortLink[]>(LOCAL_LINKS_KEY, [])
    ),

  createLink: (payload: {
    title?: string;
    target_url: string;
    code?: string;
    tags?: string;
    password?: string;
    expires_at?: string;
    max_clicks?: number;
  }) =>
    withFallback(
      () => request<ShortLink>('/api/links', { method: 'POST', body: JSON.stringify(payload) }),
      () => {
        const links = readJson<ShortLink[]>(LOCAL_LINKS_KEY, []);
        const code = (payload.code || `hl-${Math.random().toString(36).slice(2, 7)}`).toLowerCase();
        const item: ShortLink = {
          id: localUid('lnk_'),
          code,
          title: payload.title || new URL(payload.target_url).hostname,
          target_url: payload.target_url,
          clicks: 0,
          is_active: 1,
          tags: payload.tags || '',
          has_password: Boolean(payload.password),
          expires_at: payload.expires_at || null,
          max_clicks: payload.max_clicks || null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        writeJson(LOCAL_LINKS_KEY, [item, ...links]);
        return item;
      }
    ),

  updateLink: (id: string, payload: Partial<{ title: string; target_url: string; is_active: boolean; tags: string }>) =>
    withFallback(
      () => request<ShortLink>(`/api/links/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
      () => {
        const links = readJson<ShortLink[]>(LOCAL_LINKS_KEY, []);
        const updated = links.map((l) =>
          l.id === id
            ? {
                ...l,
                title: payload.title ?? l.title,
                target_url: payload.target_url ?? l.target_url,
                is_active: payload.is_active === undefined ? l.is_active : payload.is_active ? 1 : 0,
                tags: payload.tags ?? l.tags,
              }
            : l
        );
        writeJson(LOCAL_LINKS_KEY, updated);
        return updated.find((l) => l.id === id)!;
      }
    ),

  deleteLink: (id: string) =>
    withFallback(
      () => request<{ deleted: boolean }>(`/api/links/${id}`, { method: 'DELETE' }),
      () => {
        const links = readJson<ShortLink[]>(LOCAL_LINKS_KEY, []).filter((l) => l.id !== id);
        writeJson(LOCAL_LINKS_KEY, links);
        return { deleted: true };
      }
    ),

  // LinkHubs
  getHubs: () =>
    withFallback(
      () => request<LinkHub[]>('/api/hubs'),
      () => readJson<LinkHub[]>(LOCAL_HUBS_KEY, [])
    ),

  getHubBySlug: (slug: string, track = false) =>
    withFallback(
      () => request<LinkHub>(`/api/hubs/slug/${encodeURIComponent(slug)}${track ? '?track=1' : ''}`),
      () => {
        const hubs = readJson<LinkHub[]>(LOCAL_HUBS_KEY, []);
        const found = hubs.find((h) => h.slug === slug);
        if (!found) throw new Error('LinkHub not found');
        if (track) {
          found.views += 1;
          writeJson(
            LOCAL_HUBS_KEY,
            hubs.map((h) => (h.id === found.id ? found : h))
          );
        }
        return found;
      }
    ),

  createHub: (payload: {
    slug: string;
    title: string;
    handle?: string;
    bio?: string;
    badge?: string;
    theme?: string;
    accent_color?: string;
    avatar_text?: string;
  }) =>
    withFallback(
      () => request<LinkHub>('/api/hubs', { method: 'POST', body: JSON.stringify(payload) }),
      () => {
        const hubs = readJson<LinkHub[]>(LOCAL_HUBS_KEY, []);
        const item: LinkHub = {
          id: localUid('hub_'),
          slug: payload.slug.toLowerCase(),
          title: payload.title,
          handle: payload.handle || `@${payload.slug}`,
          bio: payload.bio || '',
          badge: payload.badge || 'HACKLAB HUB',
          theme: (payload.theme as LinkHub['theme']) || 'electric',
          accent_color: payload.accent_color || '#0066FF',
          avatar_text: payload.avatar_text || payload.title.slice(0, 2).toUpperCase(),
          is_published: 1,
          views: 0,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          links: [],
        };
        writeJson(LOCAL_HUBS_KEY, [item, ...hubs]);
        return item;
      }
    ),

  updateHub: (
    id: string,
    payload: Partial<{
      title: string;
      handle: string;
      bio: string;
      badge: string;
      theme: string;
      accent_color: string;
      avatar_text: string;
      social_links: string;
      button_style: string;
      is_published: boolean;
    }>
  ) =>
    withFallback(
      () => request<LinkHub>(`/api/hubs/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
      () => {
        const hubs = readJson<LinkHub[]>(LOCAL_HUBS_KEY, []);
        const updated = hubs.map((h) =>
          h.id === id
            ? {
                ...h,
                ...payload,
                theme: (payload.theme as LinkHub['theme']) ?? h.theme,
                button_style: (payload.button_style as LinkHub['button_style']) ?? h.button_style,
                is_published: payload.is_published === undefined ? h.is_published : payload.is_published ? 1 : 0,
              }
            : h
        );
        writeJson(LOCAL_HUBS_KEY, updated);
        return updated.find((h) => h.id === id)!;
      }
    ),

  deleteHub: (id: string) =>
    withFallback(
      () => request<{ deleted: boolean }>(`/api/hubs/${id}`, { method: 'DELETE' }),
      () => {
        writeJson(
          LOCAL_HUBS_KEY,
          readJson<LinkHub[]>(LOCAL_HUBS_KEY, []).filter((h) => h.id !== id)
        );
        return { deleted: true };
      }
    ),

  addHubLink: (
    hubId: string,
    payload: { label: string; url: string; description?: string; icon?: string; is_featured?: boolean }
  ) =>
    withFallback(
      () => request<HubLink>(`/api/hubs/${hubId}/links`, { method: 'POST', body: JSON.stringify(payload) }),
      () => {
        const hubs = readJson<LinkHub[]>(LOCAL_HUBS_KEY, []);
        const newLink: HubLink = {
          id: localUid('hlk_'),
          hub_id: hubId,
          label: payload.label,
          url: payload.url,
          description: payload.description || '',
          icon: payload.icon || 'link',
          sort_order: 0,
          clicks: 0,
          is_featured: payload.is_featured ? 1 : 0,
          is_active: 1,
        };
        writeJson(
          LOCAL_HUBS_KEY,
          hubs.map((h) => (h.id === hubId ? { ...h, links: [...h.links, newLink] } : h))
        );
        return newLink;
      }
    ),

  updateHubLink: (
    linkId: string,
    payload: Partial<{
      label: string;
      url: string;
      description: string;
      icon: string;
      is_featured: boolean;
      is_active: boolean;
    }>
  ) =>
    withFallback(
      () => request<HubLink>(`/api/hub-links/${linkId}`, { method: 'PATCH', body: JSON.stringify(payload) }),
      () => {
        const hubs = readJson<LinkHub[]>(LOCAL_HUBS_KEY, []);
        let found: HubLink | undefined;
        const next = hubs.map((h) => ({
          ...h,
          links: h.links.map((l) => {
            if (l.id !== linkId) return l;
            found = {
              ...l,
              label: payload.label ?? l.label,
              url: payload.url ?? l.url,
              description: payload.description ?? l.description,
              icon: payload.icon ?? l.icon,
              is_featured: payload.is_featured === undefined ? l.is_featured : payload.is_featured ? 1 : 0,
              is_active: payload.is_active === undefined ? l.is_active : payload.is_active ? 1 : 0,
            };
            return found;
          }),
        }));
        writeJson(LOCAL_HUBS_KEY, next);
        return found!;
      }
    ),

  reorderHubLinks: (hubId: string, orderedIds: string[]) =>
    withFallback(
      () => request<HubLink[]>(`/api/hubs/${hubId}/reorder`, { method: 'POST', body: JSON.stringify({ orderedIds }) }),
      () => {
        const hubs = readJson<LinkHub[]>(LOCAL_HUBS_KEY, []);
        const hub = hubs.find((h) => h.id === hubId);
        if (!hub) return [];
        const map = new Map(hub.links.map((l) => [l.id, l]));
        const reordered = orderedIds.map((id) => map.get(id)).filter((x): x is HubLink => Boolean(x));
        writeJson(
          LOCAL_HUBS_KEY,
          hubs.map((h) => (h.id === hubId ? { ...h, links: reordered } : h))
        );
        return reordered;
      }
    ),

  deleteHubLink: (linkId: string) =>
    withFallback(
      () => request<{ deleted: boolean }>(`/api/hub-links/${linkId}`, { method: 'DELETE' }),
      () => {
        const hubs = readJson<LinkHub[]>(LOCAL_HUBS_KEY, []);
        writeJson(
          LOCAL_HUBS_KEY,
          hubs.map((h) => ({ ...h, links: h.links.filter((l) => l.id !== linkId) }))
        );
        return { deleted: true };
      }
    ),

  trackHubLinkClick: (linkId: string) =>
    withFallback(
      () => request<{ ok: boolean }>(`/api/hub-links/${linkId}/click`, { method: 'POST' }),
      () => {
        const hubs = readJson<LinkHub[]>(LOCAL_HUBS_KEY, []);
        writeJson(
          LOCAL_HUBS_KEY,
          hubs.map((h) => ({
            ...h,
            links: h.links.map((l) => (l.id === linkId ? { ...l, clicks: l.clicks + 1 } : l)),
          }))
        );
        return { ok: true };
      }
    ),

  // QR Codes
  getQrs: () =>
    withFallback(
      () => request<QrCodePreset[]>('/api/qrs'),
      () => readJson<QrCodePreset[]>(LOCAL_QRS_KEY, [])
    ),

  createQr: (payload: Omit<QrCodePreset, 'id' | 'created_at' | 'include_logo'> & { include_logo: boolean }) =>
    withFallback(
      () => request<QrCodePreset>('/api/qrs', { method: 'POST', body: JSON.stringify(payload) }),
      () => {
        const qrs = readJson<QrCodePreset[]>(LOCAL_QRS_KEY, []);
        const item: QrCodePreset = {
          ...payload,
          id: localUid('qr_'),
          include_logo: payload.include_logo ? 1 : 0,
          created_at: new Date().toISOString(),
        };
        writeJson(LOCAL_QRS_KEY, [item, ...qrs]);
        return item;
      }
    ),

  deleteQr: (id: string) =>
    withFallback(
      () => request<{ deleted: boolean }>(`/api/qrs/${id}`, { method: 'DELETE' }),
      () => {
        writeJson(
          LOCAL_QRS_KEY,
          readJson<QrCodePreset[]>(LOCAL_QRS_KEY, []).filter((q) => q.id !== id)
        );
        return { deleted: true };
      }
    ),
};
