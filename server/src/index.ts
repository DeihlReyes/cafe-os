import type { Core } from '@strapi/strapi';

async function buildWeeklyDigest(strapi: Core.Strapi): Promise<string> {
  const now = new Date();
  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() - 7);
  weekStart.setHours(0, 0, 0, 0);

  const since = weekStart.toISOString();

  // Fetch last week's receipts
  const receipts = await strapi.documents('api::receipt.receipt').findMany({
    filters: { issued_at: { $gte: since } } as never,
    limit: 1000,
  });

  // Fetch last week's order items
  const orderItems = await strapi.documents('api::order-item.order-item').findMany({
    filters: { createdAt: { $gte: since } } as never,
    populate: { menu_item: true } as never,
    limit: 1000,
  });

  type Receipt = { total?: number; payment_method?: string };
  type OrderItem = { quantity?: number; menu_item?: { name: string } };

  const totalRevenue = (receipts as Receipt[]).reduce((s, r) => s + (r.total ?? 0), 0);
  const orderCount = receipts.length;

  const itemSales: Record<string, { name: string; qty: number }> = {};
  for (const oi of orderItems as OrderItem[]) {
    if (!oi.menu_item?.name) continue;
    const key = oi.menu_item.name;
    if (!itemSales[key]) itemSales[key] = { name: key, qty: 0 };
    itemSales[key].qty += oi.quantity ?? 1;
  }

  const sorted = Object.values(itemSales).sort((a, b) => b.qty - a.qty);
  const topItems = sorted.slice(0, 5);
  const slowMovers = sorted.filter((i) => i.qty < 3);

  const weekLabel = `${weekStart.toLocaleDateString('en-PH', { month: 'short', day: 'numeric' })} – ${new Date(now.setDate(now.getDate() - 1)).toLocaleDateString('en-PH', { month: 'short', day: 'numeric' })}`;

  return JSON.stringify({
    week: weekLabel,
    totalRevenue: `₱${totalRevenue.toFixed(2)}`,
    orderCount,
    topItems,
    slowMovers,
  }, null, 2);
}

export default {
  register() {},

  bootstrap({ strapi }: { strapi: Core.Strapi }) {
    // Weekly digest — runs every Monday at 8:00 AM Philippine time (UTC+8 = 00:00 UTC)
    strapi.cron.add({
      weeklyDigest: {
        task: async () => {
          strapi.log.info('[cron] Running weekly digest…');
          try {
            const context = await buildWeeklyDigest(strapi);

            const apiKey = process.env.GROQ_API_KEY;
            if (!apiKey) {
              strapi.log.warn('[cron] GROQ_API_KEY not set — skipping AI digest.');
              return;
            }

            const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`,
              },
              body: JSON.stringify({
                model: 'llama-3.3-70b-versatile',
                max_tokens: 500,
                messages: [{
                  role: 'user',
                  content: `You are a business analyst for a Filipino café. Here is last week's sales summary:\n\n${context}\n\nWrite a Monday morning digest for the owner. Include: (1) total revenue and order count, (2) top-performing item with a tip, (3) slow-mover alert if any, (4) 3 specific, actionable suggestions for this week. Keep it under 220 words. Warm, direct tone. Use ₱ for pesos.`,
                }],
              }),
            });

            const data = await res.json() as { choices?: { message?: { content?: string } }[] };
            const digest = data?.choices?.[0]?.message?.content ?? '';

            strapi.log.info('[cron] Weekly digest generated:\n' + digest);
            // Future: send via email plugin or webhook
          } catch (err) {
            strapi.log.error('[cron] Weekly digest failed:', err);
          }
        },
        options: {
          rule: '0 0 * * 1', // Every Monday at 00:00 UTC (08:00 PH time)
        },
      },
    });
  },
};
