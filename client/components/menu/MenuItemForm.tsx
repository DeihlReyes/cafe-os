'use client';

import { useState, useEffect } from 'react';

type Category = { id: number; name: string };
type AddOn = { id: number; name: string; price: number };

export type MenuItemFormData = {
  name: string;
  description: string;
  price: string;
  is_available: boolean;
  category: number | null;
  add_ons: number[];
};

type Props = {
  initial?: Partial<MenuItemFormData> & { id?: number };
  categories: Category[];
  addOns: AddOn[];
  onSave: (data: MenuItemFormData) => Promise<void>;
  onCancel: () => void;
};

export default function MenuItemForm({ initial, categories, addOns, onSave, onCancel }: Props) {
  const [form, setForm] = useState<MenuItemFormData>({
    name: initial?.name ?? '',
    description: initial?.description ?? '',
    price: initial?.price ?? '',
    is_available: initial?.is_available ?? true,
    category: initial?.category ?? null,
    add_ons: initial?.add_ons ?? [],
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!form.name || !form.price || !form.category) {
      setError('Name, price, and category are required.');
      return;
    }
    setSaving(true);
    try {
      await onSave(form);
    } catch {
      setError('Failed to save. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  function toggleAddOn(id: number) {
    setForm((f) => ({
      ...f,
      add_ons: f.add_ons.includes(id) ? f.add_ons.filter((a) => a !== id) : [...f.add_ons, id],
    }));
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 overflow-y-auto py-8">
      <div className="w-full max-w-md rounded-2xl bg-zinc-900 p-6 shadow-xl">
        <h2 className="text-lg font-semibold text-white mb-4">
          {initial?.id ? 'Edit Item' : 'Add Menu Item'}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-1">Name *</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className="w-full rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-white focus:border-amber-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-1">Description</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              className="w-full rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-white resize-none focus:border-amber-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-1">Price (₱) *</label>
              <input
                type="number"
                min="0"
                step="0.01"
                required
                value={form.price}
                onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-white focus:border-amber-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-1">Category *</label>
              <select
                required
                value={form.category ?? ''}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value ? parseInt(e.target.value) : null }))}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-white focus:border-amber-500 focus:outline-none"
              >
                <option value="">Select…</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="is_available"
              checked={form.is_available}
              onChange={(e) => setForm((f) => ({ ...f, is_available: e.target.checked }))}
              className="accent-amber-500 h-4 w-4"
            />
            <label htmlFor="is_available" className="text-sm text-zinc-300">Available (visible on POS)</label>
          </div>

          {addOns.length > 0 && (
            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-2">Add-ons</label>
              <div className="grid grid-cols-2 gap-2">
                {addOns.map((a) => (
                  <label key={a.id} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.add_ons.includes(a.id)}
                      onChange={() => toggleAddOn(a.id)}
                      className="accent-amber-500 h-4 w-4"
                    />
                    <span className="text-sm text-zinc-300">{a.name} <span className="text-zinc-500">+₱{a.price}</span></span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {error && <p className="text-sm text-red-400">{error}</p>}

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onCancel} className="flex-1 rounded-lg border border-zinc-700 py-2.5 text-sm text-zinc-300 hover:bg-zinc-800">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="flex-1 rounded-lg bg-amber-500 py-2.5 text-sm font-semibold text-black hover:bg-amber-400 disabled:opacity-50">
              {saving ? 'Saving…' : 'Save Item'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
