"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import CategoryTabs from "./CategoryTabs";
import MenuItemCard from "./MenuItemCard";
import AddOnModal from "./AddOnModal";
import OrderCart from "./OrderCart";
import CartDrawer from "./CartDrawer";
import OfflineBanner from "./OfflineBanner";

export type AddOn = {
  id: number;
  name: string;
  price: number;
};

export type MenuItem = {
  id: number;
  name: string;
  price: number;
  is_available: boolean;
  add_ons: AddOn[];
};

export type Category = {
  id: number;
  name: string;
  menu_items: MenuItem[];
};

export type OrderLineItem = {
  lineId: string;
  menuItemId: number;
  name: string;
  price: number;
  quantity: number;
  addOns: AddOn[];
};

type Props = {
  tableId: string;
  tableLabel: string;
  categories: Category[];
  activeOrderId?: string | null;
};

type PendingItem = {
  menuItem: MenuItem;
} | null;

export default function POSLayout({
  tableId,
  tableLabel,
  categories,
  activeOrderId,
}: Props) {
  const router = useRouter();
  // Defer Bill Out button to client-only render to prevent SSR/hydration mismatch
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);
  const [activeCategoryId, setActiveCategoryId] = useState<number | null>(
    categories[0]?.id ?? null,
  );
  const [orderItems, setOrderItems] = useState<OrderLineItem[]>([]);
  const [notes, setNotes] = useState("");
  const [pendingItem, setPendingItem] = useState<PendingItem>(null);
  const [submitting, setSubmitting] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const isOnline = useOnlineStatus();

  const activeCategory = categories.find((c) => c.id === activeCategoryId);

  function handleItemTap(item: MenuItem) {
    if (item.add_ons.length > 0) {
      setPendingItem({ menuItem: item });
    } else {
      addToCart(item, []);
    }
  }

  function addToCart(item: MenuItem, selectedAddOns: AddOn[]) {
    const lineId = `${item.id}-${selectedAddOns.map((a) => a.id).join(",")}-${Date.now()}`;
    setOrderItems((prev) => [
      ...prev,
      {
        lineId,
        menuItemId: item.id,
        name: item.name,
        price: item.price,
        quantity: 1,
        addOns: selectedAddOns,
      },
    ]);
    setPendingItem(null);
  }

  function handleQuantityChange(lineId: string, delta: number) {
    setOrderItems((prev) =>
      prev
        .map((item) =>
          item.lineId === lineId
            ? { ...item, quantity: item.quantity + delta }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  }

  function handleRemove(lineId: string) {
    setOrderItems((prev) => prev.filter((item) => item.lineId !== lineId));
  }

  async function handleSubmit() {
    if (orderItems.length === 0) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tableId, notes, items: orderItems }),
      });
      if (!res.ok) throw new Error("Failed to submit order");
      router.push("/tables");
    } catch (err) {
      console.error(err);
      alert("Failed to send order to kitchen. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const cartProps = {
    tableLabel,
    items: orderItems,
    notes,
    onNotesChange: setNotes,
    onQuantityChange: handleQuantityChange,
    onRemove: handleRemove,
    onSubmit: handleSubmit,
    submitting,
    disabled: !isOnline,
  };

  const totalItems = orderItems.reduce((s, i) => s + i.quantity, 0);

  return (
    <div className="flex h-screen bg-zinc-950 text-white">
      {/* Left: Menu */}
      <div className="flex flex-1 flex-col overflow-hidden min-w-0">
        <OfflineBanner />
        <header className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
          <div>
            <h1 className="text-lg font-semibold">POS</h1>
            <p className="text-xs text-zinc-400">{tableLabel}</p>
          </div>
          <div className="flex items-center gap-2">
            {mounted && activeOrderId && (
              <button
                onClick={() => router.push(`/orders/${activeOrderId}/receipt`)}
                className="rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-500"
              >
                Bill Out
              </button>
            )}
            <button
              onClick={() => router.push("/tables")}
              className="rounded-lg border border-zinc-700 px-3 py-2 text-sm text-zinc-300 hover:bg-zinc-800"
            >
              Change Table
            </button>
          </div>
        </header>

        <div className="px-4 pt-3">
          <CategoryTabs
            categories={categories}
            activeId={activeCategoryId}
            onSelect={setActiveCategoryId}
          />
        </div>

        {/* Menu grid — bottom padding makes room for the floating cart button on mobile */}
        <div className="flex-1 overflow-y-auto p-4 pb-24 md:pb-4">
          {activeCategory ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {activeCategory.menu_items.map((item) => (
                <MenuItemCard
                  key={item.id}
                  name={item.name}
                  price={item.price}
                  isAvailable={item.is_available}
                  onClick={() => handleItemTap(item)}
                />
              ))}
            </div>
          ) : (
            <p className="text-center text-sm text-zinc-500 py-16">
              No items in this category
            </p>
          )}
        </div>
      </div>

      {/* Desktop: side cart panel */}
      <div className="hidden md:flex w-80 shrink-0 border-l border-zinc-800 flex-col">
        <OrderCart {...cartProps} />
      </div>

      {/* Mobile: floating cart button */}
      <button
        onClick={() => setCartOpen(true)}
        className="fixed bottom-5 left-1/2 -translate-x-1/2 z-30 flex items-center gap-3 rounded-full bg-amber-500 px-6 py-3.5 text-sm font-bold text-black shadow-lg shadow-amber-900/40 active:scale-95 transition-transform md:hidden"
      >
        <span>View Order</span>
        {totalItems > 0 && (
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-black text-xs font-bold text-amber-400">
            {totalItems}
          </span>
        )}
      </button>

      {/* Mobile: cart drawer */}
      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        {...cartProps}
      />

      {/* Add-on Modal */}
      {pendingItem && (
        <AddOnModal
          itemName={pendingItem.menuItem.name}
          addOns={pendingItem.menuItem.add_ons}
          onConfirm={(selectedAddOns) =>
            addToCart(pendingItem.menuItem, selectedAddOns)
          }
          onCancel={() => setPendingItem(null)}
        />
      )}
    </div>
  );
}
