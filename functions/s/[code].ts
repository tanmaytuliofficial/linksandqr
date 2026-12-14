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

  return Response.redirect(link.target_url, 302);
};
