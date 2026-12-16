interface D1Like {
  prepare(query: string): {
    bind(...values: unknown[]): {
      first<T = Record<string, unknown>>(): Promise<T | null>;
      run(): Promise<unknown>;
    };
  };
}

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

function renderAnimatedRedirectHtml(targetUrl: string, code: string): Response {
  const safeUrl = escapeHtml(targetUrl);
  const safeCode = escapeHtml(code);
  const jsonUrl = JSON.stringify(targetUrl);
  let host = targetUrl;
  try {
    host = new URL(targetUrl).hostname;
  } catch {
    // keep raw
  }

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Redirecting via HackLab...</title>
    <noscript><meta http-equiv="refresh" content="5;url=${safeUrl}" /></noscript>
    <style>
      * { box-sizing: border-box; margin: 0; padding: 0; }
      body {
        min-height: 100vh;
        display: grid;
        place-items: center;
        background: #050507;
        background-image: radial-gradient(ellipse 75% 45% at 50% 0%, rgba(0, 102, 255, 0.18), transparent 70%);
        color: #f4f4f5;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        padding: 20px;
      }
      .card {
        width: 100%;
        max-width: 420px;
        background: linear-gradient(180deg, rgba(14, 17, 25, 0.96), rgba(9, 11, 16, 0.98));
        border: 1px solid rgba(255, 255, 255, 0.08);
        border-radius: 24px;
        padding: 36px 28px;
        text-align: center;
        box-shadow: 0 24px 60px -15px rgba(0, 0, 0, 0.8), 0 0 50px -18px rgba(0, 102, 255, 0.45);
      }
      .logo-wrap {
        position: relative;
        width: 84px;
        height: 84px;
        margin: 0 auto 22px;
        display: grid;
        place-items: center;
      }
      .ring {
        position: absolute;
        inset: -6px;
        border-radius: 24px;
        border: 2px solid transparent;
        border-top-color: #0066ff;
        border-right-color: #38bdf8;
        animation: spin 1.6s linear infinite;
      }
      .logo-box {
        width: 76px;
        height: 76px;
        border-radius: 20px;
        background: #080a0f;
        border: 1px solid rgba(255, 255, 255, 0.1);
        display: grid;
        place-items: center;
        animation: pulseLogo 2.2s ease-in-out infinite;
      }
      @keyframes spin {
        to { transform: rotate(360deg); }
      }
      @keyframes pulseLogo {
        0%, 100% { transform: scale(1); box-shadow: 0 0 24px -6px rgba(0, 102, 255, 0.45); }
        50% { transform: scale(1.05); box-shadow: 0 0 38px -4px rgba(56, 189, 248, 0.65); }
      }
      .pill {
        display: inline-block;
        padding: 4px 10px;
        border-radius: 999px;
        font-size: 10px;
        font-family: ui-monospace, monospace;
        letter-spacing: 0.16em;
        text-transform: uppercase;
        color: #38bdf8;
        background: rgba(0, 102, 255, 0.14);
        border: 1px solid rgba(0, 102, 255, 0.35);
        margin-bottom: 12px;
      }
      h1 {
        font-size: 20px;
        font-weight: 700;
        margin-bottom: 6px;
      }
      .dest {
        font-size: 13px;
        color: #9ca3af;
        font-family: ui-monospace, monospace;
        word-break: break-all;
        margin-bottom: 22px;
      }
      .bar-track {
        width: 100%;
        height: 6px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.08);
        overflow: hidden;
        margin-bottom: 12px;
      }
      .bar-fill {
        height: 100%;
        width: 0%;
        border-radius: 999px;
        background: linear-gradient(90deg, #0066ff, #38bdf8);
        animation: fillBar 5s linear forwards;
      }
      @keyframes fillBar {
        from { width: 0%; }
        to { width: 100%; }
      }
      .meta {
        font-size: 12px;
        color: #9ca3af;
        font-family: ui-monospace, monospace;
        margin-bottom: 20px;
      }
      .btn {
        display: inline-block;
        padding: 10px 18px;
        border-radius: 12px;
        background: #0066ff;
        color: #ffffff;
        text-decoration: none;
        font-size: 13px;
        font-weight: 600;
        transition: background 0.15s ease;
      }
      .btn:hover { background: #007aff; }
      .brand-foot {
        margin-top: 22px;
        font-size: 10px;
        font-family: ui-monospace, monospace;
        letter-spacing: 0.18em;
        color: #6b7280;
        text-transform: uppercase;
      }
    </style>
  </head>
  <body>
    <div class="card">
      <div class="logo-wrap">
        <div class="ring"></div>
        <div class="logo-box">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="44" height="44" fill="none">
            <rect x="14" y="11" width="23" height="78" fill="#FFFFFF" />
            <rect x="63" y="11" width="23" height="78" fill="#FFFFFF" />
            <path d="M 37 10 L 47.5 10 L 47.5 38 C 47.5 44.5 50 47 56.5 47 L 65.5 47 C 75.5 47 82 51.5 85 59 L 49.5 59 C 41.5 59 37 55 37 47.5 Z" fill="#0066FF" />
            <path d="M 38.5 50.5 C 40.5 56 44.5 58.2 50 58.2 L 84 58.2" stroke="#38BDF8" stroke-width="2" stroke-linecap="round" />
          </svg>
        </div>
      </div>

      <div class="pill">HACKLAB LINK • /s/${safeCode}</div>
      <h1>Taking you to ${escapeHtml(host)}</h1>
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
          if (left <= 0) {
            clearInterval(t);
            window.location.replace(target);
          }
        }, 1000);
      })();
    </script>
  </body>
</html>`;

  return new Response(html, {
    status: 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

export const onRequestGet = async (context: {
  params: { code?: string };
  request: Request;
  env: Env;
}): Promise<Response> => {
  const code = String(context.params.code || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, '-');

  if (!context.env.DB) {
    return new Response(null, { status: 302, headers: { Location: `/?short=${encodeURIComponent(code)}` } });
  }

  const link = await context.env.DB.prepare('SELECT id, target_url, is_active FROM short_links WHERE code = ?')
    .bind(code)
    .first<{ id: string; target_url: string; is_active: number }>();

  if (!link || !link.is_active) {
    return new Response('Short link not found or paused.', { status: 404 });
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

  return renderAnimatedRedirectHtml(link.target_url, code);
};
