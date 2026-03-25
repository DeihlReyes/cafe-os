import { describe, it, expect, vi, beforeEach } from 'vitest';
import { strapiGet, strapiPost, strapiPut, strapiDelete } from '@/lib/strapi';

const mockJson = vi.fn();
const mockFetch = vi.fn();

beforeEach(() => {
  mockFetch.mockReset();
  vi.stubGlobal('fetch', mockFetch);
});

function okResponse(data: unknown) {
  mockJson.mockResolvedValue(data);
  mockFetch.mockResolvedValue({ ok: true, json: mockJson });
}

function errorResponse(status: number, message: string) {
  mockFetch.mockResolvedValue({
    ok: false,
    status,
    json: vi.fn().mockResolvedValue({ error: { message } }),
  });
}

describe('strapiGet', () => {
  it('sends GET with Authorization header when token provided', async () => {
    okResponse({ data: [], meta: {} });
    await strapiGet('/api/categories', 'my-token');
    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/categories'),
      expect.objectContaining({
        method: 'GET',
        headers: expect.objectContaining({ Authorization: 'Bearer my-token' }),
      })
    );
  });

  it('sends GET without Authorization header when no token', async () => {
    okResponse({ data: [], meta: {} });
    await strapiGet('/api/categories');
    const [, opts] = mockFetch.mock.calls[0];
    expect(opts.headers).not.toHaveProperty('Authorization');
  });

  it('returns parsed JSON on success', async () => {
    okResponse({ data: [{ id: 1, name: 'Coffee' }], meta: {} });
    const result = await strapiGet('/api/categories', 'token');
    expect(result.data).toHaveLength(1);
  });

  it('throws with Strapi error message on non-ok response', async () => {
    errorResponse(403, 'Forbidden');
    await expect(strapiGet('/api/categories', 'token')).rejects.toThrow('Forbidden');
  });

  it('throws with fallback message when Strapi error has no message', async () => {
    mockFetch.mockResolvedValue({ ok: false, status: 500, json: vi.fn().mockResolvedValue({}) });
    await expect(strapiGet('/api/categories', 'token')).rejects.toThrow('Strapi GET /api/categories failed: 500');
  });
});

describe('strapiPost', () => {
  it('sends POST with body wrapped in data envelope', async () => {
    okResponse({ data: { id: 1 }, meta: {} });
    await strapiPost('/api/orders', { status: 'pending' }, 'token');
    const [, opts] = mockFetch.mock.calls[0];
    expect(opts.method).toBe('POST');
    expect(JSON.parse(opts.body)).toEqual({ data: { status: 'pending' } });
  });
});

describe('strapiPut', () => {
  it('sends PUT with body wrapped in data envelope', async () => {
    okResponse({ data: { id: 1 }, meta: {} });
    await strapiPut('/api/tables/abc', { status: 'occupied' }, 'token');
    const [, opts] = mockFetch.mock.calls[0];
    expect(opts.method).toBe('PUT');
    expect(JSON.parse(opts.body)).toEqual({ data: { status: 'occupied' } });
  });
});

describe('strapiDelete', () => {
  it('sends DELETE request', async () => {
    okResponse({ data: null, meta: {} });
    await strapiDelete('/api/categories/abc', 'token');
    const [, opts] = mockFetch.mock.calls[0];
    expect(opts.method).toBe('DELETE');
  });
});
