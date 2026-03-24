'use client';

import { useEffect } from 'react';
import OrderCart from './OrderCart';
import type { OrderLineItem } from './POSLayout';

type Props = {
  open: boolean;
  onClose: () => void;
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

export default function CartDrawer({ open, onClose, ...cartProps }: Props) {
  // Lock body scroll when drawer is open
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  return (
    <>
      {/* Backdrop */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/60 md:hidden"
          onClick={onClose}
        />
      )}

      {/* Drawer */}
      <div
        className={`fixed bottom-0 left-0 right-0 z-50 flex flex-col rounded-t-2xl bg-zinc-900 border-t border-zinc-700 transition-transform duration-300 md:hidden ${
          open ? 'translate-y-0' : 'translate-y-full'
        }`}
        style={{ maxHeight: '85dvh' }}
      >
        {/* Handle */}
        <div className="flex justify-center pt-3 pb-1">
          <div className="h-1 w-10 rounded-full bg-zinc-600" />
        </div>
        <div className="flex-1 overflow-hidden">
          <OrderCart {...cartProps} />
        </div>
      </div>
    </>
  );
}
