import type { AuthUser, HubLink, LinkHub, OverviewStats, QrCodePreset, ShortLink } from './types';

const TOKEN_KEY = 'hl_links_token';

export function getAuthToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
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
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  // Auth & SSO
  getMe: () => request<{ user: AuthUser | null }>('/api/auth/me'),
  register: (payload: { name: string; email: string; password: string }) =>
    request<{ token: string; user: AuthUser }>('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload: { email: string; password: string }) =>
    request<{ token: string; user: AuthUser }>('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  ssoCallback: (payload: { access_token?: string; email?: string; name?: string }) =>
    request<{ token: string; user: AuthUser }>('/api/auth/sso-callback', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getOverview: () => request<OverviewStats>('/api/overview'),

  // Short Links
  getLinks: () => request<ShortLink[]>('/api/links'),
  createLink: (payload: { title?: string; target_url: string; code?: string; tags?: string }) =>
    request<ShortLink>('/api/links', { method: 'POST', body: JSON.stringify(payload) }),
  updateLink: (id: string, payload: Partial<{ title: string; target_url: string; is_active: boolean; tags: string }>) =>
    request<ShortLink>(`/api/links/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteLink: (id: string) => request<{ deleted: boolean }>(`/api/links/${id}`, { method: 'DELETE' }),

  // LinkHubs
  getHubs: () => request<LinkHub[]>('/api/hubs'),
  getHubBySlug: (slug: string, track = false) =>
    request<LinkHub>(`/api/hubs/slug/${encodeURIComponent(slug)}${track ? '?track=1' : ''}`),
  createHub: (payload: {
    slug: string;
    title: string;
    handle?: string;
    bio?: string;
    badge?: string;
    theme?: string;
    accent_color?: string;
    avatar_text?: string;
  }) => request<LinkHub>('/api/hubs', { method: 'POST', body: JSON.stringify(payload) }),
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
      is_published: boolean;
    }>
  ) => request<LinkHub>(`/api/hubs/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteHub: (id: string) => request<{ deleted: boolean }>(`/api/hubs/${id}`, { method: 'DELETE' }),

  addHubLink: (
    hubId: string,
    payload: { label: string; url: string; description?: string; icon?: string; is_featured?: boolean }
  ) => request<HubLink>(`/api/hubs/${hubId}/links`, { method: 'POST', body: JSON.stringify(payload) }),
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
  ) => request<HubLink>(`/api/hub-links/${linkId}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  reorderHubLinks: (hubId: string, orderedIds: string[]) =>
    request<HubLink[]>(`/api/hubs/${hubId}/reorder`, { method: 'POST', body: JSON.stringify({ orderedIds }) }),
  deleteHubLink: (linkId: string) => request<{ deleted: boolean }>(`/api/hub-links/${linkId}`, { method: 'DELETE' }),
  trackHubLinkClick: (linkId: string) =>
    request<{ ok: boolean }>(`/api/hub-links/${linkId}/click`, { method: 'POST' }),

  // QR Codes
  getQrs: () => request<QrCodePreset[]>('/api/qrs'),
  createQr: (payload: Omit<QrCodePreset, 'id' | 'created_at' | 'include_logo'> & { include_logo: boolean }) =>
    request<QrCodePreset>('/api/qrs', { method: 'POST', body: JSON.stringify(payload) }),
  deleteQr: (id: string) => request<{ deleted: boolean }>(`/api/qrs/${id}`, { method: 'DELETE' }),
};
