'use client';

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
  order_number: string;
  status: string;
  notes: string | null;
  createdAt: string;
  table: { table_number: number; label: string } | null;
  order_items: OrderItem[];
};

type Props = {
  order: Order;
  onItemStatusChange: (orderItemId: string, newStatus: 'preparing' | 'done') => void;
  onMarkServed?: () => void;
};

const ITEM_STATUS_NEXT: Record<'pending' | 'preparing', 'preparing' | 'done'> = {
  pending: 'preparing',
  preparing: 'done',
};

const ITEM_STATUS_LABEL: Record<OrderItem['item_status'], string> = {
  pending: 'Start',
  preparing: 'Done',
  done: '✓',
};

const ITEM_STATUS_STYLE: Record<OrderItem['item_status'], string> = {
  pending: 'bg-zinc-700 text-zinc-200 hover:bg-zinc-600',
  preparing: 'bg-amber-500 text-black hover:bg-amber-400',
  done: 'bg-emerald-600 text-white cursor-default',
};

export default function OrderCard({ order, onItemStatusChange, onMarkServed }: Props) {
  const allDone = order.status === 'ready' || order.order_items.every((i) => i.item_status === 'done');
  const isServed = order.status === 'served';
  const elapsed = Math.floor((Date.now() - new Date(order.createdAt).getTime()) / 60000);

  console.log('[OrderCard]', order.order_number, {
    status: order.status,
    isServed,
    allDone,
    itemStatuses: order.order_items.map((i) => ({ id: i.id, item_status: i.item_status })),
    showMarkServed: !isServed && allDone,
  });

  return (
    <div className={`rounded-xl border-2 p-4 ${isServed ? 'border-blue-600 bg-blue-950/30' : allDone ? 'border-emerald-600 bg-emerald-950/30' : 'border-zinc-700 bg-zinc-900'}`}>
      <div className="flex items-start justify-between gap-2 mb-3">
        <div>
          <p className="text-lg font-bold text-white">{order.order_number}</p>
          <p className="text-sm text-zinc-400">
            {order.table ? order.table.label : 'Takeout'} · {elapsed}m ago
          </p>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          {isServed && (
            <span className="rounded-full bg-blue-500 px-3 py-0.5 text-xs font-bold text-white uppercase tracking-wide">
              Served
            </span>
          )}
          {!isServed && allDone && (
            <span className="rounded-full bg-emerald-500 px-3 py-0.5 text-xs font-bold text-black uppercase tracking-wide">
              Ready
            </span>
          )}
          {!isServed && allDone && onMarkServed && (
            <button
              onClick={onMarkServed}
              className="rounded-lg bg-blue-600 px-3 py-1 text-xs font-semibold text-white hover:bg-blue-500"
            >
              Mark Served
            </button>
          )}
        </div>
      </div>

      {order.notes && (
        <p className="mb-3 rounded-lg bg-amber-950/40 border border-amber-800 px-3 py-2 text-xs text-amber-300">
          📝 {order.notes}
        </p>
      )}

      <div className="space-y-2">
        {order.order_items.map((item) => (
          <div key={item.id} className="flex items-center justify-between gap-3">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white">
                {item.quantity}× {item.menu_item.name}
              </p>
              {item.add_ons.length > 0 && (
                <p className="text-xs text-zinc-400">+ {item.add_ons.map((a) => a.name).join(', ')}</p>
              )}
            </div>
            <button
              disabled={item.item_status === 'done'}
              onClick={() => {
                const next = ITEM_STATUS_NEXT[item.item_status as 'pending' | 'preparing'];
                if (next) onItemStatusChange(item.documentId ?? String(item.id), next);
              }}
              className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${ITEM_STATUS_STYLE[item.item_status]}`}
            >
              {ITEM_STATUS_LABEL[item.item_status]}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
