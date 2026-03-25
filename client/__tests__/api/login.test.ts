import { describe, it, expect, vi, beforeEach } from 'vitest';
import { POST } from '@/app/api/auth/login/route';
import { NextRequest } from 'next/server';

const mockFetch = vi.fn();
beforeEach(() => vi.stubGlobal('fetch', mockFetch));

function makeRequest(body: object) {
  return new NextRequest('http://localhost:3000/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('POST /api/auth/login', () => {
  it('returns 401 when Strapi rejects credentials', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 400,
      json: () => Promise.resolve({ error: { message: 'Invalid identifier or password' } }),
    });

    const res = await POST(makeRequest({ identifier: 'bad@email.com', password: 'wrong' }));
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.error).toBe('Invalid credentials');
  });

  it('returns 200 with role and username on valid login', async () => {
    // First fetch: Strapi auth/local
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ jwt: 'test-jwt', user: { username: 'john' } }),
    });
    // Second fetch: users/me?populate=role
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ role: { name: 'Owner' } }),
    });

    const res = await POST(makeRequest({ identifier: 'john@cafe.com', password: 'pass123' }));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.role).toBe('Owner');
    expect(body.username).toBe('john');
  });

  it('sets cafe-jwt httpOnly cookie on success', async () => {
    mockFetch
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({ jwt: 'my-jwt', user: { username: 'john' } }) })
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({ role: { name: 'Cashier' } }) });

    const res = await POST(makeRequest({ identifier: 'john@cafe.com', password: 'pass' }));
    const setCookie = res.headers.get('set-cookie') ?? '';
    expect(setCookie).toContain('cafe-jwt');
    expect(setCookie).toContain('my-jwt');
  });

  it('sets cafe-role cookie on success', async () => {
    mockFetch
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({ jwt: 'my-jwt', user: { username: 'john' } }) })
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({ role: { name: 'Manager' } }) });

    const res = await POST(makeRequest({ identifier: 'john@cafe.com', password: 'pass' }));
    const setCookie = res.headers.get('set-cookie') ?? '';
    expect(setCookie).toContain('cafe-role');
    expect(setCookie).toContain('Manager');
  });

  it('defaults role to Cashier when role is missing from /me response', async () => {
    mockFetch
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({ jwt: 'jwt', user: { username: 'x' } }) })
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({}) }); // no role

    const res = await POST(makeRequest({ identifier: 'x@x.com', password: 'x' }));
    const body = await res.json();
    expect(body.role).toBe('Cashier');
  });
});
