import { NextRequest, NextResponse } from 'next/server';
import { getSessionToken } from '@/lib/auth';

const STRAPI_URL = process.env.NEXT_PUBLIC_STRAPI_URL ?? 'http://localhost:1337';

export async function PATCH(
  request: NextRequest,
  ctx: RouteContext<'/api/order-items/[id]'>
) {
  const token = await getSessionToken();
  if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await ctx.params;
  const { item_status } = await request.json() as { item_status: string };

  // Update order item status
  const itemRes = await fetch(`${STRAPI_URL}/api/order-items/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ data: { item_status } }),
  });

  if (!itemRes.ok) {
    return NextResponse.json({ error: 'Failed to update item' }, { status: 500 });
  }

  // If item is now done, check if all items on the order are done
  if (item_status === 'done') {
    const updatedItem = await itemRes.json();
    const orderRef = updatedItem?.data?.order;
    const orderId = orderRef?.documentId ?? orderRef?.id ?? orderRef;

    if (orderId) {
      const allItemsRes = await fetch(
        `${STRAPI_URL}/api/order-items?filters[order][documentId][$eq]=${orderId}&pagination[limit]=100`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const allItems = await allItemsRes.json();
      const items: { item_status: string }[] = allItems?.data ?? [];

      const allDone = items.length > 0 && items.every((i) => i.item_status === 'done');
      if (allDone) {
        await fetch(`${STRAPI_URL}/api/orders/${orderId}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ data: { status: 'ready' } }),
        });
      }
    }
  }

  return NextResponse.json({ ok: true });
}
