'use client';

import { useState, useEffect, useCallback } from 'react';
import AIInsightsPanel from './AIInsightsPanel';

type Period = 'day' | 'week' | 'month';

type Metrics = {
  period: Period;
  totalRevenue: number;
  orderCount: number;
  paymentBreakdown: Record<string, number>;
  topItems: { name: string; qty: number }[];
  slowMovers: { name: string; qty: number }[];
};

const PERIOD_LABELS: Record<Period, string> = {
  day: 'Today',
  week: 'This Week',
  month: 'This Month',
};

const PAYMENT_COLORS: Record<string, string> = {
  cash: 'bg-emerald-500',
  gcash: 'bg-blue-500',
  card: 'bg-purple-500',
};

export default function MetricsBoard() {
  const [period, setPeriod] = useState<Period>('day');
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchMetrics = useCallback(async (p: Period) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/dashboard/metrics?period=${p}`);
      const data = await res.json();
      setMetrics(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchMetrics(period); }, [period, fetchMetrics]);

  const paymentEntries = Object.entries(metrics?.paymentBreakdown ?? {});
  const totalPayments = paymentEntries.reduce((s, [, v]) => s + v, 0);

  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      <header className="border-b border-zinc-800 px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Dashboard</h1>
          <p className="text-sm text-zinc-400">Sales overview</p>
        </div>
        {/* Period selector */}
        <div className="flex gap-1 rounded-lg bg-zinc-800 p-1">
          {(Object.keys(PERIOD_LABELS) as Period[]).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                period === p ? 'bg-amber-500 text-black' : 'text-zinc-300 hover:text-white'
              }`}
            >
              {PERIOD_LABELS[p]}
            </button>
          ))}
        </div>
      </header>

      <main className="p-6 space-y-6">
        {loading ? (
          <div className="flex h-64 items-center justify-center text-zinc-500">Loading…</div>
        ) : metrics ? (
          <>
            {/* KPI Cards */}
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <StatCard label="Revenue" value={`₱${metrics.totalRevenue.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`} sub={PERIOD_LABELS[period]} />
              <StatCard label="Orders" value={String(metrics.orderCount)} sub={PERIOD_LABELS[period]} />
              <StatCard
                label="Avg. Order"
                value={metrics.orderCount > 0
                  ? `₱${(metrics.totalRevenue / metrics.orderCount).toFixed(2)}`
                  : '—'}
                sub="per order"
              />
              <StatCard
                label="Top Item"
                value={metrics.topItems[0]?.name ?? '—'}
                sub={metrics.topItems[0] ? `${metrics.topItems[0].qty} sold` : 'no data'}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {/* Top Items */}
              <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-5">
                <h2 className="text-sm font-semibold text-zinc-300 mb-4">Top Selling Items</h2>
                {metrics.topItems.length === 0 ? (
                  <p className="text-zinc-500 text-sm">No sales data.</p>
                ) : (
                  <div className="space-y-3">
                    {metrics.topItems.map((item, i) => (
                      <div key={item.name} className="flex items-center gap-3">
                        <span className="text-xs font-bold text-zinc-500 w-4">{i + 1}</span>
                        <div className="flex-1">
                          <p className="text-sm font-medium text-white">{item.name}</p>
                          <div className="mt-1 h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-amber-500"
                              style={{ width: `${(item.qty / (metrics.topItems[0]?.qty || 1)) * 100}%` }}
                            />
                          </div>
                        </div>
                        <span className="text-sm font-semibold text-amber-400">{item.qty}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Payment Breakdown */}
              <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-5">
                <h2 className="text-sm font-semibold text-zinc-300 mb-4">Payment Methods</h2>
                {paymentEntries.length === 0 ? (
                  <p className="text-zinc-500 text-sm">No payment data.</p>
                ) : (
                  <div className="space-y-3">
                    {paymentEntries.map(([method, amount]) => (
                      <div key={method} className="flex items-center gap-3">
                        <span className={`h-2.5 w-2.5 rounded-full ${PAYMENT_COLORS[method] ?? 'bg-zinc-500'}`} />
                        <span className="flex-1 text-sm capitalize text-white">{method}</span>
                        <span className="text-sm text-zinc-400">
                          {totalPayments > 0 ? `${Math.round((amount / totalPayments) * 100)}%` : '0%'}
                        </span>
                        <span className="text-sm font-semibold text-white">
                          ₱{amount.toLocaleString('en-PH', { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Slow Movers */}
            {metrics.slowMovers?.length > 0 && (
              <div className="rounded-xl border border-amber-800/50 bg-amber-950/30 p-5">
                <h2 className="text-sm font-semibold text-amber-400 mb-3">
                  ⚠ Slow Movers This Week
                </h2>
                <div className="flex flex-wrap gap-2">
                  {metrics.slowMovers.map((item) => (
                    <span
                      key={item.name}
                      className="rounded-full border border-amber-800 bg-amber-900/40 px-3 py-1 text-xs text-amber-300"
                    >
                      {item.name} — {item.qty} sold
                    </span>
                  ))}
                </div>
                <p className="mt-2 text-xs text-amber-600">
                  These items have been ordered fewer than 3 times this week. Consider repricing, featuring, or removing them.
                </p>
              </div>
            )}

            {/* AI Insights */}
            <AIInsightsPanel />
          </>
        ) : (
          <p className="text-zinc-500">Failed to load metrics.</p>
        )}
      </main>
    </div>
  );
}

function StatCard({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-5">
      <p className="text-xs font-medium text-zinc-500 uppercase tracking-wide">{label}</p>
      <p className="mt-2 text-2xl font-bold text-white truncate">{value}</p>
      <p className="mt-0.5 text-xs text-zinc-500">{sub}</p>
    </div>
  );
}
