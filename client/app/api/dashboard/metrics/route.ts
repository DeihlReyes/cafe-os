import { NextRequest, NextResponse } from 'next/server';
import { getSessionToken } from '@/lib/auth';

const STRAPI_URL = process.env.NEXT_PUBLIC_STRAPI_URL ?? 'http://localhost:1337';

function startOf(period: 'day' | 'week' | 'month'): string {
  const now = new Date();
  if (period === 'day') {
    now.setHours(0, 0, 0, 0);
  } else if (period === 'week') {
    const day = now.getDay();
    now.setDate(now.getDate() - day);
    now.setHours(0, 0, 0, 0);
  } else {
    now.setDate(1);
    now.setHours(0, 0, 0, 0);
  }
  return now.toISOString();
}

export async function GET(request: NextRequest) {
  const token = await getSessionToken();
  if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const period = (request.nextUrl.searchParams.get('period') ?? 'day') as 'day' | 'week' | 'month';
  const since = startOf(period);

  const headers = { Authorization: `Bearer ${token}` };

  // Fetch receipts in range
  const receiptsRes = await fetch(
    `${STRAPI_URL}/api/receipts?filters[issued_at][$gte]=${since}&populate[order][populate][order_items][populate][menu_item]=true&pagination[limit]=1000`,
    { headers, cache: 'no-store' }
  );
  const receiptsData = await receiptsRes.json();
  type StrapiReceipt = {
    total: number;
    payment_method: string;
    order?: {
      order_items?: { menu_item?: { id: number; name: string }; quantity: number }[];
    };
  };
  const receipts: StrapiReceipt[] = receiptsData?.data ?? [];

  // Aggregate
  const totalRevenue = receipts.reduce((s, r) => s + (r.total ?? 0), 0);
  const orderCount = receipts.length;

  const paymentBreakdown: Record<string, number> = {};
  const itemSales: Record<string, { name: string; qty: number; revenue: number }> = {};

  for (const receipt of receipts) {
    const pm = receipt.payment_method ?? 'cash';
    paymentBreakdown[pm] = (paymentBreakdown[pm] ?? 0) + receipt.total;

    const orderItems = receipt.order?.order_items ?? [];
    for (const oi of orderItems) {
      if (!oi.menu_item) continue;
      const key = String(oi.menu_item.id);
      if (!itemSales[key]) itemSales[key] = { name: oi.menu_item.name, qty: 0, revenue: 0 };
      itemSales[key].qty += oi.quantity ?? 1;
    }
  }

  const sorted = Object.values(itemSales).sort((a, b) => b.qty - a.qty);
  const topItems = sorted.slice(0, 5);

  // For slow movers: fetch this week's order items regardless of period filter
  const weekSince = startOf('week');
  let slowMovers: { name: string; qty: number }[] = [];
  if (period !== 'week') {
    const weekRes = await fetch(
      `${STRAPI_URL}/api/order-items?filters[createdAt][$gte]=${weekSince}&populate[menu_item]=true&pagination[limit]=1000`,
      { headers, cache: 'no-store' }
    );
    const weekData = await weekRes.json();
    type WeekItem = { quantity: number; menu_item?: { id: number; name: string } };
    const weekItems: WeekItem[] = weekData?.data ?? [];
    const weekSales: Record<string, { name: string; qty: number }> = {};
    for (const oi of weekItems) {
      if (!oi.menu_item) continue;
      const key = String(oi.menu_item.id);
      if (!weekSales[key]) weekSales[key] = { name: oi.menu_item.name, qty: 0 };
      weekSales[key].qty += oi.quantity ?? 1;
    }
    slowMovers = Object.values(weekSales).filter((i) => i.qty < 3);
  } else {
    slowMovers = sorted.filter((i) => i.qty < 3);
  }

  return NextResponse.json({
    period,
    totalRevenue: Math.round(totalRevenue * 100) / 100,
    orderCount,
    paymentBreakdown,
    topItems,
    slowMovers,
  });
}
