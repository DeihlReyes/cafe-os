import { NextResponse } from 'next/server';
import Groq from 'groq-sdk';
import { getSessionToken } from '@/lib/auth';

const STRAPI_URL = process.env.NEXT_PUBLIC_STRAPI_URL ?? 'http://localhost:1337';

function startOfDay(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

function startOfWeek(): string {
  const d = new Date();
  d.setDate(d.getDate() - d.getDay());
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

export async function POST() {
  const token = await getSessionToken();
  if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const headers = { Authorization: `Bearer ${token}` };

  // Fetch today's and yesterday's receipts, plus this week's order items — in parallel
  const [todayRes, yesterdayRes, weekItemsRes] = await Promise.all([
    fetch(
      `${STRAPI_URL}/api/receipts?filters[issued_at][$gte]=${startOfDay()}&pagination[limit]=1000`,
      { headers, cache: 'no-store' }
    ),
    fetch(
      `${STRAPI_URL}/api/receipts?filters[issued_at][$gte]=${startOfDay(-1)}&filters[issued_at][$lt]=${startOfDay()}&pagination[limit]=1000`,
      { headers, cache: 'no-store' }
    ),
    fetch(
      `${STRAPI_URL}/api/order-items?filters[createdAt][$gte]=${startOfWeek()}&populate[menu_item]=true&pagination[limit]=1000`,
      { headers, cache: 'no-store' }
    ),
  ]);

  type Receipt = { total: number; payment_method: string };
  type OrderItem = { quantity: number; menu_item?: { id: number; name: string } };

  const todayReceipts: Receipt[] = (await todayRes.json())?.data ?? [];
  const yesterdayReceipts: Receipt[] = (await yesterdayRes.json())?.data ?? [];
  const weekItems: OrderItem[] = (await weekItemsRes.json())?.data ?? [];

  // Aggregate today
  const todayRevenue = todayReceipts.reduce((s, r) => s + (r.total ?? 0), 0);
  const todayOrders = todayReceipts.length;
  const yesterdayRevenue = yesterdayReceipts.reduce((s, r) => s + (r.total ?? 0), 0);
  const revenueChange = yesterdayRevenue > 0
    ? Math.round(((todayRevenue - yesterdayRevenue) / yesterdayRevenue) * 100)
    : null;

  // Payment breakdown
  const paymentBreakdown: Record<string, number> = {};
  for (const r of todayReceipts) {
    paymentBreakdown[r.payment_method] = (paymentBreakdown[r.payment_method] ?? 0) + 1;
  }

  // Item sales this week
  const itemSales: Record<string, { name: string; qty: number }> = {};
  for (const oi of weekItems) {
    if (!oi.menu_item) continue;
    const key = String(oi.menu_item.id);
    if (!itemSales[key]) itemSales[key] = { name: oi.menu_item.name, qty: 0 };
    itemSales[key].qty += oi.quantity ?? 1;
  }

  const sortedItems = Object.values(itemSales).sort((a, b) => b.qty - a.qty);
  const topItems = sortedItems.slice(0, 5);
  const slowMovers = sortedItems.filter((i) => i.qty < 3);

  // Build structured context
  const context = {
    date: new Date().toLocaleDateString('en-PH', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
    today: {
      revenue: `₱${todayRevenue.toFixed(2)}`,
      orders: todayOrders,
      avgOrder: todayOrders > 0 ? `₱${(todayRevenue / todayOrders).toFixed(2)}` : '₱0.00',
      revenueVsYesterday: revenueChange !== null ? `${revenueChange > 0 ? '+' : ''}${revenueChange}%` : 'no data for yesterday',
      paymentBreakdown,
    },
    thisWeek: {
      topItems,
      slowMovers,
    },
  };

  const prompt = `You are a friendly business analyst for a Filipino café. Here is the sales data:

${JSON.stringify(context, null, 2)}

Write a concise daily summary for the café owner. Include:
1. Today's revenue and how it compares to yesterday
2. The top-performing item this week and a suggestion to leverage it
3. One slow-mover alert (if any) with a practical recommendation
4. One specific, actionable tip based on the data

Keep it under 180 words. Write in a warm, direct tone. Address the owner as "you". Use ₱ for peso amounts.`;

  const client = new Groq({ apiKey: process.env.GROQ_API_KEY });

  const stream = await client.chat.completions.create({
    model: 'llama-3.3-70b-versatile',
    max_tokens: 400,
    stream: true,
    messages: [{ role: 'user', content: prompt }],
  });

  // Return a ReadableStream so the client can consume chunks progressively
  const readable = new ReadableStream({
    async start(controller) {
      const encoder = new TextEncoder();
      for await (const chunk of stream) {
        const text = chunk.choices[0]?.delta?.content ?? '';
        if (text) controller.enqueue(encoder.encode(text));
      }
      controller.close();
    },
  });

  return new Response(readable, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
