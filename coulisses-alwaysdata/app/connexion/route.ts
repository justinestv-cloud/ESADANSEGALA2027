import { NextResponse } from 'next/server';
import { cookieOptions, equal, originMatches, sessionCookie, sessionToken } from '@/lib/editor-auth';
import { withBase } from '@/lib/base-path';

export function GET() {
  return new Response('<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Connexion du bureau</title><main><h1>Connexion du bureau</h1><form method="post"><label>Mot de passe <input type="password" name="password" autocomplete="current-password" required></label> <button>Se connecter</button></form><p><a href="'+withBase('/')+'">Retour aux Coulisses</a></p></main></html>', {headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
}

export async function POST(request: Request) {
  if (!originMatches(request)) return new Response('Origine refusée', {status:403});
  const password = (await request.formData()).get('password');
  const maxAge = 8 * 60 * 60;
  const token = sessionToken(Date.now() + maxAge * 1000);
  if (!token || typeof password !== 'string' || !equal(password, process.env.GALA_EDITOR_PASSWORD || '')) {
    return new Response('Accès refusé. Revenez à la page de connexion pour réessayer.', {status:401});
  }
  const response = new NextResponse(null, {status:303, headers:{Location:withBase('/')}});
  response.cookies.set(sessionCookie, token, {...cookieOptions(request), maxAge});
  return response;
}
