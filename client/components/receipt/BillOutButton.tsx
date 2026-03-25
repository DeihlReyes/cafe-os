'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

type Props = {
  orderId: string;
  subtotal: number;
};

type Discount = {
  id: number;
  name: string;
  type: 'percentage' | 'fixed';
  value: number;
  applies_to: string | null;
};

const PAYMENT_OPTIONS = [
  { value: 'cash', label: 'Cash' },
  { value: 'gcash', label: 'GCash' },
  { value: 'card', label: 'Card' },
] as const;

type PaymentMethod = 'cash' | 'gcash' | 'card';

export default function BillOutButton({ orderId, subtotal }: Props) {
  const router = useRouter();
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [discounts, setDiscounts] = useState<Discount[]>([]);
  const [selectedDiscountId, setSelectedDiscountId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch('/api/discounts')
      .then((r) => r.json())
      .then((data) => setDiscounts((data?.data as Discount[]) ?? []));
  }, []);

  const selectedDiscount = discounts.find((d) => d.id === selectedDiscountId) ?? null;
  const discountAmount = selectedDiscount
    ? selectedDiscount.type === 'percentage'
      ? (subtotal * selectedDiscount.value) / 100
      : selectedDiscount.value
    : 0;
  const total = Math.max(0, subtotal - discountAmount);

  async function handleBillOut() {
    setLoading(true);
    try {
      const res = await fetch(`/api/orders/${orderId}/bill`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          payment_method: paymentMethod,
          discount_applied: discountAmount,
        }),
      });
      if (!res.ok) throw new Error('Failed to bill out');
      router.push('/tables');
    } catch {
      alert('Failed to generate receipt. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-xl border border-zinc-700 bg-zinc-900 p-4 space-y-4">
      <p className="text-sm font-semibold text-white">Bill Out</p>

      {/* Payment method */}
      <div>
        <p className="text-xs text-zinc-400 mb-2">Payment Method</p>
        <div className="flex gap-2">
          {PAYMENT_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setPaymentMethod(opt.value)}
              className={`flex-1 rounded-lg py-2 text-sm font-medium transition-colors ${
                paymentMethod === opt.value
                  ? 'bg-amber-500 text-black'
                  : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Discount */}
      {discounts.length > 0 && (
        <div>
          <p className="text-xs text-zinc-400 mb-2">Discount</p>
          <select
            value={selectedDiscountId ?? ''}
            onChange={(e) => setSelectedDiscountId(e.target.value ? parseInt(e.target.value) : null)}
            className="w-full rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-sm text-white focus:border-amber-500 focus:outline-none"
          >
            <option value="">No discount</option>
            {discounts.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}{d.applies_to ? ` (${d.applies_to})` : ''} —{' '}
                {d.type === 'percentage' ? `${d.value}%` : `₱${d.value.toFixed(2)}`} off
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Total preview */}
      <div className="rounded-lg bg-zinc-800 px-3 py-2 space-y-1 text-sm">
        <div className="flex justify-between text-zinc-400">
          <span>Subtotal</span><span>₱{subtotal.toFixed(2)}</span>
        </div>
        {discountAmount > 0 && (
          <div className="flex justify-between text-emerald-400">
            <span>Discount</span><span>−₱{discountAmount.toFixed(2)}</span>
          </div>
        )}
        <div className="flex justify-between font-bold text-white border-t border-zinc-700 pt-1 mt-1">
          <span>Total</span><span>₱{total.toFixed(2)}</span>
        </div>
      </div>

      <button
        onClick={handleBillOut}
        disabled={loading}
        className="w-full rounded-lg bg-emerald-600 py-3 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
      >
        {loading ? 'Processing…' : 'Generate Receipt'}
      </button>
    </div>
  );
}
