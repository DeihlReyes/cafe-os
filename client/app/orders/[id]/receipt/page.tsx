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
        <div className="mx-auto max-w-sm text-center text-zinc-400 py-16">
          <p>Receipt not yet generated.</p>
          <p className="text-sm mt-1">Use the Bill Out button above.</p>
        </div>
      )}
    </div>
  );
}
