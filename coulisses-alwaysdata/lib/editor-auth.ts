import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { BASE_PATH } from './base-path';

/** Longueur minimale du mot de passe du bureau (GALA_EDITOR_PASSWORD dans alwaysdata.env). */
export const MIN_PASSWORD_LENGTH = 8;

export const sessionCookie = 'gala_session';

export function equal(left: string, right: string) {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function originMatches(request: Request) {
  return request.headers.get('origin') === (process.env.GALA_ORIGIN || new URL(request.url).origin);
}

// NFC : un « é » tapé comme un seul caractère ou comme « e » + accent compte pour le même mot de passe.
const sha256 = (value: string) => createHash('sha256').update(value.normalize('NFC')).digest();
const editorPassword = () => {
  const password = process.env.GALA_EDITOR_PASSWORD || '';
  return password.length >= MIN_PASSWORD_LENGTH ? password : '';
};

let secret: string | undefined;
/**
 * Clé aléatoire qui signe les sessions, créée une fois dans le dossier des données
 * (fichier session-secret). Elle est indépendante du mot de passe : un cookie ne
 * permet pas de retrouver le mot de passe, même s’il est court.
 */
function sessionSecret() {
  if (secret) return secret;
  const directory = resolve(process.env.GALA_DATA_DIR || 'data');
  const file = resolve(directory, 'session-secret');
  mkdirSync(directory, { mode: 0o700, recursive: true });
  try { writeFileSync(file, randomBytes(32).toString('hex'), { mode: 0o600, flag: 'wx' }); } catch { /* déjà créée */ }
  secret = readFileSync(file, 'utf8').trim();
  return secret;
}

/** Vrai si le mot de passe saisi est celui du bureau. */
export function passwordMatches(input: string) {
  const password = editorPassword();
  return Boolean(password) && timingSafeEqual(sha256(input), sha256(password));
}

export function sessionToken(expiry: number) {
  const password = editorPassword();
  if (!password) return '';
  // L’empreinte du mot de passe est incluse : le changer ferme toutes les sessions ouvertes.
  return expiry + '.' + createHmac('sha256', sessionSecret()).update('gala-session:' + expiry + ':' + sha256(password).toString('hex')).digest('hex');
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
