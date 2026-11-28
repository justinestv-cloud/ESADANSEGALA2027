import { createHmac, timingSafeEqual } from 'node:crypto';
import { BASE_PATH } from './base-path';

export const sessionCookie = 'gala_session';

export function equal(left: string, right: string) {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function originMatches(request: Request) {
  return request.headers.get('origin') === (process.env.GALA_ORIGIN || new URL(request.url).origin);
}

export function sessionToken(expiry: number) {
  const secret = process.env.GALA_EDITOR_PASSWORD;
  if (!secret || secret.length < 24) return '';
  return expiry + '.' + createHmac('sha256', secret).update('gala-session:' + expiry).digest('hex');
}

export function isEditor(request: Request) {
  return validSession(request.headers.get('cookie')?.split(';').map(value => value.trim())
    .find(value => value.startsWith(sessionCookie + '='))?.slice(sessionCookie.length + 1));
}

/** Vrai si la valeur du cookie de session est une session du bureau valide et non expirée. */
export function validSession(cookie: string | undefined) {
  if (!cookie) return false;
  const expires = Number(cookie.split('.')[0]);
  return Number.isSafeInteger(expires) && expires > Date.now() && equal(cookie, sessionToken(expires));
}

export function cookieOptions(request: Request) {
  return { httpOnly: true, sameSite: 'strict' as const, path: BASE_PATH, secure: (process.env.GALA_ORIGIN || request.url).startsWith('https:') };
}
