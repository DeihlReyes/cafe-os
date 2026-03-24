'use client';

import type { OrderLineItem } from './POSLayout';

type Props = {
  tableLabel: string;
  items: OrderLineItem[];
  notes: string;
  onNotesChange: (v: string) => void;
  onQuantityChange: (lineId: string, delta: number) => void;
  onRemove: (lineId: string) => void;
  onSubmit: () => void;
  submitting: boolean;
  disabled?: boolean;
};

export default function OrderCart({
  tableLabel,
  items,
  notes,
  onNotesChange,
  onQuantityChange,
  onRemove,
  onSubmit,
  submitting,
  disabled = false,
}: Props) {
  const subtotal = items.reduce(
    (sum, item) => sum + (item.price + item.addOns.reduce((s, a) => s + a.price, 0)) * item.quantity,
    0
  );

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-zinc-800 px-4 py-3">
        <p className="text-xs text-zinc-400 uppercase tracking-wide">Order for</p>
        <p className="text-base font-semibold text-white">{tableLabel}</p>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
        {items.length === 0 ? (
          <p className="text-center text-sm text-zinc-500 py-8">No items added yet</p>
        ) : (
          items.map((item) => (
            <div key={item.lineId} className="rounded-lg bg-zinc-800 p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white truncate">{item.name}</p>
                  {item.addOns.length > 0 && (
                    <p className="text-xs text-zinc-400 mt-0.5">
                      + {item.addOns.map((a) => a.name).join(', ')}
                    </p>
                  )}
                </div>
                <button
                  onClick={() => onRemove(item.lineId)}
                  className="text-zinc-500 hover:text-red-400 text-lg leading-none shrink-0"
                >
                  ×
                </button>
              </div>
              <div className="mt-2 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onQuantityChange(item.lineId, -1)}
                    className="h-7 w-7 rounded-full bg-zinc-700 text-white hover:bg-zinc-600 flex items-center justify-center text-lg leading-none"
                  >
                    −
                  </button>
                  <span className="text-sm font-semibold text-white w-5 text-center">{item.quantity}</span>
                  <button
                    onClick={() => onQuantityChange(item.lineId, 1)}
                    className="h-7 w-7 rounded-full bg-zinc-700 text-white hover:bg-zinc-600 flex items-center justify-center text-lg leading-none"
                  >
                    +
                  </button>
                </div>
                <span className="text-sm font-semibold text-amber-400">
                  ₱{((item.price + item.addOns.reduce((s, a) => s + a.price, 0)) * item.quantity).toFixed(2)}
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="border-t border-zinc-800 px-4 py-3 space-y-3">
        <textarea
          value={notes}
          onChange={(e) => onNotesChange(e.target.value)}
          placeholder="Order notes (optional)…"
          rows={2}
          className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-base text-white placeholder-zinc-500 resize-none focus:border-amber-500 focus:outline-none"
        />

        <div className="flex items-center justify-between text-sm">
          <span className="text-zinc-400">Subtotal</span>
          <span className="font-semibold text-white">₱{subtotal.toFixed(2)}</span>
        </div>

        <button
          onClick={onSubmit}
          disabled={items.length === 0 || submitting || disabled}
          className="w-full rounded-lg bg-amber-500 py-3 text-sm font-semibold text-black transition-colors hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {disabled ? 'Offline — cannot send' : submitting ? 'Sending…' : 'Send to Kitchen'}
        </button>
      </div>
    </div>
  );
}
