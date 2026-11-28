import { NextResponse } from 'next/server';
import { cookieOptions, equal, originMatches, sessionCookie, sessionToken } from '@/lib/editor-auth';
import { withBase } from '@/lib/base-path';

const page = (failed: boolean) => `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Connexion · Coulisses</title><link rel="icon" href="${withBase('/brand/esa-danse.png')}"><style>
@font-face{font-family:'Chau Philomene One';src:url('${withBase('/brand/chau.ttf')}') format('truetype');font-display:swap}
@font-face{font-family:'Glacial Indifference';src:url('${withBase('/brand/glacial-regular.woff')}') format('woff');font-display:swap}
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:16px;background:#fff6e4;color:#3b1d17;font-family:'Glacial Indifference',system-ui,sans-serif}
main{width:100%;max-width:380px;background:#fffdf8;border:1px solid #ead9cc;border-radius:16px;padding:32px 28px;text-align:center}
img{width:112px;height:auto}h1{font-family:'Chau Philomene One',sans-serif;color:#9a0000;font-size:34px;margin:8px 0 4px;font-weight:400}
p{margin:0 0 24px;color:#77504c;font-size:15px}label{display:block;text-align:left;font-weight:700;font-size:14px}
input{display:block;width:100%;margin-top:8px;padding:12px 14px;font:inherit;border:1px solid #dfc4b8;border-radius:8px;background:#fff}
button{margin-top:16px;width:100%;padding:13px;border:0;border-radius:8px;background:#9a0000;color:#fff;font:inherit;font-weight:700;cursor:pointer}button:hover{background:#c40000}
.error{margin:0 0 16px;padding:10px 12px;border-radius:8px;background:#ffe4d8;color:#9a0000;font-size:14px}
</style></head><body><main><img src="${withBase('/brand/esa-danse.png')}" alt="ESA Danse"><h1>Coulisses</h1><p>Espace réservé au bureau de l’association</p>
${failed ? '<div class="error" role="alert">Mot de passe incorrect. Réessayez.</div>' : ''}<form method="post"><label>Mot de passe<input type="password" name="password" autocomplete="current-password" required autofocus></label><button>Se connecter</button></form></main></body></html>`;

export function GET(request: Request) {
  const failed = new URL(request.url).searchParams.has('erreur');
  return new Response(page(failed), {headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
}

export async function POST(request: Request) {
  if (!originMatches(request)) return new Response('Origine refusée', {status:403});
  const password = (await request.formData()).get('password');
  const maxAge = 8 * 60 * 60;
  const token = sessionToken(Date.now() + maxAge * 1000);
  if (!token || typeof password !== 'string' || !equal(password, process.env.GALA_EDITOR_PASSWORD || '')) {
    // Petite attente pour freiner les essais répétés.
    await new Promise(resolve => setTimeout(resolve, 1000));
    return new NextResponse(null, {status:303, headers:{Location:withBase('/connexion?erreur')}});
  }
  const response = new NextResponse(null, {status:303, headers:{Location:withBase('/')}});
  response.cookies.set(sessionCookie, token, {...cookieOptions(request), maxAge});
  return response;
}
