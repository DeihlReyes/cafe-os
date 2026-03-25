import { describe, it, expect, vi, beforeEach } from 'vitest';
import { POST } from '@/app/api/orders/route';
import { NextRequest } from 'next/server';

const mockFetch = vi.fn();
beforeEach(() => { mockFetch.mockReset(); vi.stubGlobal('fetch', mockFetch); });

function makeRequest(body: object) {
  return new NextRequest('http://localhost:3000/api/orders', {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json' },
  });
}

const orderPayload = {
  tableId: 'tbl-doc-abc',
  notes: 'No sugar',
  items: [
    { menuItemId: 1, name: 'Americano', price: 110, quantity: 2, addOns: [{ id: 1 }] },
  ],
};

describe('POST /api/orders', () => {
  it('returns 401 when no session token', async () => {
    const { cookies } = await import('next/headers');
    vi.mocked(cookies).mockResolvedValueOnce({
      get: vi.fn().mockReturnValue(undefined),
      set: vi.fn(),
    } as unknown as Awaited<ReturnType<typeof cookies>>);

    const res = await POST(makeRequest(orderPayload));
    expect(res.status).toBe(401);
  });

  it('creates order and returns orderId', async () => {
    // getCurrentUser
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ id: 5, username: 'cashier1', role: { name: 'Cashier' } }),
    });
    // strapiPost /api/orders
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ data: { id: 100, documentId: 'ord-doc-new' } }),
    });
    // order items POST (1 item)
    mockFetch.mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({}) });
    // strapiPut /api/tables (mark occupied)
    mockFetch.mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({}) });

    const res = await POST(makeRequest(orderPayload));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.orderId).toBe('ord-doc-new');
  });

  it('marks table as occupied after creating order', async () => {
    mockFetch
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({ id: 5, username: 'c', role: { name: 'Cashier' } }) })
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({ data: { id: 100, documentId: 'ord-doc-x' } }) })
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({}) }) // order item
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({}) }); // table update

    await POST(makeRequest(orderPayload));

    const tableCall = mockFetch.mock.calls.find((c) =>
      String(c[0]).includes('/api/tables/tbl-doc-abc')
    );
    expect(tableCall).toBeDefined();
    const body = JSON.parse(tableCall![1].body);
    expect(body.data.status).toBe('occupied');
  });

  it('creates one order item per cart item', async () => {
    const payload = {
      ...orderPayload,
      items: [
        { menuItemId: 1, name: 'Americano', price: 110, quantity: 1, addOns: [] },
        { menuItemId: 2, name: 'Cappuccino', price: 130, quantity: 2, addOns: [] },
      ],
    };
    mockFetch
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({ id: 5, username: 'c', role: { name: 'Cashier' } }) })
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({ data: { id: 100, documentId: 'ord-doc-y' } }) })
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({}) }) // item 1
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({}) }) // item 2
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({}) }); // table

    await POST(makeRequest(payload));

    const itemCalls = mockFetch.mock.calls.filter((c) =>
      String(c[0]).includes('/api/order-items')
    );
    expect(itemCalls).toHaveLength(2);
  });
});
