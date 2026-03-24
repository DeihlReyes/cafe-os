'use client';

import { useState } from 'react';
import MenuItemForm, { type MenuItemFormData } from './MenuItemForm';
import AddOnForm from './AddOnForm';

type AddOn = { id: number; name: string; price: number };
type Category = { id: number; name: string; sort_order: number };
type MenuItem = {
  id: number;
  name: string;
  description: string;
  price: number;
  is_available: boolean;
  category: { id: number; name: string } | null;
  add_ons: AddOn[];
};

type Props = {
  initialCategories: Category[];
  initialItems: MenuItem[];
  initialAddOns: AddOn[];
};

type Modal =
  | { type: 'new-item' }
  | { type: 'edit-item'; item: MenuItem }
  | { type: 'new-addon' }
  | { type: 'edit-addon'; addon: AddOn }
  | null;

type CategoryForm = { name: string; sort_order: string };

export default function MenuEditor({ initialCategories, initialItems, initialAddOns }: Props) {
  const [categories, setCategories] = useState(initialCategories);
  const [items, setItems] = useState(initialItems);
  const [addOns, setAddOns] = useState(initialAddOns);
  const [modal, setModal] = useState<Modal>(null);
  const [activeCatId, setActiveCatId] = useState<number | 'all'>('all');
  const [activeTab, setActiveTab] = useState<'items' | 'addons' | 'categories'>('items');
  const [catForm, setCatForm] = useState<CategoryForm>({ name: '', sort_order: '0' });
  const [editCatId, setEditCatId] = useState<number | null>(null);
  const [savingCat, setSavingCat] = useState(false);

  const visibleItems = activeCatId === 'all'
    ? items
    : items.filter((i) => i.category?.id === activeCatId);

  // ── Menu Items ──────────────────────────────────────────────

  async function handleSaveItem(data: MenuItemFormData, id?: number) {
    const payload = {
      name: data.name,
      description: data.description || null,
      price: parseFloat(data.price),
      is_available: data.is_available,
      category: data.category,
      add_ons: data.add_ons,
    };

    if (id) {
      const res = await fetch(`/api/menu/items/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('Failed to update');
      const updated = await res.json();
      const item = updated?.data;
      setItems((prev) => prev.map((i) => (i.id === id ? {
        ...item,
        category: categories.find((c) => c.id === data.category) ?? null,
        add_ons: addOns.filter((a) => data.add_ons.includes(a.id)),
      } : i)));
    } else {
      const res = await fetch('/api/menu/items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('Failed to create');
      const created = await res.json();
      const item = created?.data;
      setItems((prev) => [...prev, {
        ...item,
        category: categories.find((c) => c.id === data.category) ?? null,
        add_ons: addOns.filter((a) => data.add_ons.includes(a.id)),
      }]);
    }
    setModal(null);
  }

  async function handleDeleteItem(id: number) {
    if (!confirm('Delete this menu item?')) return;
    await fetch(`/api/menu/items/${id}`, { method: 'DELETE' });
    setItems((prev) => prev.filter((i) => i.id !== id));
  }

  async function handleToggleAvailable(item: MenuItem) {
    await fetch(`/api/menu/items/${item.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_available: !item.is_available }),
    });
    setItems((prev) => prev.map((i) => i.id === item.id ? { ...i, is_available: !i.is_available } : i));
  }

  // ── Categories ──────────────────────────────────────────────

  function startEditCat(c: Category) {
    setEditCatId(c.id);
    setCatForm({ name: c.name, sort_order: String(c.sort_order) });
  }

  function cancelEditCat() { setEditCatId(null); setCatForm({ name: '', sort_order: '0' }); }

  async function handleSaveCat() {
    if (!catForm.name) return;
    setSavingCat(true);
    try {
      const payload = { name: catForm.name, sort_order: parseInt(catForm.sort_order) || 0 };
      if (editCatId) {
        await fetch(`/api/menu/categories/${editCatId}`, {
          method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
        });
        setCategories((prev) =>
          prev.map((c) => c.id === editCatId ? { ...c, ...payload } : c)
            .sort((a, b) => a.sort_order - b.sort_order)
        );
      } else {
        const res = await fetch('/api/menu/categories', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (data?.data) {
          setCategories((prev) => [...prev, data.data].sort((a, b) => a.sort_order - b.sort_order));
        }
      }
      cancelEditCat();
    } finally {
      setSavingCat(false);
    }
  }

  async function handleDeleteCat(id: number) {
    const hasItems = items.some((i) => i.category?.id === id);
    if (hasItems) {
      alert('Cannot delete a category that has menu items. Remove or reassign items first.');
      return;
    }
    if (!confirm('Delete this category?')) return;
    await fetch(`/api/menu/categories/${id}`, { method: 'DELETE' });
    setCategories((prev) => prev.filter((c) => c.id !== id));
    if (activeCatId === id) setActiveCatId('all');
  }

  // ── Add-ons ─────────────────────────────────────────────────

  async function handleSaveAddon(data: { name: string; price: string }, id?: number) {
    const payload = { name: data.name, price: parseFloat(data.price) };
    if (id) {
      const res = await fetch(`/api/menu/add-ons/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('Failed to update');
      setAddOns((prev) => prev.map((a) => a.id === id ? { ...a, ...payload } : a));
    } else {
      const res = await fetch('/api/menu/add-ons', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('Failed to create');
      const created = await res.json();
      setAddOns((prev) => [...prev, created?.data]);
    }
    setModal(null);
  }

  async function handleDeleteAddon(id: number) {
    if (!confirm('Delete this add-on?')) return;
    await fetch(`/api/menu/add-ons/${id}`, { method: 'DELETE' });
    setAddOns((prev) => prev.filter((a) => a.id !== id));
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      <header className="border-b border-zinc-800 px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Menu Editor</h1>
          <p className="text-sm text-zinc-400">{items.length} items · {categories.length} categories</p>
        </div>
        {activeTab !== 'categories' && (
          <button
            onClick={() => setModal(activeTab === 'items' ? { type: 'new-item' } : { type: 'new-addon' })}
            className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-black hover:bg-amber-400"
          >
            + Add {activeTab === 'items' ? 'Item' : 'Add-on'}
          </button>
        )}
      </header>

      {/* Tabs */}
      <div className="border-b border-zinc-800 px-6 flex gap-1">
        {(['items', 'addons', 'categories'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === tab ? 'border-amber-500 text-amber-400' : 'border-transparent text-zinc-400 hover:text-white'
            }`}
          >
            {tab === 'items' ? 'Menu Items' : tab === 'addons' ? 'Add-ons' : 'Categories'}
          </button>
        ))}
      </div>

      <div className="p-6">
        {activeTab === 'items' && (
          <>
            {/* Category filter */}
            <div className="flex gap-2 overflow-x-auto pb-3 mb-4">
              <button
                onClick={() => setActiveCatId('all')}
                className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                  activeCatId === 'all' ? 'bg-amber-500 text-black' : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                }`}
              >
                All
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setActiveCatId(cat.id)}
                  className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                    activeCatId === cat.id ? 'bg-amber-500 text-black' : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            {/* Items table */}
            <div className="rounded-xl border border-zinc-800 overflow-hidden">
              {visibleItems.length === 0 ? (
                <div className="py-16 text-center text-zinc-500">No items yet. Click + Add Item.</div>
              ) : (
                <table className="w-full text-sm">
                  <thead className="bg-zinc-900 text-left">
                    <tr>
                      <th className="px-4 py-3 font-medium text-zinc-400">Name</th>
                      <th className="px-4 py-3 font-medium text-zinc-400">Category</th>
                      <th className="px-4 py-3 font-medium text-zinc-400">Price</th>
                      <th className="px-4 py-3 font-medium text-zinc-400">Status</th>
                      <th className="px-4 py-3 font-medium text-zinc-400 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800">
                    {visibleItems.map((item) => (
                      <tr key={item.id} className="hover:bg-zinc-900/50">
                        <td className="px-4 py-3 text-white font-medium">{item.name}</td>
                        <td className="px-4 py-3 text-zinc-400">{item.category?.name ?? '—'}</td>
                        <td className="px-4 py-3 text-amber-400 font-semibold">₱{item.price.toFixed(2)}</td>
                        <td className="px-4 py-3">
                          <button
                            onClick={() => handleToggleAvailable(item)}
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              item.is_available
                                ? 'bg-emerald-500/20 text-emerald-400'
                                : 'bg-zinc-700 text-zinc-400'
                            }`}
                          >
                            {item.is_available ? 'Available' : '86\'d'}
                          </button>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() => setModal({ type: 'edit-item', item })}
                            className="text-zinc-400 hover:text-white mr-3 text-xs"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDeleteItem(item.id)}
                            className="text-zinc-600 hover:text-red-400 text-xs"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </>
        )}

        {activeTab === 'addons' && (
          <div className="rounded-xl border border-zinc-800 overflow-hidden">
            {addOns.length === 0 ? (
              <div className="py-16 text-center text-zinc-500">No add-ons yet.</div>
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-zinc-900 text-left">
                  <tr>
                    <th className="px-4 py-3 font-medium text-zinc-400">Name</th>
                    <th className="px-4 py-3 font-medium text-zinc-400">Price</th>
                    <th className="px-4 py-3 font-medium text-zinc-400 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800">
                  {addOns.map((addon) => (
                    <tr key={addon.id} className="hover:bg-zinc-900/50">
                      <td className="px-4 py-3 text-white font-medium">{addon.name}</td>
                      <td className="px-4 py-3 text-amber-400 font-semibold">+₱{addon.price.toFixed(2)}</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => setModal({ type: 'edit-addon', addon })}
                          className="text-zinc-400 hover:text-white mr-3 text-xs"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDeleteAddon(addon.id)}
                          className="text-zinc-600 hover:text-red-400 text-xs"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {activeTab === 'categories' && (
          <div className="space-y-4">
            {/* Inline form */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 space-y-3">
              <p className="text-sm font-medium text-zinc-300">
                {editCatId ? 'Edit Category' : 'New Category'}
              </p>
              <div className="flex gap-3">
                <input
                  placeholder="Category name (e.g. Coffee, Pastries)"
                  value={catForm.name}
                  onChange={(e) => setCatForm((f) => ({ ...f, name: e.target.value }))}
                  className="flex-1 rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-sm text-white focus:border-amber-500 focus:outline-none"
                />
                <input
                  type="number"
                  placeholder="Sort order"
                  value={catForm.sort_order}
                  onChange={(e) => setCatForm((f) => ({ ...f, sort_order: e.target.value }))}
                  className="w-28 rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-sm text-white focus:border-amber-500 focus:outline-none"
                  title="Sort order — lower numbers appear first"
                />
              </div>
              <div className="flex gap-2">
                {editCatId && (
                  <button onClick={cancelEditCat} className="rounded-lg border border-zinc-700 px-4 py-2 text-sm text-zinc-300 hover:bg-zinc-800">
                    Cancel
                  </button>
                )}
                <button
                  onClick={handleSaveCat}
                  disabled={savingCat || !catForm.name}
                  className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-black hover:bg-amber-400 disabled:opacity-50"
                >
                  {savingCat ? 'Saving…' : editCatId ? 'Update' : 'Add Category'}
                </button>
              </div>
            </div>

            {/* List */}
            <div className="rounded-xl border border-zinc-800 overflow-hidden">
              {categories.length === 0 ? (
                <div className="py-16 text-center text-zinc-500">No categories yet.</div>
              ) : (
                <table className="w-full text-sm">
                  <thead className="bg-zinc-900 text-left">
                    <tr>
                      <th className="px-4 py-3 font-medium text-zinc-400">Name</th>
                      <th className="px-4 py-3 font-medium text-zinc-400">Sort Order</th>
                      <th className="px-4 py-3 font-medium text-zinc-400">Items</th>
                      <th className="px-4 py-3 font-medium text-zinc-400 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800">
                    {categories.map((cat) => (
                      <tr key={cat.id} className="hover:bg-zinc-900/50">
                        <td className="px-4 py-3 text-white font-medium">{cat.name}</td>
                        <td className="px-4 py-3 text-zinc-400">{cat.sort_order}</td>
                        <td className="px-4 py-3 text-zinc-400">
                          {items.filter((i) => i.category?.id === cat.id).length}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() => startEditCat(cat)}
                            className="text-zinc-400 hover:text-white mr-3 text-xs"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDeleteCat(cat.id)}
                            className="text-zinc-600 hover:text-red-400 text-xs"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Modals */}
      {modal?.type === 'new-item' && (
        <MenuItemForm
          categories={categories}
          addOns={addOns}
          onSave={(data) => handleSaveItem(data)}
          onCancel={() => setModal(null)}
        />
      )}
      {modal?.type === 'edit-item' && (
        <MenuItemForm
          initial={{
            id: modal.item.id,
            name: modal.item.name,
            description: modal.item.description,
            price: String(modal.item.price),
            is_available: modal.item.is_available,
            category: modal.item.category?.id ?? null,
            add_ons: modal.item.add_ons.map((a) => a.id),
          }}
          categories={categories}
          addOns={addOns}
          onSave={(data) => handleSaveItem(data, modal.item.id)}
          onCancel={() => setModal(null)}
        />
      )}
      {modal?.type === 'new-addon' && (
        <AddOnForm
          onSave={(data) => handleSaveAddon(data)}
          onCancel={() => setModal(null)}
        />
      )}
      {modal?.type === 'edit-addon' && (
        <AddOnForm
          initial={{ id: modal.addon.id, name: modal.addon.name, price: String(modal.addon.price) }}
          onSave={(data) => handleSaveAddon(data, modal.addon.id)}
          onCancel={() => setModal(null)}
        />
      )}
    </div>
  );
}
