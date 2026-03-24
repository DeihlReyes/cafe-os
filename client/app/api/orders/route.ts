import { NextRequest, NextResponse } from 'next/server';
import { getSessionToken, getCurrentUser } from '@/lib/auth';
import { strapiGet, strapiPost, strapiPut } from '@/lib/strapi';

const STRAPI_URL = process.env.NEXT_PUBLIC_STRAPI_URL ?? 'http://localhost:1337';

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

  // Create the order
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
  const orderId = order.documentId ?? order.id;

  // Create order items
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

  // Mark table as occupied
  await strapiPut(`/api/tables/${tableId}`, { status: 'occupied' }, token);

  return NextResponse.json({ orderId: order.documentId ?? order.id });
}
