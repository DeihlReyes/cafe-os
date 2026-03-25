import Link from 'next/link';
import { requireAuth } from '@/lib/auth';
import { strapiGet } from '@/lib/strapi';
import ReceiptLayout from '@/components/receipt/ReceiptLayout';
import BillOutButton from '@/components/receipt/BillOutButton';

type StrapiOrder = {
  id: number;
  order_number: string;
  status: string;
  notes: string | null;
  createdAt: string;
  table: { id: number; label: string } | null;
  cashier: { username: string } | null;
  order_items: {
    id: number;
    quantity: number;
    menu_item: { name: string; price: number };
    add_ons: { id: number; name: string; price: number }[];
  }[];
  receipt: {
    subtotal: number;
    discount_applied: number;
    tax: number;
    total: number;
    payment_method: 'cash' | 'gcash' | 'card';
    issued_at: string;
  } | null;
};

export default async function ReceiptPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { token } = await requireAuth(['Cashier', 'Manager', 'Owner']);
  const { id } = await params;

  const res = await strapiGet<StrapiOrder>(
    `/api/orders/${id}?` +
    'populate[order_items][populate][menu_item]=true&' +
    'populate[order_items][populate][add_ons]=true&' +
    'populate[table]=true&' +
    'populate[cashier]=true&' +
    'populate[receipt]=true',
    token
  );

  const order = res.data as unknown as StrapiOrder;

  if (!order) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-950 text-white">
        Order not found.
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 py-8 px-4 print:bg-white print:p-0">
      <div className="mx-auto max-w-sm mb-4 print:hidden">
        <Link
          href="/tables"
          className="inline-flex items-center gap-1.5 text-sm text-zinc-400 hover:text-white"
        >
          ← Back to Tables
        </Link>
      </div>

      {!order.receipt && order.status !== 'billed' && (
        <div className="mx-auto max-w-sm mb-6 print:hidden">
          <BillOutButton
            orderId={id}
            subtotal={order.order_items.reduce((sum, item) => {
              const addOnSum = item.add_ons.reduce((s, a) => s + a.price, 0);
              return sum + (item.menu_item.price + addOnSum) * item.quantity;
            }, 0)}
          />
        </div>
      )}
      {order.receipt ? (
        <ReceiptLayout
          order={{
            id: order.id,
            order_number: order.order_number,
            notes: order.notes,
            createdAt: order.createdAt,
            table: order.table ? { label: order.table.label } : null,
            cashier: order.cashier ? { username: order.cashier.username } : null,
            order_items: order.order_items,
          }}
          receipt={order.receipt}
        />
      ) : (
        <div className="mx-auto max-w-sm bg-white rounded-xl shadow-xl p-6 font-mono text-sm text-zinc-900">
          <div className="text-center border-b border-dashed border-zinc-300 pb-4 mb-4">
            <h2 className="text-base font-bold tracking-tight">{order.order_number}</h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              {order.table?.label ?? 'Takeout'}{order.cashier ? ` · ${order.cashier.username}` : ''}
            </p>
          </div>

          <div className="space-y-2 mb-4">
            {order.order_items.map((item) => {
              const addOnTotal = item.add_ons.reduce((s, a) => s + a.price, 0);
              const linePrice = (item.menu_item.price + addOnTotal) * item.quantity;
              return (
                <div key={item.id}>
                  <div className="flex justify-between">
                    <span className="flex-1">{item.quantity}× {item.menu_item.name}</span>
                    <span>₱{linePrice.toFixed(2)}</span>
                  </div>
                  {item.add_ons.map((a) => (
                    <div key={a.id} className="flex justify-between text-xs text-zinc-500 pl-4">
                      <span>+ {a.name}</span>
                      <span>₱{a.price.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>

          {order.notes && (
            <p className="text-xs text-zinc-500 italic mb-3">Note: {order.notes}</p>
          )}

          <div className="border-t border-dashed border-zinc-300 pt-3 flex justify-between font-bold text-base">
            <span>SUBTOTAL</span>
            <span>₱{order.order_items.reduce((sum, item) => {
              const addOnSum = item.add_ons.reduce((s, a) => s + a.price, 0);
              return sum + (item.menu_item.price + addOnSum) * item.quantity;
            }, 0).toFixed(2)}</span>
          </div>
        </div>
      )}
    </div>
  );
}
