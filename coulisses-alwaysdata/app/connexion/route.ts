import { NextResponse } from 'next/server';
import { cookieOptions, originMatches, passwordMatches, sessionCookie, sessionToken } from '@/lib/editor-auth';
import { withBase } from '@/lib/base-path';

const page = (message: string) => `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Connexion — Coulisses — ESA Danse</title><link rel="icon" href="${withBase('/brand/favicon.png')}"><style>
@font-face{font-family:'Chau Philomene One';src:url('${withBase('/brand/chau.ttf')}') format('truetype');font-display:swap}
@font-face{font-family:'Glacial Indifference';src:url('${withBase('/brand/glacial-regular.woff2')}') format('woff2');font-display:swap}
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:16px;background:#fff6e4;color:#3b1d17;font-family:'Glacial Indifference',system-ui,sans-serif}
main{width:100%;max-width:380px;background:#fffdf8;border:1px solid #ead9cc;border-radius:16px;padding:32px 28px;text-align:center}
img{width:112px;height:auto}h1{font-family:'Chau Philomene One',sans-serif;color:#9a0000;font-size:34px;margin:8px 0 4px;font-weight:400}
p{margin:0 0 24px;color:#77504c;font-size:15px}label{display:block;text-align:left;font-weight:700;font-size:14px}
input{display:block;width:100%;margin-top:8px;padding:12px 14px;font:inherit;border:1px solid #dfc4b8;border-radius:8px;background:#fff}
button{margin-top:16px;width:100%;padding:13px;border:0;border-radius:8px;background:#9a0000;color:#fff;font:inherit;font-weight:700;cursor:pointer}button:hover{background:#c40000}
.error{margin:0 0 16px;padding:10px 12px;border-radius:8px;background:#ffe4d8;color:#9a0000;font-size:14px}
</style></head><body><main><img src="${withBase('/brand/esa-danse.png')}" alt="ESA Danse"><h1>Coulisses</h1><p>Espace réservé au bureau de l’association</p>
${message ? '<div class="error" role="alert">' + message + '</div>' : ''}<form method="post"><label>Mot de passe<input type="password" name="password" autocomplete="current-password" required autofocus></label><button>Se connecter</button></form></main></body></html>`;

// Essais ratés par adresse : au-delà de MAX_FAILURES en 15 minutes, la connexion est bloquée.
const MAX_FAILURES = 5;
const WINDOW = 15 * 60 * 1000;
const failures = new Map<string, { count: number; since: number }>();
// Dernière adresse de x-forwarded-for : celle ajoutée par le proxy d’alwaysdata (les précédentes viennent du navigateur).
function client(request: Request) {
  return request.headers.get('x-forwarded-for')?.split(',').pop()?.trim() || request.headers.get('x-real-ip') || 'inconnu';
}
function blocked(ip: string) {
  const entry = failures.get(ip);
  if (entry && Date.now() - entry.since > WINDOW) { failures.delete(ip); return false; }
  return Boolean(entry && entry.count >= MAX_FAILURES);
}
function fail(ip: string) {
  const entry = failures.get(ip);
  if (entry && Date.now() - entry.since <= WINDOW) entry.count++;
  else failures.set(ip, { count: 1, since: Date.now() });
  if (failures.size > 10000) failures.clear();
}

export function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const message = params.has('bloque') ? 'Trop d’essais. Réessaie dans 15 minutes.'
    : params.has('erreur') ? 'Mot de passe incorrect. Réessaie.' : '';
  return new Response(page(message), {headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
}

export async function POST(request: Request) {
  if (!originMatches(request)) return new Response('Origine refusée', {status:403});
  const ip = client(request);
  if (blocked(ip)) return new NextResponse(null, {status:303, headers:{Location:withBase('/connexion?bloque')}});
  const password = (await request.formData()).get('password');
  const maxAge = 8 * 60 * 60;
  const token = sessionToken(Date.now() + maxAge * 1000);
  if (!token || typeof password !== 'string' || !passwordMatches(password)) {
    fail(ip);
    // Petite attente pour freiner les essais répétés.
    await new Promise(resolve => setTimeout(resolve, 1000));
    return new NextResponse(null, {status:303, headers:{Location:withBase(blocked(ip) ? '/connexion?bloque' : '/connexion?erreur')}});
  }
  failures.delete(ip);
  const response = new NextResponse(null, {status:303, headers:{Location:withBase('/')}});
  response.cookies.set(sessionCookie, token, {...cookieOptions(request), maxAge});
  return response;
}
