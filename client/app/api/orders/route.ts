import { NextRequest, NextResponse } from 'next/server';
import { getSessionToken, getCurrentUser } from '@/lib/auth';
import { strapiPost, strapiPut } from '@/lib/strapi';

const STRAPI_URL = process.env.NEXT_PUBLIC_STRAPI_URL ?? 'http://localhost:1337';
const STRAPI_API_TOKEN = process.env.STRAPI_API_TOKEN;

type OrderLineItem = {
  menuItemId: number;
  name: string;
  price: number;
  quantity: number;
  addOns: { id: number }[];
};

function generateOrderNumber(): string {
  const now = new Date();
  const date = now.toISOString().slice(0, 10).replace(/-/g, '');
  const time = String(now.getTime()).slice(-6);
  return `ORD-${date}-${time}`;
}

export async function POST(request: NextRequest) {
  const token = await getSessionToken();
  if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const user = await getCurrentUser(token);
  const { tableId, notes, items } = await request.json() as {
    tableId: string;
    notes: string;
    items: OrderLineItem[];
  };

  // Check if the table already has an active (non-billed, non-cancelled) order
  const existingRes = await fetch(
    `${STRAPI_URL}/api/orders` +
    `?filters[table][documentId][$eq]=${tableId}` +
    `&filters[status][$notIn][0]=billed` +
    `&filters[status][$notIn][1]=cancelled` +
    `&pagination[limit]=1&sort=createdAt:asc`,
    { headers: { Authorization: `Bearer ${STRAPI_API_TOKEN ?? token}` } }
  );
  const existingData = await existingRes.json();
  const existingOrder = existingData?.data?.[0] as { id: number; documentId: string; status: string } | undefined;

  let orderId: string | number;

  if (existingOrder) {
    // Reuse the existing order
    orderId = existingOrder.documentId ?? existingOrder.id;

    // If kitchen already marked it ready/served, reset to pending so kitchen sees new items
    const doneStatuses = ['ready', 'served'];
    if (doneStatuses.includes(existingOrder.status)) {
      await fetch(`${STRAPI_URL}/api/orders/${orderId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ data: { status: 'pending' } }),
      });
    }
  } else {
    // No active order — create a new one
    const orderRes = await strapiPost<{ id: number; documentId: string }>(
      '/api/orders',
      {
        order_number: generateOrderNumber(),
        table: tableId,
        status: 'pending',
        cashier: user.id,
        notes: notes || null,
      },
      token
    );
    const order = orderRes.data as unknown as { id: number; documentId: string };
    orderId = order.documentId ?? order.id;
  }

  // Add items to the order
  await Promise.all(
    items.map((item) =>
      fetch(`${STRAPI_URL}/api/order-items`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          data: {
            order: orderId,
            menu_item: item.menuItemId,
            quantity: item.quantity,
            add_ons: item.addOns.map((a) => a.id),
            item_status: 'pending',
          },
        }),
      })
    )
  );

  // Ensure table is marked occupied
  await strapiPut(`/api/tables/${tableId}`, { status: 'occupied' }, token);

  return NextResponse.json({ orderId });
}
