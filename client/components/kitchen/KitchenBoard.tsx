'use client';

import { useEffect, useState, useCallback } from 'react';
import OrderCard from './OrderCard';

type AddOn = { id: number; name: string };
type OrderItem = {
  id: number;
  documentId: string;
  quantity: number;
  item_status: 'pending' | 'preparing' | 'done';
  menu_item: { id: number; name: string };
  add_ons: AddOn[];
};
type Order = {
  id: number;
  documentId: string;
  order_number: string;
  status: string;
  notes: string | null;
  createdAt: string;
  table: { table_number: number; label: string } | null;
  order_items: OrderItem[];
};

const POLL_INTERVAL = 4000;

export default function KitchenBoard() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const fetchOrders = useCallback(async () => {
    try {
      const res = await fetch('/api/kitchen/orders');
      if (!res.ok) return;
      const data = await res.json();
      console.log('[KitchenBoard] fetched orders:', JSON.stringify(data.orders ?? []));
      setOrders(data.orders ?? []);
      setLastUpdated(new Date());
    } catch {
      // silently ignore network errors between polls
    }
  }, []);

  useEffect(() => {
    fetchOrders();
    const id = setInterval(fetchOrders, POLL_INTERVAL);
    return () => clearInterval(id);
  }, [fetchOrders]);

  async function handleMarkServed(orderId: string) {
    setOrders((prev) => prev.map((o) => o.documentId === orderId ? { ...o, status: 'served' } : o));
    try {
      await fetch(`/api/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'served' }),
      });
    } catch {
      fetchOrders();
    }
  }

  async function handleItemStatusChange(orderItemId: string, newStatus: 'preparing' | 'done', orderId: string) {
    // Optimistic update
    setOrders((prev) =>
      prev.map((order) => ({
        ...order,
        order_items: order.order_items.map((item) =>
          (item.documentId ?? String(item.id)) === orderItemId ? { ...item, item_status: newStatus } : item
        ),
      }))
    );

    try {
      await fetch(`/api/order-items/${orderItemId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ item_status: newStatus, orderId }),
      });
    } catch {
      fetchOrders();
    }
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      <header className="border-b border-zinc-800 px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Kitchen Display</h1>
          <p className="text-xs text-zinc-400">
            {orders.length} active order{orders.length !== 1 ? 's' : ''}
            {lastUpdated && ` · updated ${lastUpdated.toLocaleTimeString()}`}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-xs text-zinc-400">Live</span>
        </div>
      </header>

      <main className="p-6">
        {orders.length === 0 ? (
          <div className="flex h-64 items-center justify-center text-zinc-500">
            No active orders — kitchen is clear.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {orders.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                onItemStatusChange={(itemId, newStatus) =>
                  handleItemStatusChange(itemId, newStatus, order.documentId)
                }
                onMarkServed={() => handleMarkServed(order.documentId)}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
