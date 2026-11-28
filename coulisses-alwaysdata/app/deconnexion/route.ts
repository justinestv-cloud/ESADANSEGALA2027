import { NextResponse } from 'next/server';
import { cookieOptions, sessionCookie } from '@/lib/editor-auth';

export function GET(request: Request) {
  const response = new NextResponse(null, {status:303, headers:{Location:'/coulisses/'}});
  response.cookies.set(sessionCookie, '', {...cookieOptions(request), maxAge:0});
  return response;
}
