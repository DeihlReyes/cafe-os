'use client';

import { useState } from 'react';

type Discount = {
  id: number;
  name: string;
  type: 'percentage' | 'fixed';
  value: number;
  is_active: boolean;
  applies_to: string | null;
};

type Props = { initial: Discount[] };

const EMPTY_FORM: { name: string; type: 'percentage' | 'fixed'; value: string; is_active: boolean; applies_to: string } =
  { name: '', type: 'percentage', value: '', is_active: true, applies_to: '' };

export default function DiscountManager({ initial }: Props) {
  const [discounts, setDiscounts] = useState(initial);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editId, setEditId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  function startEdit(d: Discount) {
    setEditId(d.id);
    setForm({ name: d.name, type: d.type, value: String(d.value), is_active: d.is_active, applies_to: d.applies_to ?? '' });
  }

  function cancelEdit() { setEditId(null); setForm(EMPTY_FORM); }

  async function handleSave() {
    setSaving(true);
    try {
      const payload = { ...form, value: parseFloat(form.value) };
      if (editId) {
        const res = await fetch(`/api/settings/discounts/${editId}`, {
          method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
        });
        const data = await res.json();
        setDiscounts((prev) => prev.map((d) => d.id === editId ? { ...d, ...payload } : d));
      } else {
        const res = await fetch('/api/settings/discounts', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (data?.data) setDiscounts((prev) => [...prev, data.data]);
      }
      cancelEdit();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: number) {
    if (!confirm('Delete this discount?')) return;
    await fetch(`/api/settings/discounts/${id}`, { method: 'DELETE' });
    setDiscounts((prev) => prev.filter((d) => d.id !== id));
  }

  async function handleToggle(d: Discount) {
    await fetch(`/api/settings/discounts/${d.id}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_active: !d.is_active }),
    });
    setDiscounts((prev) => prev.map((x) => x.id === d.id ? { ...x, is_active: !x.is_active } : x));
  }

  return (
    <div className="space-y-4">
      <h2 className="text-base font-semibold text-white">Discounts</h2>

      {/* Form */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 space-y-3">
        <p className="text-sm font-medium text-zinc-300">{editId ? 'Edit Discount' : 'New Discount'}</p>
        <div className="grid grid-cols-2 gap-3">
          <input
            placeholder="Name (e.g. Senior Citizen)"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            className="col-span-2 rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-sm text-white focus:border-amber-500 focus:outline-none"
          />
          <select
            value={form.type}
            onChange={(e) => setForm((f) => ({ ...f, type: e.target.value as 'percentage' | 'fixed' }))}
            className="rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-sm text-white focus:border-amber-500 focus:outline-none"
          >
            <option value="percentage">Percentage (%)</option>
            <option value="fixed">Fixed (₱)</option>
          </select>
          <input
            type="number"
            min="0"
            step="0.01"
            placeholder={form.type === 'percentage' ? 'e.g. 20' : 'e.g. 50.00'}
            value={form.value}
            onChange={(e) => setForm((f) => ({ ...f, value: e.target.value }))}
            className="rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-sm text-white focus:border-amber-500 focus:outline-none"
          />
          <input
            placeholder="Applies to (e.g. Senior, PWD)"
            value={form.applies_to}
            onChange={(e) => setForm((f) => ({ ...f, applies_to: e.target.value }))}
            className="col-span-2 rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-sm text-white focus:border-amber-500 focus:outline-none"
          />
        </div>
        <div className="flex gap-2">
          {editId && (
            <button onClick={cancelEdit} className="rounded-lg border border-zinc-700 px-4 py-2 text-sm text-zinc-300 hover:bg-zinc-800">
              Cancel
            </button>
          )}
          <button
            onClick={handleSave}
            disabled={saving || !form.name || !form.value}
            className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-black hover:bg-amber-400 disabled:opacity-50"
          >
            {saving ? 'Saving…' : editId ? 'Update' : 'Add Discount'}
          </button>
        </div>
      </div>

      {/* List */}
      <div className="rounded-xl border border-zinc-800 overflow-hidden">
        {discounts.length === 0 ? (
          <p className="py-8 text-center text-sm text-zinc-500">No discounts yet.</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-zinc-900">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-zinc-400">Name</th>
                <th className="px-4 py-3 text-left font-medium text-zinc-400">Value</th>
                <th className="px-4 py-3 text-left font-medium text-zinc-400">For</th>
                <th className="px-4 py-3 text-left font-medium text-zinc-400">Active</th>
                <th className="px-4 py-3 text-right font-medium text-zinc-400">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {discounts.map((d) => (
                <tr key={d.id} className="hover:bg-zinc-900/50">
                  <td className="px-4 py-3 text-white">{d.name}</td>
                  <td className="px-4 py-3 text-amber-400 font-semibold">
                    {d.type === 'percentage' ? `${d.value}%` : `₱${d.value.toFixed(2)}`}
                  </td>
                  <td className="px-4 py-3 text-zinc-400">{d.applies_to ?? '—'}</td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => handleToggle(d)}
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${d.is_active ? 'bg-emerald-500/20 text-emerald-400' : 'bg-zinc-700 text-zinc-500'}`}
                    >
                      {d.is_active ? 'On' : 'Off'}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => startEdit(d)} className="text-zinc-400 hover:text-white mr-3 text-xs">Edit</button>
                    <button onClick={() => handleDelete(d.id)} className="text-zinc-600 hover:text-red-400 text-xs">Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
