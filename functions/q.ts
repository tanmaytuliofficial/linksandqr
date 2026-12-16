import { renderHackLabSplashResponse } from './_splash';

function isValidHttpUrl(value: string): boolean {
  try {
    const u = new URL(value);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

export const onRequestGet = async (context: { request: Request }): Promise<Response> => {
  const url = new URL(context.request.url);
  const target = url.searchParams.get('u') || '';

  if (!isValidHttpUrl(target)) {
    return Response.redirect(url.origin, 302);
  }

  return renderHackLabSplashResponse(target, 'This QR is powered by');
};
