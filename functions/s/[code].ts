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

function renderAnimatedRedirectHtml(targetUrl: string, _code: string, isQr = false): Response {
  const safeUrl = escapeHtml(targetUrl);
  const jsonUrl = JSON.stringify(targetUrl);
  const kickerText = isQr ? 'This QR is powered by' : 'This link is powered by';

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Powered by HackLab</title>
    <noscript><meta http-equiv="refresh" content="3;url=${safeUrl}" /></noscript>
    <style>
      * { box-sizing: border-box; margin: 0; padding: 0; }
      html, body {
        height: 100%;
        background: #050507;
        color: #f4f4f5;
        font-family: "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        overflow: hidden;
      }
      body {
        display: grid;
        place-items: center;
        position: relative;
      }
      .glow {
        position: fixed;
        width: 440px;
        height: 440px;
        border-radius: 999px;
        background: radial-gradient(circle, rgba(0, 102, 255, 0.24) 0%, rgba(0, 166, 255, 0.06) 45%, transparent 72%);
        filter: blur(28px);
        animation: breathe 2.4s ease-in-out infinite;
        pointer-events: none;
      }
      .stage {
        position: relative;
        z-index: 2;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 20px;
        text-align: center;
        padding: 24px;
        animation: enter 0.55s cubic-bezier(0.16, 1, 0.3, 1) forwards;
      }
      .kicker {
        font-size: 11px;
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        letter-spacing: 0.28em;
        text-transform: uppercase;
        color: #71717a;
        opacity: 0;
        animation: fadeUp 0.45s cubic-bezier(0.16, 1, 0.3, 1) 0.08s forwards;
      }
      .lockup {
        position: relative;
        display: inline-flex;
        align-items: center;
        gap: 16px;
        padding: 4px 8px;
        overflow: hidden;
      }
      .lockup::after {
        content: "";
        position: absolute;
        top: 0;
        left: -60%;
        width: 45%;
        height: 100%;
        background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.18), transparent);
        transform: skewX(-20deg);
        animation: sweep 1.35s cubic-bezier(0.22, 1, 0.36, 1) 0.25s forwards;
      }
      .mark {
        width: 44px;
        height: 44px;
        filter: drop-shadow(0 0 22px rgba(0, 102, 255, 0.55));
        animation: popMark 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards;
      }
      .wordmark {
        height: 18px;
        width: auto;
      }
      .dots {
        display: inline-flex;
        gap: 6px;
        margin-top: 2px;
        opacity: 0;
        animation: fadeUp 0.4s ease 0.25s forwards;
      }
      .dots span {
        width: 5px;
        height: 5px;
        border-radius: 999px;
        background: #0066ff;
        animation: dotPulse 0.9s ease-in-out infinite;
      }
      .dots span:nth-child(2) { animation-delay: 0.15s; background: #38bdf8; }
      .dots span:nth-child(3) { animation-delay: 0.3s; }

      @keyframes enter {
        from { opacity: 0; transform: translateY(8px) scale(0.97); }
        to { opacity: 1; transform: translateY(0) scale(1); }
      }
      @keyframes fadeUp {
        from { opacity: 0; transform: translateY(6px); }
        to { opacity: 1; transform: translateY(0); }
      }
      @keyframes popMark {
        0% { transform: scale(0.84); }
        60% { transform: scale(1.06); }
        100% { transform: scale(1); }
      }
      @keyframes sweep {
        from { left: -60%; }
        to { left: 140%; }
      }
      @keyframes breathe {
        0%, 100% { transform: scale(0.95); opacity: 0.75; }
        50% { transform: scale(1.08); opacity: 1; }
      }
      @keyframes dotPulse {
        0%, 80%, 100% { opacity: 0.25; transform: scale(0.85); }
        40% { opacity: 1; transform: scale(1.2); }
      }
    </style>
  </head>
  <body>
    <div class="glow"></div>
    <div class="stage">
      <div class="kicker">${kickerText}</div>
      <div class="lockup">
        <svg class="mark" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none">
          <rect x="14" y="11" width="23" height="78" fill="#FFFFFF" />
          <rect x="63" y="11" width="23" height="78" fill="#FFFFFF" />
          <path d="M 37 10 L 47.5 10 L 47.5 38 C 47.5 44.5 50 47 56.5 47 L 65.5 47 C 75.5 47 82 51.5 85 59 L 49.5 59 C 41.5 59 37 55 37 47.5 Z" fill="#0066FF" />
          <path d="M 38.5 50.5 C 40.5 56 44.5 58.2 50 58.2 L 84 58.2" stroke="#38BDF8" stroke-width="2" stroke-linecap="round" />
        </svg>
        <svg class="wordmark" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 324 26" fill="none" aria-label="HACKLAB">
          <g stroke="#FFFFFF" stroke-width="3.1" stroke-linecap="round" stroke-linejoin="round">
            <path d="M 4 5 V 21 M 24 5 V 21 M 4 13 H 24" />
            <path d="M 52 21 L 63 5 L 74 21" />
            <path d="M 123 7.5 C 120.5 5.6 116.5 5 112.5 5 C 105.5 5 102 8.2 102 13 C 102 17.8 105.5 21 112.5 21 C 116.5 21 120.5 20.4 123 18.5" />
            <path d="M 152 5 V 21 M 172 5 L 152.5 13.2 M 157 11.5 L 173 21" />
            <path d="M 201 5 V 21 H 221" />
            <path d="M 248 21 L 259 5 L 270 21" />
            <path d="M 298 5 V 21 M 298 5 H 311 C 315.5 5 317.5 6.8 317.5 9 C 317.5 11.2 315.5 12.8 311 12.8 H 298 M 311 12.8 C 316 12.8 318.5 14.5 318.5 17 C 318.5 19.5 316 21 311 21 H 298" />
          </g>
        </svg>
      </div>
      <div class="dots"><span></span><span></span><span></span></div>
    </div>

    <script>
      setTimeout(function () {
        window.location.replace(${jsonUrl});
      }, 3200);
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

  const isQr = new URL(context.request.url).searchParams.get('src') === 'qr';
  return renderAnimatedRedirectHtml(link.target_url, code, isQr);
};
