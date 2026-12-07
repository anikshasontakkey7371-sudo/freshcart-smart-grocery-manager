'use client';

import { useEffect, useState, useCallback } from 'react';
import { Plus, Search, Trash2, MinusCircle, PackagePlus } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useAuth } from '@/components/AuthProvider';
import { apiFetch, UNITS, formatINR } from '@/lib/api';
import { cacheInventory, getCachedInventory } from '@/lib/offline-db';

export default function InventoryPage() {
  const { activeHousehold } = useAuth();
  const [items, setItems] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  // New product form
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Pantry');
  const [preferredAisle, setPreferredAisle] = useState('General');
  const [defaultUnit, setDefaultUnit] = useState('PIECE');
  const [minStock, setMinStock] = useState('1');

  // Add lot modal/inline state
  const [lotItemId, setLotItemId] = useState<string | null>(null);
  const [lotQty, setLotQty] = useState('1');
  const [lotExpiry, setLotExpiry] = useState('');
  const [lotStore, setLotStore] = useState('');
  const [lotPrice, setLotPrice] = useState('');

  const load = useCallback(async () => {
    if (!activeHousehold) return;
    try {
      const qs = new URLSearchParams();
      if (search) qs.set('search', search);
      if (categoryFilter) qs.set('category', categoryFilter);
      const data = await apiFetch(`/households/${activeHousehold.id}/inventory?${qs.toString()}`);
      setItems(data);
      if (!search && !categoryFilter) {
        await cacheInventory(activeHousehold.id, data);
      }
    } catch {
      const cached = await getCachedInventory(activeHousehold.id);
      if (cached?.items) setItems(cached.items);
    }
  }, [activeHousehold, search, categoryFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreateItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeHousehold) return;
    setError('');
    try {
      await apiFetch(`/households/${activeHousehold.id}/inventory/items`, {
        method: 'POST',
        body: JSON.stringify({
          name,
          category,
          preferredAisle,
          defaultUnit,
          minStock: Number(minStock),
        }),
      });
      setName('');
      setFeedback('Product added to pantry');
      setTimeout(() => setFeedback(''), 2500);
      await load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleAddLot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeHousehold || !lotItemId) return;
    const target = items.find((i) => i.id === lotItemId);
    try {
      await apiFetch(`/households/${activeHousehold.id}/inventory/lots`, {
        method: 'POST',
        body: JSON.stringify({
          itemId: lotItemId,
          purchasedQuantity: Number(lotQty),
          unit: target?.defaultUnit || 'PIECE',
          expiryDate: lotExpiry || undefined,
          storeName: lotStore || undefined,
          unitPrice: lotPrice ? Number(lotPrice) : undefined,
        }),
      });
      setLotItemId(null);
      setLotQty('1');
      setLotExpiry('');
      setLotStore('');
      setLotPrice('');
      setFeedback('Stock lot added');
      setTimeout(() => setFeedback(''), 2500);
      await load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleConsume = async (item: any, amount: number) => {
    if (!activeHousehold) return;
    setError('');
    try {
      await apiFetch(`/households/${activeHousehold.id}/inventory/items/${item.id}/consume`, {
        method: 'POST',
        body: JSON.stringify({ quantity: amount }),
      });
      setFeedback(`Consumed ${amount} ${item.defaultUnit} of ${item.name} (FIFO)`);
      setTimeout(() => setFeedback(''), 2500);
      await load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleDeleteItem = async (itemId: string) => {
    if (!activeHousehold || !confirm('Delete this product and all its stock lots?')) return;
    await apiFetch(`/households/${activeHousehold.id}/inventory/items/${itemId}`, { method: 'DELETE' });
    await load();
  };

  const categories = Array.from(new Set(items.map((i) => i.category)));

  return (
    <AppShell title="Pantry & Inventory">
      <div className="space-y-6">
        {feedback && <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 text-sm">{feedback}</div>}
        {error && <div className="p-3 rounded-xl bg-rose-50 text-rose-800 text-sm">{error}</div>}

        {/* Add Product */}
        <form onSubmit={handleCreateItem} className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm">
          <h2 className="font-bold text-slate-900 mb-3 text-sm">Add New Grocery Product</h2>
          <div className="grid sm:grid-cols-6 gap-3">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Product name"
              className="sm:col-span-2 rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Category"
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={preferredAisle}
              onChange={(e) => setPreferredAisle(e.target.value)}
              placeholder="Store aisle"
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <div className="flex gap-2">
              <select
                value={defaultUnit}
                onChange={(e) => setDefaultUnit(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-2 py-2 text-sm"
              >
                {UNITS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
              <input
                type="number"
                step="0.5"
                min="0"
                value={minStock}
                onChange={(e) => setMinStock(e.target.value)}
                title="Minimum stock threshold"
                className="w-20 rounded-xl border border-slate-200 px-2 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold px-4 py-2 hover:bg-emerald-700"
            >
              <Plus className="w-4 h-4" /> Add Product
            </button>
          </div>
        </form>

        {/* Search & Filter */}
        <div className="flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products, brands, or barcodes..."
              className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2.5 text-sm"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        {/* Add Lot Inline Form */}
        {lotItemId && (
          <form onSubmit={handleAddLot} className="bg-emerald-50/70 rounded-2xl p-5 border border-emerald-200">
            <h3 className="font-bold text-sm text-emerald-900 mb-3">
              Add Stock Lot for {items.find((i) => i.id === lotItemId)?.name}
            </h3>
            <div className="grid sm:grid-cols-5 gap-3">
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={lotQty}
                onChange={(e) => setLotQty(e.target.value)}
                placeholder="Quantity"
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              />
              <input
                type="date"
                value={lotExpiry}
                onChange={(e) => setLotExpiry(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={lotStore}
                onChange={(e) => setLotStore(e.target.value)}
                placeholder="Store (e.g. BigBasket)"
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              />
              <input
                type="number"
                step="0.01"
                min="0"
                value={lotPrice}
                onChange={(e) => setLotPrice(e.target.value)}
                placeholder="Price (INR)"
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              />
              <div className="flex gap-2">
                <button type="submit" className="flex-1 rounded-xl bg-emerald-600 text-white text-sm font-semibold py-2">
                  Save Lot
                </button>
                <button
                  type="button"
                  onClick={() => setLotItemId(null)}
                  className="px-3 rounded-xl bg-white border border-slate-200 text-sm"
                >
                  Cancel
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Inventory Cards */}
        <div className="grid md:grid-cols-2 gap-4">
          {items.map((item) => (
            <div key={item.id} className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-slate-900">{item.name}</h3>
                    {item.isLowStock && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-semibold">
                        Low Stock
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-500">
                    {item.category} · {item.preferredAisle} · Min: {item.minStock} {item.defaultUnit}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-bold text-emerald-700">
                    {item.totalAvailable} {item.defaultUnit}
                  </div>
                </div>
              </div>

              {/* Lots */}
              {item.inventoryLots?.length > 0 && (
                <div className="space-y-1.5 pt-2 border-t border-slate-100">
                  {item.inventoryLots
                    .filter((l: any) => l.availableQuantity > 0)
                    .map((lot: any) => (
                      <div key={lot.id} className="flex items-center justify-between text-xs bg-slate-50 px-3 py-1.5 rounded-lg">
                        <span>
                          <strong>{lot.availableQuantity}</strong> / {lot.purchasedQuantity} {lot.unit}
                          {lot.storeName ? ` · ${lot.storeName}` : ''}
                          {lot.unitPrice ? ` (${formatINR(lot.unitPrice)})` : ''}
                        </span>
                        <span className="text-slate-500">
                          {lot.expiryDate ? `Exp: ${new Date(lot.expiryDate).toLocaleDateString('en-IN')}` : 'No expiry'}
                        </span>
                      </div>
                    ))}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <div className="flex gap-2">
                  <button
                    onClick={() => setLotItemId(item.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-semibold hover:bg-emerald-100"
                  >
                    <PackagePlus className="w-3.5 h-3.5" /> Add Lot
                  </button>
                  <button
                    onClick={() => handleConsume(item, 1)}
                    disabled={item.totalAvailable < 1}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200 disabled:opacity-40"
                  >
                    <MinusCircle className="w-3.5 h-3.5" /> Consume 1 {item.defaultUnit}
                  </button>
                </div>
                <button
                  onClick={() => handleDeleteItem(item.id)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                  aria-label="Delete product"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
