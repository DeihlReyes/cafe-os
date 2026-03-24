import { NextRequest, NextResponse } from 'next/server';
import { getSessionToken } from '@/lib/auth';

const STRAPI_URL = process.env.NEXT_PUBLIC_STRAPI_URL ?? 'http://localhost:1337';

export async function GET() {
  const token = await getSessionToken();
  if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const res = await fetch(
    `${STRAPI_URL}/api/discounts?sort=name:asc&pagination[limit]=100`,
    { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' }
  );
  return NextResponse.json(await res.json());
}

export async function POST(request: NextRequest) {
  const token = await getSessionToken();
  if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const res = await fetch(`${STRAPI_URL}/api/discounts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ data: body }),
  });
  return NextResponse.json(await res.json(), { status: res.status });
}
