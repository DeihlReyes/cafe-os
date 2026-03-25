import { describe, it, expect, vi, beforeEach } from 'vitest';
import { POST } from '@/app/api/orders/[id]/bill/route';
import { NextRequest } from 'next/server';

const mockFetch = vi.fn();
beforeEach(() => { mockFetch.mockReset(); vi.stubGlobal('fetch', mockFetch); });

function makeRequest(body: object) {
  return new NextRequest('http://localhost:3000/api/orders/ord-doc-1/bill', {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json' },
  });
}

const ctx = { params: Promise.resolve({ id: 'ord-doc-1' }) };

const strapiOrder = {
  id: 100,
  documentId: 'ord-doc-1',
  status: 'pending',
  table: { id: 1, documentId: 'tbl-doc-1', label: 'Table 1' },
  order_items: [
    {
      quantity: 2,
      menu_item: { price: 110 },
      add_ons: [{ price: 30 }],
    },
  ],
};
// subtotal = (110 + 30) * 2 = 280

describe('POST /api/orders/[id]/bill', () => {
  it('returns 401 when not authenticated', async () => {
    const { cookies } = await import('next/headers');
    vi.mocked(cookies).mockResolvedValueOnce({
      get: vi.fn().mockReturnValue(undefined),
      set: vi.fn(),
    } as unknown as Awaited<ReturnType<typeof cookies>>);

    const res = await POST(makeRequest({ payment_method: 'cash' }), ctx);
    expect(res.status).toBe(401);
  });

  it('returns 404 when order not found', async () => {
    mockFetch.mockResolvedValueOnce({ ok: false, status: 404 });

    const res = await POST(makeRequest({ payment_method: 'cash' }), ctx);
    expect(res.status).toBe(404);
  });

  it('creates receipt with correct totals', async () => {
    mockFetch
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({ data: strapiOrder }) }) // fetch order
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({ data: { id: 1 } }) }) // create receipt
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({}) }) // update order status
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({}) }); // reset table

    await POST(makeRequest({ payment_method: 'cash' }), ctx);

    const receiptCall = mockFetch.mock.calls.find((c) => String(c[0]).includes('/api/receipts'));
    expect(receiptCall).toBeDefined();
    const body = JSON.parse(receiptCall![1].body).data;
    expect(body.subtotal).toBe(280);
    expect(body.payment_method).toBe('cash');
    expect(body.total).toBe(280); // no discount
  });

  it('applies discount to total', async () => {
    mockFetch
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({ data: strapiOrder }) })
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({ data: { id: 1 } }) })
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({}) })
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({}) });

    await POST(makeRequest({ payment_method: 'gcash', discount_applied: 50 }), ctx);

    const receiptCall = mockFetch.mock.calls.find((c) => String(c[0]).includes('/api/receipts'));
    const body = JSON.parse(receiptCall![1].body).data;
    expect(body.discount_applied).toBe(50);
    expect(body.total).toBe(230); // 280 - 50
  });

  it('updates order status to billed', async () => {
    mockFetch
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({ data: strapiOrder }) })
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({ data: { id: 1 } }) })
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({}) })
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({}) });

    await POST(makeRequest({ payment_method: 'card' }), ctx);

    const orderUpdateCall = mockFetch.mock.calls.find(
      (c) => String(c[0]).includes('/api/orders/ord-doc-1') && c[1]?.method === 'PUT'
    );
    expect(orderUpdateCall).toBeDefined();
    const body = JSON.parse(orderUpdateCall![1].body).data;
    expect(body.status).toBe('billed');
  });

  it('resets table status to available after billing', async () => {
    mockFetch
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({ data: strapiOrder }) })
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({ data: { id: 1 } }) })
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({}) })
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({}) });

    await POST(makeRequest({ payment_method: 'cash' }), ctx);

    const tableCall = mockFetch.mock.calls.find((c) => String(c[0]).includes('/api/tables/'));
    expect(tableCall).toBeDefined();
    const body = JSON.parse(tableCall![1].body).data;
    expect(body.status).toBe('available');
  });

  it('returns ok: true on success', async () => {
    mockFetch
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({ data: strapiOrder }) })
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({ data: { id: 1 } }) })
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({}) })
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({}) });

    const res = await POST(makeRequest({ payment_method: 'cash' }), ctx);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.ok).toBe(true);
  });

  it('returns 500 when receipt creation fails', async () => {
    mockFetch
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({ data: strapiOrder }) })
      .mockResolvedValueOnce({ ok: false, status: 500, json: () => Promise.resolve({}) });

    const res = await POST(makeRequest({ payment_method: 'cash' }), ctx);
    expect(res.status).toBe(500);
  });
});
