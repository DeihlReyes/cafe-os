import { NextResponse } from 'next/server';
import { getSessionToken } from '@/lib/auth';

const STRAPI_URL = process.env.NEXT_PUBLIC_STRAPI_URL ?? 'http://localhost:1337';

export async function GET() {
  const token = await getSessionToken();
  if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const url =
    STRAPI_URL +
    '/api/orders?' +
    'filters[$or][0][status]=pending&' +
    'filters[$or][1][status]=preparing&' +
    'filters[$or][2][status]=ready&' +
    'filters[$or][3][status]=served&' +
    'populate[order_items][populate][menu_item]=true&' +
    'populate[order_items][populate][add_ons]=true&' +
    'populate[table]=true&' +
    'sort=createdAt:asc&' +
    'pagination[limit]=100';

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    console.error('[kitchen] Strapi orders fetch failed', res.status, JSON.stringify(err));
    return NextResponse.json({ error: 'Failed to fetch orders', detail: err }, { status: res.status });
  }

  const json = await res.json();
  const raw = json?.data ?? [];
type StrapiOrderItem = {
    id: number;
    documentId: string;
    quantity: number;
    item_status: 'pending' | 'preparing' | 'done';
    menu_item: { id: number; name: string } | null;
    add_ons: { id: number; name: string }[];
  };
  type StrapiOrder = {
    id: number;
    documentId: string;
    order_number: string;
    notes: string | null;
    createdAt: string;
    status: string;
    table: { table_number: number; label: string } | null;
    order_items: StrapiOrderItem[];
  };

  const orders = (raw as StrapiOrder[]).map((order) => ({
    id: order.id,
    documentId: order.documentId,
    order_number: order.order_number,
    status: order.status,
    notes: order.notes,
    createdAt: order.createdAt,
    table: order.table
      ? { table_number: order.table.table_number, label: order.table.label }
      : null,
    order_items: (order.order_items ?? []).map((item) => ({
      id: item.id,
      documentId: item.documentId,
      quantity: item.quantity,
      item_status: item.item_status,
      menu_item: item.menu_item ? { id: item.menu_item.id, name: item.menu_item.name } : { id: 0, name: '(unknown)' },
      add_ons: (item.add_ons ?? []).map((a) => ({ id: a.id, name: a.name })),
    })),
  }));

  return NextResponse.json({ orders });
}
