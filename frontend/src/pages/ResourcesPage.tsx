import React, { useEffect, useState } from 'react';
import { Boxes, Plus, Search, Trash2 } from 'lucide-react';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { api, extractErrorMessage } from '../services/api';
import { ResourceItem } from '../types';

const CATEGORIES = [
  'Drinking Water',
  'Food Packages',
  'Medicines',
  'Medical Equipment',
  'Blankets',
  'Clothing',
  'Rescue Equipment',
  'Shelter Materials',
  'Other Essentials',
];

export const ResourcesPage: React.FC = () => {
  const [items, setItems] = useState<ResourceItem[]>([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [error, setError] = useState('');
  const [showAdd, setShowAdd] = useState(false);

  const [name, setName] = useState('');
  const [newCat, setNewCat] = useState('Drinking Water');
  const [quantity, setQuantity] = useState(100);
  const [unit, setUnit] = useState('cases');
  const [location, setLocation] = useState('');

  const loadResources = async () => {
    setError('');
    try {
      const res = await api.get('/resources', {
        params: {
          search: search || undefined,
          category: category || undefined,
          sort_by: 'quantity',
          sort_order: sortOrder,
        },
      });
      setItems(res.data?.items || []);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  useEffect(() => {
    loadResources();
  }, [category, sortOrder]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/resources', {
        name,
        category: newCat,
        quantity: Number(quantity),
        unit,
        location,
      });
      setShowAdd(false);
      setName('');
      setLocation('');
      loadResources();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleReserve = async (id: string) => {
    const qtyStr = window.prompt('Enter quantity to reserve:');
    if (!qtyStr) return;
    const qty = Number(qtyStr);
    if (!qty || qty <= 0) return;
    try {
      await api.post(`/resources/${id}/reserve`, { quantity: qty });
      loadResources();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this resource?')) return;
    try {
      await api.delete(`/resources/${id}`);
      loadResources();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <DashboardLayout>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[#101B2D] flex items-center gap-2">
            <Boxes className="w-6 h-6 text-[#16A34A]" />
            Resource & Inventory Management
          </h1>
          <p className="text-sm text-slate-600">
            Atomic PostgreSQL stock reservations prevent negative stock and double allocation.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((s) => !s)}
          className="px-4 py-2 rounded-lg bg-[#2563EB] text-white text-sm font-semibold flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" /> Add Resource
        </button>
      </div>

      {error && <div className="mb-4 p-3 rounded-lg bg-red-50 text-xs text-[#DC2626]">{error}</div>}

      {showAdd && (
        <form onSubmit={handleCreate} className="mb-6 bg-white rounded-xl border border-slate-200 p-5 grid sm:grid-cols-3 gap-4">
          <input required placeholder="Resource Name" value={name} onChange={(e) => setName(e.target.value)} className="px-3 py-2 rounded-lg border text-sm" />
          <select value={newCat} onChange={(e) => setNewCat(e.target.value)} className="px-3 py-2 rounded-lg border text-sm bg-white">
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <input required type="number" min={0} placeholder="Quantity" value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} className="px-3 py-2 rounded-lg border text-sm" />
          <input required placeholder="Unit (e.g. cases, kits)" value={unit} onChange={(e) => setUnit(e.target.value)} className="px-3 py-2 rounded-lg border text-sm" />
          <input required placeholder="Depot Location" value={location} onChange={(e) => setLocation(e.target.value)} className="px-3 py-2 rounded-lg border text-sm" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowAdd(false)} className="px-3 py-2 text-sm text-slate-600">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#16A34A] text-white text-sm font-semibold">Save</button>
          </div>
        </form>
      )}

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <div className="flex flex-wrap gap-3 mb-4">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && loadResources()}
              placeholder="Search item or depot..."
              className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="px-3 py-1.5 rounded-lg border text-sm bg-white">
            <option value="">All Categories</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <button
            type="button"
            onClick={() => setSortOrder((o) => (o === 'asc' ? 'desc' : 'asc'))}
            className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm bg-white"
          >
            Qty: {sortOrder === 'asc' ? 'Low → High' : 'High → Low'}
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs uppercase text-slate-500 border-b">
              <tr>
                <th className="py-2 pr-4">Item</th>
                <th className="py-2 pr-4">Category</th>
                <th className="py-2 pr-4">Available</th>
                <th className="py-2 pr-4">Reserved</th>
                <th className="py-2 pr-4">Location</th>
                <th className="py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {items.map((r) => {
                const avail = r.quantity - r.reserved_quantity;
                const low = avail <= r.reorder_threshold;
                return (
                  <tr key={r.id}>
                    <td className="py-3 pr-4 font-medium">
                      {r.name}
                      {low && (
                        <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-red-100 text-[#DC2626] font-semibold">
                          LOW STOCK
                        </span>
                      )}
                    </td>
                    <td className="py-3 pr-4">{r.category}</td>
                    <td className="py-3 pr-4 font-semibold">{avail} {r.unit}</td>
                    <td className="py-3 pr-4 text-slate-600">{r.reserved_quantity}</td>
                    <td className="py-3 pr-4 text-slate-600">{r.location}</td>
                    <td className="py-3 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => handleReserve(r.id)}
                        className="px-2.5 py-1 rounded bg-blue-50 text-[#2563EB] text-xs font-semibold hover:bg-blue-100"
                      >
                        Reserve
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(r.id)}
                        className="p-1 text-slate-400 hover:text-[#DC2626]"
                        aria-label="Delete resource"
                      >
                        <Trash2 className="w-4 h-4 inline" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardLayout>
  );
};
