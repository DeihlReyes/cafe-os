import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GET } from '@/app/api/kitchen/orders/route';

const mockFetch = vi.fn();
beforeEach(() => { mockFetch.mockReset(); vi.stubGlobal('fetch', mockFetch); });

const strapiOrders = [
  {
    id: 100,
    documentId: 'ord-doc-1',
    order_number: 'ORD-001',
    notes: 'Extra hot',
    createdAt: new Date().toISOString(),
    status: 'pending',
    table: { table_number: 1, label: 'Table 1' },
    order_items: [
      {
        id: 10,
        documentId: 'oi-doc-1',
        quantity: 2,
        item_status: 'pending',
        menu_item: { id: 1, name: 'Americano' },
        add_ons: [{ id: 1, name: 'Extra Shot' }],
      },
    ],
  },
];

describe('GET /api/kitchen/orders', () => {
  it('returns 401 when not authenticated', async () => {
    const { cookies } = await import('next/headers');
    vi.mocked(cookies).mockResolvedValueOnce({
      get: vi.fn().mockReturnValue(undefined),
      set: vi.fn(),
    } as unknown as Awaited<ReturnType<typeof cookies>>);

    const res = await GET();
    expect(res.status).toBe(401);
  });

  it('returns orders array on success', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ data: strapiOrders, meta: {} }),
    });

    const res = await GET();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.orders).toHaveLength(1);
    expect(body.orders[0].order_number).toBe('ORD-001');
  });

  it('maps order items including documentId', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ data: strapiOrders }),
    });

    const res = await GET();
    const body = await res.json();
    expect(body.orders[0].order_items[0].documentId).toBe('oi-doc-1');
  });

  it('includes add-ons in order items', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ data: strapiOrders }),
    });

    const res = await GET();
    const body = await res.json();
    expect(body.orders[0].order_items[0].add_ons[0].name).toBe('Extra Shot');
  });

  it('returns error response when Strapi fetch fails', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 403,
      json: () => Promise.resolve({ error: { message: 'Forbidden' } }),
    });

    const res = await GET();
    expect(res.status).toBe(403);
    const body = await res.json();
    expect(body.error).toBeDefined();
  });

  it('returns empty orders array when Strapi returns no data', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ data: [] }),
    });

    const res = await GET();
    const body = await res.json();
    expect(body.orders).toHaveLength(0);
  });

  it('handles null menu_item gracefully', async () => {
    const ordersWithNullItem = [{
      ...strapiOrders[0],
      order_items: [{ ...strapiOrders[0].order_items[0], menu_item: null }],
    }];
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ data: ordersWithNullItem }),
    });

    const res = await GET();
    const body = await res.json();
    expect(body.orders[0].order_items[0].menu_item.name).toBe('(unknown)');
  });

  it('filters by pending, preparing and ready statuses in query URL', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ data: [] }),
    });

    await GET();
    const [url] = mockFetch.mock.calls[0];
    expect(url).toContain('pending');
    expect(url).toContain('preparing');
    expect(url).toContain('ready');
  });
});
