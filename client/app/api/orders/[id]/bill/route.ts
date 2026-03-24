import { NextRequest, NextResponse } from 'next/server';
import { getSessionToken } from '@/lib/auth';

const STRAPI_URL = process.env.NEXT_PUBLIC_STRAPI_URL ?? 'http://localhost:1337';

export async function POST(
  request: NextRequest,
  ctx: RouteContext<'/api/orders/[id]/bill'>
) {
  const token = await getSessionToken();
  if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await ctx.params;
  const { payment_method, discount_applied = 0 } = await request.json() as {
    payment_method: 'cash' | 'gcash' | 'card';
    discount_applied?: number;
  };

  // Fetch order with items to compute totals
  const orderRes = await fetch(
    `${STRAPI_URL}/api/orders/${id}?populate[order_items][populate][menu_item]=true&populate[order_items][populate][add_ons]=true&populate[table]=true`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  if (!orderRes.ok) return NextResponse.json({ error: 'Order not found' }, { status: 404 });

  const orderData = await orderRes.json();
  const order = orderData?.data;

  // Compute subtotal (VAT-inclusive prices)
  const orderItems: { quantity: number; menu_item: { price: number }; add_ons: { price: number }[] }[] =
    order?.order_items ?? [];

  const subtotal = orderItems.reduce((sum, item) => {
    const addOnSum = (item.add_ons ?? []).reduce((s: number, a: { price: number }) => s + a.price, 0);
    return sum + (item.menu_item.price + addOnSum) * item.quantity;
  }, 0);

  // VAT-inclusive: vat component = subtotal - subtotal / 1.12
  const tax = subtotal - subtotal / 1.12;
  const total = subtotal - discount_applied;

  // Create receipt
  const receiptRes = await fetch(`${STRAPI_URL}/api/receipts`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      data: {
        order: id,
        subtotal: Math.round(subtotal * 100) / 100,
        discount_applied: Math.round(discount_applied * 100) / 100,
        tax: Math.round(tax * 100) / 100,
        total: Math.round(total * 100) / 100,
        payment_method,
        issued_at: new Date().toISOString(),
      },
    }),
  });

  if (!receiptRes.ok) {
    return NextResponse.json({ error: 'Failed to create receipt' }, { status: 500 });
  }

  // Update order status to billed
  await fetch(`${STRAPI_URL}/api/orders/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ data: { status: 'billed' } }),
  });

  // Reset table status to available
  const tableId = order?.table?.documentId ?? order?.table?.id;
  if (tableId) {
    await fetch(`${STRAPI_URL}/api/tables/${tableId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ data: { status: 'available' } }),
    });
  }

  return NextResponse.json({ ok: true });
}
