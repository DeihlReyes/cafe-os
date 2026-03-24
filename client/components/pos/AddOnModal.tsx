'use client';

import { useState } from 'react';
import type { AddOn } from './POSLayout';

type Props = {
  itemName: string;
  addOns: AddOn[];
  onConfirm: (selectedAddOns: AddOn[]) => void;
  onCancel: () => void;
};

export default function AddOnModal({ itemName, addOns, onConfirm, onCancel }: Props) {
  const [selected, setSelected] = useState<Set<number>>(new Set());

  function toggle(id: number) {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4">
      <div className="w-full max-w-sm rounded-2xl bg-zinc-900 p-6 shadow-xl">
        <h2 className="text-lg font-semibold text-white">Add-ons for {itemName}</h2>
        <p className="mt-1 text-sm text-zinc-400">Select any add-ons</p>

        <div className="mt-4 space-y-2">
          {addOns.map((addon) => (
            <label
              key={addon.id}
              className="flex cursor-pointer items-center justify-between rounded-lg border border-zinc-700 px-4 py-3 hover:border-amber-600"
            >
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={selected.has(addon.id)}
                  onChange={() => toggle(addon.id)}
                  className="accent-amber-500 h-4 w-4"
                />
                <span className="text-sm text-white">{addon.name}</span>
              </div>
              <span className="text-sm text-amber-400">+₱{addon.price.toFixed(2)}</span>
            </label>
          ))}
        </div>

        <div className="mt-6 flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 rounded-lg border border-zinc-700 py-2.5 text-sm font-medium text-zinc-300 hover:bg-zinc-800"
          >
            Cancel
          </button>
          <button
            onClick={() => onConfirm(addOns.filter((a) => selected.has(a.id)))}
            className="flex-1 rounded-lg bg-amber-500 py-2.5 text-sm font-semibold text-black hover:bg-amber-400"
          >
            Add to Order
          </button>
        </div>
      </div>
    </div>
  );
}
