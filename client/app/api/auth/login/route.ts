import { NextRequest, NextResponse } from 'next/server';
import { COOKIE_NAME } from '@/lib/auth';

const STRAPI_URL = process.env.NEXT_PUBLIC_STRAPI_URL ?? 'http://localhost:1337';
const STRAPI_API_TOKEN = process.env.STRAPI_API_TOKEN;

function jwtUserId(token: string): number | null {
  try {
    const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString());
    return typeof payload.id === 'number' ? payload.id : null;
  } catch {
    return null;
  }
}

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

  // Strapi 5 /api/users/me never returns the role relation — use admin token to fetch it
  let roleName = 'Cashier';
  const userId = jwtUserId(jwt);
  if (userId && STRAPI_API_TOKEN) {
    const adminRes = await fetch(`${STRAPI_URL}/api/users/${userId}?populate=role`, {
      headers: { Authorization: `Bearer ${STRAPI_API_TOKEN}` },
    });
    if (adminRes.ok) {
      const userData = await adminRes.json();
      roleName = userData?.role?.name ?? 'Cashier';
    } else {
      console.error('[login] admin user fetch failed:', adminRes.status);
    }
  } else {
    console.error('[login] cannot resolve role: userId=', userId, 'token set=', !!STRAPI_API_TOKEN);
  }
  console.log('[login] resolved role:', roleName);

  const response = NextResponse.json({ role: roleName, username: user.username });
  const secure = process.env.NODE_ENV === 'production';
  response.cookies.set(COOKIE_NAME, jwt, {
    httpOnly: true,
    sameSite: 'strict',
    path: '/',
    secure,
  });
  // Role stored separately so proxy.ts can read it without a network call
  response.cookies.set('cafe-role', roleName, {
    httpOnly: true,
    sameSite: 'strict',
    path: '/',
    secure,
  });

  return response;
}
