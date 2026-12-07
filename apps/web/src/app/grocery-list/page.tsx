'use client';

import { useEffect, useState, useCallback } from 'react';
import { Plus, Trash2, Check, Sparkles, ShoppingBag } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useAuth } from '@/components/AuthProvider';
import { apiFetch, UNITS } from '@/lib/api';
import {
  cacheGroceryLists,
  getCachedGroceryLists,
  queuePendingAction,
} from '@/lib/offline-db';

export default function GroceryListPage() {
  const { activeHousehold, isOnline, syncPendingActions } = useAuth();
  const [lists, setLists] = useState<any[]>([]);
  const [selectedListId, setSelectedListId] = useState<string>('');
  const [items, setItems] = useState<any[]>([]);
  const [lowStock, setLowStock] = useState<any[]>([]);
  const [groupBy, setGroupBy] = useState<'aisle' | 'category'>('aisle');
  const [newListName, setNewListName] = useState('');

  const [entryMode, setEntryMode] = useState<'catalog' | 'custom'>('catalog');
  const [itemId, setItemId] = useState('');
  const [customName, setCustomName] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [unit, setUnit] = useState('PIECE');
  const [aisle, setAisle] = useState('General');
  const [category, setCategory] = useState('Pantry');
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    if (!activeHousehold) return;
    try {
      const [gl, inv, sug] = await Promise.all([
        apiFetch(`/households/${activeHousehold.id}/grocery-lists`),
        apiFetch(`/households/${activeHousehold.id}/inventory`),
        apiFetch(`/households/${activeHousehold.id}/suggestions`),
      ]);
      setLists(gl);
      setItems(inv);
      setLowStock(sug.lowStock || []);
      await cacheGroceryLists(activeHousehold.id, gl);
      if (gl.length > 0 && !gl.some((l: any) => l.id === selectedListId)) {
        setSelectedListId(gl[0].id);
      }
    } catch {
      const cached = await getCachedGroceryLists(activeHousehold.id);
      if (cached?.lists) {
        setLists(cached.lists);
        if (cached.lists.length > 0 && !selectedListId) {
          setSelectedListId(cached.lists[0].id);
        }
      }
    }
  }, [activeHousehold, selectedListId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const activeList = lists.find((l) => l.id === selectedListId) || lists[0];

  const handleCreateList = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeHousehold || !newListName.trim()) return;
    try {
      const created = await apiFetch(`/households/${activeHousehold.id}/grocery-lists`, {
        method: 'POST',
        body: JSON.stringify({ name: newListName.trim() }),
      });
      setNewListName('');
      setSelectedListId(created.id);
      await loadData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleAddEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeHousehold || !activeList) return;
    setError('');
    const payload =
      entryMode === 'catalog'
        ? { itemId, quantity: Number(quantity) }
        : { customName, quantity: Number(quantity), unit, aisle, category };

    if (!isOnline) {
      await queuePendingAction({
        householdId: activeHousehold.id,
        type: 'ADD_ENTRY',
        listId: activeList.id,
        payload,
      });
      setFeedback('Saved offline. Will sync when online.');
      return;
    }

    try {
      await apiFetch(`/households/${activeHousehold.id}/grocery-lists/${activeList.id}/entries`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setCustomName('');
      setQuantity('1');
      setFeedback('Item added to list');
      setTimeout(() => setFeedback(''), 2500);
      await loadData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const togglePurchased = async (entry: any) => {
    if (!activeHousehold || !activeList) return;
    const nextVal = !entry.isPurchased;

    // Optimistic UI + offline cache
    const updatedLists = lists.map((l) =>
      l.id === activeList.id
        ? {
            ...l,
            entries: l.entries.map((en: any) =>
              en.id === entry.id ? { ...en, isPurchased: nextVal } : en,
            ),
          }
        : l,
    );
    setLists(updatedLists);
    await cacheGroceryLists(activeHousehold.id, updatedLists);

    if (!isOnline) {
      await queuePendingAction({
        householdId: activeHousehold.id,
        type: 'TOGGLE_ENTRY',
        listId: activeList.id,
        entryId: entry.id,
        payload: { isPurchased: nextVal },
      });
      return;
    }

    try {
      await apiFetch(
        `/households/${activeHousehold.id}/grocery-lists/${activeList.id}/entries/${entry.id}`,
        { method: 'PATCH', body: JSON.stringify({ isPurchased: nextVal }) },
      );
      await syncPendingActions();
    } catch (err: any) {
      setError(err.message);
      await loadData();
    }
  };

  const updateQty = async (entry: any, newQty: number) => {
    if (!activeHousehold || !activeList || newQty <= 0) return;
    if (!isOnline) {
      await queuePendingAction({
        householdId: activeHousehold.id,
        type: 'UPDATE_QTY',
        listId: activeList.id,
        entryId: entry.id,
        payload: { quantity: newQty },
      });
      return;
    }
    await apiFetch(
      `/households/${activeHousehold.id}/grocery-lists/${activeList.id}/entries/${entry.id}`,
      { method: 'PATCH', body: JSON.stringify({ quantity: newQty }) },
    );
    await loadData();
  };

  const deleteEntry = async (entryId: string) => {
    if (!activeHousehold || !activeList) return;
    if (!isOnline) {
      await queuePendingAction({
        householdId: activeHousehold.id,
        type: 'DELETE_ENTRY',
        listId: activeList.id,
        entryId,
        payload: {},
      });
      return;
    }
    await apiFetch(
      `/households/${activeHousehold.id}/grocery-lists/${activeList.id}/entries/${entryId}`,
      { method: 'DELETE' },
    );
    await loadData();
  };

  const addLowStockSuggestions = async () => {
    if (!activeHousehold || !activeList || lowStock.length === 0) return;
    for (const s of lowStock) {
      await apiFetch(`/households/${activeHousehold.id}/grocery-lists/${activeList.id}/entries`, {
        method: 'POST',
        body: JSON.stringify({
          itemId: s.itemId,
          quantity: s.suggestedRestockQuantity,
          source: 'LOW_STOCK',
        }),
      });
    }
    setFeedback(`Added ${lowStock.length} low-stock suggestion(s)`);
    setTimeout(() => setFeedback(''), 3000);
    await loadData();
  };

  const entries = activeList?.entries || [];
  const remaining = entries.filter((e: any) => !e.isPurchased);
  const completed = entries.filter((e: any) => e.isPurchased);

  const groupedRemaining = remaining.reduce((acc: Record<string, any[]>, entry: any) => {
    const key = groupBy === 'aisle' ? entry.aisle || 'General' : entry.category || 'Pantry';
    if (!acc[key]) acc[key] = [];
    acc[key].push(entry);
    return acc;
  }, {});

  return (
    <AppShell title="Smart Grocery List">
      <div className="space-y-6">
        {feedback && <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 text-sm">{feedback}</div>}
        {error && <div className="p-3 rounded-xl bg-rose-50 text-rose-800 text-sm">{error}</div>}

        {/* List Selector & New List */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {lists.map((l) => (
              <button
                key={l.id}
                onClick={() => setSelectedListId(l.id)}
                className={`px-3.5 py-2 rounded-xl text-sm font-medium transition-colors ${
                  activeList?.id === l.id
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {l.name} ({l.entries?.filter((e: any) => !e.isPurchased).length || 0})
              </button>
            ))}
          </div>
          <form onSubmit={handleCreateList} className="flex gap-2">
            <input
              type="text"
              value={newListName}
              onChange={(e) => setNewListName(e.target.value)}
              placeholder="New list name..."
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <button type="submit" className="px-3.5 py-2 rounded-xl bg-slate-900 text-white text-sm font-medium hover:bg-slate-800">
              Create List
            </button>
          </form>
        </div>

        {activeList ? (
          <>
            {/* Add Item Form */}
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setEntryMode('catalog')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                      entryMode === 'catalog' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    From Pantry Catalog
                  </button>
                  <button
                    type="button"
                    onClick={() => setEntryMode('custom')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                      entryMode === 'custom' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    Custom Item
                  </button>
                </div>

                {lowStock.length > 0 && (
                  <button
                    type="button"
                    onClick={addLowStockSuggestions}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold hover:bg-amber-100"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Add {lowStock.length} Low-Stock Suggestion(s)
                  </button>
                )}
              </div>

              <form onSubmit={handleAddEntry} className="grid sm:grid-cols-5 gap-3">
                {entryMode === 'catalog' ? (
                  <select
                    required
                    value={itemId}
                    onChange={(e) => setItemId(e.target.value)}
                    className="sm:col-span-2 rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    <option value="">Select product...</option>
                    {items.map((it) => (
                      <option key={it.id} value={it.id}>
                        {it.name} ({it.defaultUnit})
                      </option>
                    ))}
                  </select>
                ) : (
                  <>
                    <input
                      type="text"
                      required
                      value={customName}
                      onChange={(e) => setCustomName(e.target.value)}
                      placeholder="Item name"
                      className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    />
                    <input
                      type="text"
                      value={aisle}
                      onChange={(e) => setAisle(e.target.value)}
                      placeholder="Store aisle"
                      className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    />
                  </>
                )}

                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />

                {entryMode === 'custom' ? (
                  <select
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    {UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="Category (optional)"
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                )}

                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold px-4 py-2 hover:bg-emerald-700"
                >
                  <Plus className="w-4 h-4" /> Add
                </button>
              </form>
            </div>

            {/* Group Controls */}
            <div className="flex items-center justify-between">
              <div className="text-sm text-slate-600">
                <span className="font-semibold text-slate-900">{remaining.length}</span> remaining ·{' '}
                <span className="font-semibold text-emerald-700">{completed.length}</span> purchased
              </div>
              <div className="flex items-center gap-2 text-sm">
                <span className="text-slate-500">Group by:</span>
                <button
                  onClick={() => setGroupBy('aisle')}
                  className={`px-3 py-1 rounded-lg font-medium ${
                    groupBy === 'aisle' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600'
                  }`}
                >
                  Store Aisle
                </button>
                <button
                  onClick={() => setGroupBy('category')}
                  className={`px-3 py-1 rounded-lg font-medium ${
                    groupBy === 'category' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600'
                  }`}
                >
                  Category
                </button>
              </div>
            </div>

            {/* Remaining Grouped Entries */}
            {Object.keys(groupedRemaining).length === 0 ? (
              <div className="bg-white rounded-2xl p-8 border border-slate-200/80 text-center text-slate-500">
                <ShoppingBag className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                No remaining items on this list.
              </div>
            ) : (
              <div className="grid md:grid-cols-2 gap-4">
                {Object.entries(groupedRemaining).map(([groupName, groupEntries]) => (
                  <div key={groupName} className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm">
                    <h3 className="font-bold text-sm uppercase tracking-wider text-emerald-700 mb-3">{groupName}</h3>
                    <div className="space-y-2.5">
                      {(groupEntries as any[]).map((entry) => (
                        <div key={entry.id} className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50">
                          <div className="flex items-center gap-3 min-w-0">
                            <button
                              onClick={() => togglePurchased(entry)}
                              aria-label="Mark purchased"
                              className="w-5 h-5 rounded-md border-2 border-emerald-500 flex items-center justify-center hover:bg-emerald-50 shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="font-medium text-sm text-slate-900 truncate">
                                {entry.item?.name || entry.customName}
                              </div>
                              <div className="text-xs text-slate-500 flex items-center gap-2">
                                <span>{entry.source}</span>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <input
                              type="number"
                              step="0.5"
                              min="0.1"
                              defaultValue={entry.quantity}
                              onBlur={(e) => {
                                const val = Number(e.target.value);
                                if (val > 0 && val !== entry.quantity) updateQty(entry, val);
                              }}
                              className="w-16 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-center"
                            />
                            <span className="text-xs font-medium text-slate-600">{entry.unit}</span>
                            <button
                              onClick={() => deleteEntry(entry.id)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                              aria-label="Delete item"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Completed Items */}
            {completed.length > 0 && (
              <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm">
                <h3 className="font-bold text-sm text-slate-500 mb-3">Purchased ({completed.length})</h3>
                <div className="space-y-2">
                  {completed.map((entry: any) => (
                    <div key={entry.id} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50/60 opacity-75">
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => togglePurchased(entry)}
                          className="w-5 h-5 rounded-md bg-emerald-600 text-white flex items-center justify-center"
                          aria-label="Uncheck item"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <span className="text-sm line-through text-slate-600">
                          {entry.item?.name || entry.customName} ({entry.quantity} {entry.unit})
                        </span>
                      </div>
                      <button onClick={() => deleteEntry(entry.id)} className="text-slate-400 hover:text-rose-600">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="bg-white rounded-2xl p-8 text-center text-slate-500 border border-slate-200/80">
            Create your first grocery list above to get started.
          </div>
        )}
      </div>
    </AppShell>
  );
}
