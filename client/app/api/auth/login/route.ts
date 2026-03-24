import { NextRequest, NextResponse } from 'next/server';
import { COOKIE_NAME } from '@/lib/auth';

const STRAPI_URL = process.env.NEXT_PUBLIC_STRAPI_URL ?? 'http://localhost:1337';

export async function POST(request: NextRequest) {
  const { identifier, password } = await request.json();

  const strapiRes = await fetch(`${STRAPI_URL}/api/auth/local`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier, password }),
  });

  if (!strapiRes.ok) {
    const errBody = await strapiRes.json().catch(() => ({}));
    console.error('[login] Strapi error:', strapiRes.status, JSON.stringify(errBody));
    return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
  }

  const { jwt, user } = await strapiRes.json();

  // Fetch role details
  const meRes = await fetch(`${STRAPI_URL}/api/users/me?populate=role`, {
    headers: { Authorization: `Bearer ${jwt}` },
  });
  const me = await meRes.json();
  const roleName: string = me?.role?.name ?? 'Cashier';

  const response = NextResponse.json({ role: roleName, username: user.username });
  response.cookies.set(COOKIE_NAME, jwt, {
    httpOnly: true,
    sameSite: 'strict',
    path: '/',
    // secure: true — enable in production
  });
  // Role stored separately so proxy.ts can read it without a network call
  response.cookies.set('cafe-role', roleName, {
    httpOnly: true,
    sameSite: 'strict',
    path: '/',
  });

  return response;
}
