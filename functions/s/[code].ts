interface D1Like {
  prepare(query: string): {
    bind(...values: unknown[]): {
      first<T = Record<string, unknown>>(): Promise<T | null>;
      run(): Promise<unknown>;
    };
  };
}

import { renderHackLabSplashResponse } from '../_splash';

interface Env {
  DB?: D1Like;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function renderMessagePage(title: string, subtitle: string): Response {
  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(title)} — HackLab</title>
    <style>
      body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #050507; color: #f4f4f5; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; padding: 20px; }
      .box { max-width: 400px; text-align: center; padding: 32px; border-radius: 20px; background: #0b0e15; border: 1px solid rgba(255,255,255,0.08); }
      h1 { font-size: 20px; margin: 14px 0 8px; }
      p { font-size: 13px; color: #9ca3af; line-height: 1.5; margin-bottom: 20px; }
      a { display: inline-block; padding: 10px 18px; border-radius: 10px; background: #0066ff; color: #fff; text-decoration: none; font-size: 13px; font-weight: 600; }
    </style>
  </head>
  <body>
    <div class="box">
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="40" height="40" fill="none">
        <rect x="14" y="11" width="23" height="78" fill="#FFFFFF" />
        <rect x="63" y="11" width="23" height="78" fill="#FFFFFF" />
        <path d="M 37 10 L 47.5 10 L 47.5 38 C 47.5 44.5 50 47 56.5 47 L 65.5 47 C 75.5 47 82 51.5 85 59 L 49.5 59 C 41.5 59 37 55 37 47.5 Z" fill="#0066FF" />
      </svg>
      <h1>${escapeHtml(title)}</h1>
      <p>${escapeHtml(subtitle)}</p>
      <a href="/">Open HackLab Link &amp; QR</a>
    </div>
  </body>
</html>`;
  return new Response(html, { status: 410, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

function renderPasswordGate(code: string, wrongPassword = false): Response {
  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Protected Link — HackLab</title>
    <style>
      body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #050507; color: #f4f4f5; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; padding: 20px; }
      .box { width: 100%; max-width: 380px; text-align: center; padding: 32px 26px; border-radius: 20px; background: #0b0e15; border: 1px solid rgba(255,255,255,0.08); }
      h1 { font-size: 18px; margin: 14px 0 6px; }
      p { font-size: 13px; color: #9ca3af; margin-bottom: 18px; }
      input { width: 100%; box-sizing: border-box; padding: 11px 14px; border-radius: 10px; background: #050507; border: 1px solid rgba(255,255,255,0.12); color: #fff; font-size: 14px; margin-bottom: 12px; outline: none; }
      input:focus { border-color: #0066ff; }
      button { width: 100%; padding: 11px; border-radius: 10px; border: 0; background: #0066ff; color: #fff; font-size: 13px; font-weight: 600; cursor: pointer; }
      .err { color: #f87171; font-size: 12px; margin-bottom: 10px; }
    </style>
  </head>
  <body>
    <form class="box" method="POST" action="/s/${escapeHtml(code)}">
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="38" height="38" fill="none">
        <rect x="14" y="11" width="23" height="78" fill="#FFFFFF" />
        <rect x="63" y="11" width="23" height="78" fill="#FFFFFF" />
        <path d="M 37 10 L 47.5 10 L 47.5 38 C 47.5 44.5 50 47 56.5 47 L 65.5 47 C 75.5 47 82 51.5 85 59 L 49.5 59 C 41.5 59 37 55 37 47.5 Z" fill="#0066FF" />
      </svg>
      <h1>Password Required</h1>
      <p>Enter the PIN or password to unlock /s/${escapeHtml(code)}.</p>
      ${wrongPassword ? '<div class="err">Incorrect password. Please try again.</div>' : ''}
      <input type="password" name="password" placeholder="Enter password" required autofocus />
      <button type="submit">Unlock Link</button>
    </form>
  </body>
</html>`;
  return new Response(html, { status: 401, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

function renderAnimatedRedirectHtml(targetUrl: string, isQr = false): Response {
  return renderHackLabSplashResponse(targetUrl, isQr ? 'This QR is powered by' : 'This link is powered by');
}

async function handleShortRequest(context: {
  params: { code?: string };
  request: Request;
  env: Env;
}, submittedPassword?: string): Promise<Response> {
  const code = String(context.params.code || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, '-');

  if (!context.env.DB) {
    return new Response(null, { status: 302, headers: { Location: `/?short=${encodeURIComponent(code)}` } });
  }

  const link = await context.env.DB.prepare(
    'SELECT id, target_url, is_active, clicks, password_hash, expires_at, max_clicks FROM short_links WHERE code = ?'
  )
    .bind(code)
    .first<{
      id: string;
      target_url: string;
      is_active: number;
      clicks: number;
      password_hash: string;
      expires_at: string | null;
      max_clicks: number | null;
    }>();

  if (!link || !link.is_active) {
    return renderMessagePage('Link Unavailable', 'This short link does not exist or has been paused.');
  }

  if (link.expires_at && Date.now() > Date.parse(link.expires_at)) {
    return renderMessagePage('Link Expired', 'This short link has passed its scheduled expiration time.');
  }

  if (link.max_clicks && link.clicks >= link.max_clicks) {
    return renderMessagePage('Click Limit Reached', 'This short link has reached its maximum allowed visits.');
  }

  if (link.password_hash) {
    const candidate = submittedPassword || new URL(context.request.url).searchParams.get('p') || '';
    if (!candidate) {
      return renderPasswordGate(code, false);
    }
    const candidateHash = await sha256Hex(candidate);
    if (candidateHash !== link.password_hash) {
      return renderPasswordGate(code, true);
    }
  }

  const clickId = `clk_${crypto.randomUUID().slice(0, 12)}`;
  const ref = context.request.headers.get('referer') || 'Direct';
  const ua = (context.request.headers.get('user-agent') || '').slice(0, 200);

  await context.env.DB.prepare('UPDATE short_links SET clicks = clicks + 1 WHERE id = ?').bind(link.id).run();
  await context.env.DB.prepare(
    'INSERT INTO link_clicks (id, short_link_id, referrer, user_agent) VALUES (?, ?, ?, ?)'
  )
    .bind(clickId, link.id, ref, ua)
    .run();

  const isQr = new URL(context.request.url).searchParams.get('src') === 'qr';
  return renderAnimatedRedirectHtml(link.target_url, isQr);
}

export const onRequestGet = async (context: {
  params: { code?: string };
  request: Request;
  env: Env;
}): Promise<Response> => handleShortRequest(context);

export const onRequestPost = async (context: {
  params: { code?: string };
  request: Request;
  env: Env;
}): Promise<Response> => {
  const form = await context.request.formData().catch(() => null);
  const pw = form ? String(form.get('password') || '') : '';
  return handleShortRequest(context, pw);
};
