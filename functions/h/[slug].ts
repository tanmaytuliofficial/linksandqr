interface D1Like {
  prepare(query: string): {
    bind(...values: unknown[]): {
      first<T = Record<string, unknown>>(): Promise<T | null>;
    };
  };
}

interface Env {
  DB?: D1Like;
  ASSETS: {
    fetch(input: Request | URL | string): Promise<Response>;
  };
}

function escapeAttr(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export const onRequestGet = async (context: {
  params: { slug?: string };
  request: Request;
  env: Env;
}): Promise<Response> => {
  const url = new URL(context.request.url);
  const slug = String(context.params.slug || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, '-');

  const assetRes = await context.env.ASSETS.fetch(new URL('/index.html', url.origin));
  let html = await assetRes.text();

  if (context.env.DB && slug) {
    const hub = await context.env.DB.prepare('SELECT title, handle, bio FROM link_hubs WHERE slug = ?')
      .bind(slug)
      .first<{ title: string; handle: string; bio: string }>();

    if (hub) {
      const ogTitle = escapeAttr(`${hub.title} (${hub.handle}) | HackLab LinkHub`);
      const ogDesc = escapeAttr(hub.bio || `Check out ${hub.title}'s links on HackLab Link & QR.`);
      const ogUrl = escapeAttr(`${url.origin}/h/${slug}`);
      const ogImage = escapeAttr(`${url.origin}/api/og/hub/${slug}`);

      const metaBlock = `
    <title>${ogTitle}</title>
    <meta name="description" content="${ogDesc}" />
    <meta property="og:title" content="${ogTitle}" />
    <meta property="og:description" content="${ogDesc}" />
    <meta property="og:url" content="${ogUrl}" />
    <meta property="og:image" content="${ogImage}" />
    <meta property="og:type" content="profile" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${ogTitle}" />
    <meta name="twitter:description" content="${ogDesc}" />
    <meta name="twitter:image" content="${ogImage}" />`;

      html = html.replace(/<title>[\s\S]*?<\/title>/i, metaBlock);
    }
  }

  return new Response(html, {
    status: 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
};
