function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderHackLabSplashResponse(targetUrl: string, kickerText: string): Response {
  const safeUrl = escapeHtml(targetUrl);
  const jsonUrl = JSON.stringify(targetUrl);

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Powered by HackLab</title>
    <noscript><meta http-equiv="refresh" content="3;url=${safeUrl}" /></noscript>
    <style>
      * { box-sizing: border-box; margin: 0; padding: 0; }
      html, body { height: 100%; background: #050507; color: #f4f4f5; font-family: "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; overflow: hidden; }
      body { display: grid; place-items: center; position: relative; }
      .glow { position: fixed; width: 440px; height: 440px; border-radius: 999px; background: radial-gradient(circle, rgba(0, 102, 255, 0.24) 0%, rgba(0, 166, 255, 0.06) 45%, transparent 72%); filter: blur(28px); animation: breathe 2.4s ease-in-out infinite; pointer-events: none; }
      .stage { position: relative; z-index: 2; display: flex; flex-direction: column; align-items: center; gap: 20px; text-align: center; padding: 24px; animation: enter 0.55s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
      .kicker { font-size: 11px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; letter-spacing: 0.28em; text-transform: uppercase; color: #71717a; opacity: 0; animation: fadeUp 0.45s cubic-bezier(0.16, 1, 0.3, 1) 0.08s forwards; }
      .lockup { position: relative; display: inline-flex; align-items: center; gap: 16px; padding: 4px 8px; overflow: hidden; }
      .lockup::after { content: ""; position: absolute; top: 0; left: -60%; width: 45%; height: 100%; background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.18), transparent); transform: skewX(-20deg); animation: sweep 1.35s cubic-bezier(0.22, 1, 0.36, 1) 0.25s forwards; }
      .mark { width: 44px; height: 44px; filter: drop-shadow(0 0 22px rgba(0, 102, 255, 0.55)); animation: popMark 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
      .wordmark { height: 18px; width: auto; }
      .dots { display: inline-flex; gap: 6px; margin-top: 2px; opacity: 0; animation: fadeUp 0.4s ease 0.25s forwards; }
      .dots span { width: 5px; height: 5px; border-radius: 999px; background: #0066ff; animation: dotPulse 0.9s ease-in-out infinite; }
      .dots span:nth-child(2) { animation-delay: 0.15s; background: #38bdf8; }
      .dots span:nth-child(3) { animation-delay: 0.3s; }

      .ad-rail { display: none; position: fixed; top: 50%; transform: translateY(-50%); width: 256px; z-index: 3; border-radius: 16px; border: 1px solid rgba(255, 255, 255, 0.08); background: rgba(11, 14, 21, 0.88); backdrop-filter: blur(12px); padding: 16px; text-align: left; box-shadow: 0 20px 50px rgba(0, 0, 0, 0.6); opacity: 0; animation: fadeUp 0.4s ease 0.15s forwards; }
      .ad-left { left: 28px; }
      .ad-right { right: 28px; }
      .ad-meta { display: flex; align-items: center; justify-content: space-between; font-size: 10px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; text-transform: uppercase; letter-spacing: 0.12em; color: #38bdf8; margin-bottom: 10px; }
      .ad-badge { padding: 2px 7px; border-radius: 999px; background: rgba(255, 255, 255, 0.06); color: #a1a1aa; border: 1px solid rgba(255, 255, 255, 0.08); }
      .ad-title { font-size: 14px; font-weight: 700; color: #ffffff; line-height: 1.35; margin-bottom: 6px; }
      .ad-body { font-size: 12px; color: #a1a1aa; line-height: 1.5; margin-bottom: 14px; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
      .ad-cta { display: inline-flex; align-items: center; justify-content: center; width: 100%; padding: 8px 12px; border-radius: 10px; background: #0066ff; color: #ffffff; font-size: 12px; font-weight: 600; text-decoration: none; transition: background 0.15s ease; }
      .ad-cta:hover { background: #1a75ff; }
      @media (max-width: 1023px) {
        .ad-left.has-ad { display: block; top: auto; bottom: 16px; left: 16px; right: 16px; width: auto; transform: none; padding: 12px 14px; }
        .ad-left.has-ad .ad-body { display: none; }
      }
      @media (min-width: 1024px) {
        .ad-rail.has-ad { display: block; }
      }

      @keyframes enter { from { opacity: 0; transform: translateY(8px) scale(0.97); } to { opacity: 1; transform: translateY(0) scale(1); } }
      @keyframes fadeUp { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
      @keyframes popMark { 0% { transform: scale(0.84); } 60% { transform: scale(1.06); } 100% { transform: scale(1); } }
      @keyframes sweep { from { left: -60%; } to { left: 140%; } }
      @keyframes breathe { 0%, 100% { transform: scale(0.95); opacity: 0.75; } 50% { transform: scale(1.08); opacity: 1; } }
      @keyframes dotPulse { 0%, 80%, 100% { opacity: 0.25; transform: scale(0.85); } 40% { opacity: 1; transform: scale(1.2); } }
    </style>
  </head>
  <body>
    <div class="glow"></div>
    <aside id="hl-ad-left" class="ad-rail ad-left" aria-label="Sponsored"></aside>
    <aside id="hl-ad-right" class="ad-rail ad-right" aria-label="Sponsored"></aside>

    <div class="stage">
      <div class="kicker">${escapeHtml(kickerText)}</div>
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
      (function () {
        var ADS_API = 'https://hacklabads.onrender.com';
        function mountAd(el, ad) {
          if (!el || !ad) return;
          var meta = document.createElement('div');
          meta.className = 'ad-meta';
          var adv = document.createElement('span');
          adv.textContent = ad.advertiser || 'HackLab';
          var badge = document.createElement('span');
          badge.className = 'ad-badge';
          badge.textContent = ad.badgeText || 'Sponsored';
          meta.appendChild(adv);
          meta.appendChild(badge);

          var title = document.createElement('div');
          title.className = 'ad-title';
          title.textContent = ad.headline || '';

          var body = document.createElement('div');
          body.className = 'ad-body';
          body.textContent = ad.primaryText || '';

          var cta = document.createElement('a');
          cta.className = 'ad-cta';
          cta.href = ad.destinationUrl || '#';
          cta.target = '_blank';
          cta.rel = 'noopener noreferrer';
          cta.textContent = ad.ctaLabel || 'Learn More';
          cta.addEventListener('click', function () {
            fetch(ADS_API + '/api/track/click', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              keepalive: true,
              body: JSON.stringify({
                adId: ad.adId,
                impressionId: ad.impressionId,
                placement: 'sidebar_card',
                appId: 'linksandqr'
              })
            }).catch(function () {});
          });

          el.appendChild(meta);
          el.appendChild(title);
          el.appendChild(body);
          el.appendChild(cta);
          el.classList.add('has-ad');
        }

        fetch(ADS_API + '/api/serve', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ appId: 'linksandqr', placement: 'sidebar_card', limit: 2 })
        })
          .then(function (r) { return r.ok ? r.json() : null; })
          .then(function (data) {
            var ads = data && Array.isArray(data.ads) ? data.ads : [];
            if (ads[0]) mountAd(document.getElementById('hl-ad-left'), ads[0]);
            if (ads[1] || ads[0]) mountAd(document.getElementById('hl-ad-right'), ads[1] || ads[0]);
          })
          .catch(function () {});
      })();
      setTimeout(function () { window.location.replace(${jsonUrl}); }, 3200);
    </script>
  </body>
</html>`;

  return new Response(html, {
    status: 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}
