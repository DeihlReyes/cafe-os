'use client';

type AddOn = { id: number; name: string; price: number };
type OrderItem = {
  id: number;
  quantity: number;
  menu_item: { name: string; price: number };
  add_ons: AddOn[];
};
type Receipt = {
  subtotal: number;
  discount_applied: number;
  tax: number;
  total: number;
  payment_method: 'cash' | 'gcash' | 'card';
  issued_at: string;
};
type Order = {
  id: number;
  order_number: string;
  notes: string | null;
  createdAt: string;
  table: { label: string } | null;
  cashier: { username: string } | null;
  order_items: OrderItem[];
};

type Props = {
  order: Order;
  receipt: Receipt;
};

const PAYMENT_LABEL: Record<string, string> = {
  cash: 'Cash',
  gcash: 'GCash',
  card: 'Card',
};

export default function ReceiptLayout({ order, receipt }: Props) {
  const issuedAt = new Date(receipt.issued_at).toLocaleString('en-PH', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  return (
    <div className="mx-auto max-w-sm font-mono text-sm text-zinc-900 bg-white p-6 print:p-2 print:max-w-full print:shadow-none shadow-xl rounded-xl">
      {/* Header */}
      <div className="text-center border-b border-dashed border-zinc-300 pb-4 mb-4">
        <h1 className="text-lg font-bold tracking-tight">CaféOS</h1>
        <p className="text-xs text-zinc-500 mt-0.5">Official Receipt</p>
      </div>

      {/* Meta */}
      <div className="text-xs text-zinc-600 space-y-0.5 mb-4">
        <div className="flex justify-between">
          <span>Order #</span><span className="font-semibold">{order.order_number}</span>
        </div>
        <div className="flex justify-between">
          <span>Table</span><span>{order.table?.label ?? 'Takeout'}</span>
        </div>
        <div className="flex justify-between">
          <span>Cashier</span><span>{order.cashier?.username ?? '—'}</span>
        </div>
        <div className="flex justify-between">
          <span>Date</span><span>{issuedAt}</span>
        </div>
      </div>

      {/* Items */}
      <div className="border-t border-dashed border-zinc-300 pt-3 mb-3 space-y-2">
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

      {/* Notes */}
      {order.notes && (
        <p className="text-xs text-zinc-500 italic mb-3">Note: {order.notes}</p>
      )}

      {/* Totals */}
      <div className="border-t border-dashed border-zinc-300 pt-3 space-y-1 text-xs">
        <div className="flex justify-between">
          <span>Subtotal</span><span>₱{receipt.subtotal.toFixed(2)}</span>
        </div>
        <div className="flex justify-between text-zinc-500">
          <span>VAT (12% incl.)</span><span>₱{receipt.tax.toFixed(2)}</span>
        </div>
        {receipt.discount_applied > 0 && (
          <div className="flex justify-between text-emerald-700">
            <span>Discount</span><span>−₱{receipt.discount_applied.toFixed(2)}</span>
          </div>
        )}
        <div className="flex justify-between font-bold text-base border-t border-zinc-300 pt-2 mt-1">
          <span>TOTAL</span><span>₱{receipt.total.toFixed(2)}</span>
        </div>
        <div className="flex justify-between">
          <span>Payment</span><span>{PAYMENT_LABEL[receipt.payment_method]}</span>
        </div>
      </div>

      {/* Footer */}
      <div className="mt-4 text-center text-xs text-zinc-400 border-t border-dashed border-zinc-300 pt-3">
        <p>Thank you for dining with us!</p>
        <p className="mt-0.5">This is your official receipt.</p>
      </div>

      {/* Print button — hidden on print */}
      <div className="mt-6 print:hidden">
        <button
          onClick={() => window.print()}
          className="w-full rounded-lg bg-zinc-900 py-3 text-sm font-semibold text-white hover:bg-zinc-700"
        >
          Print Receipt
        </button>
      </div>
    </div>
  );
}
