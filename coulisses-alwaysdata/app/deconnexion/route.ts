import { NextResponse } from 'next/server';
import { cookieOptions, sessionCookie } from '@/lib/editor-auth';
import { withBase } from '@/lib/base-path';

export function GET(request: Request) {
  const response = new NextResponse(null, {status:303, headers:{Location:withBase('/')}});
  response.cookies.set(sessionCookie, '', {...cookieOptions(request), maxAge:0});
  return response;
}
