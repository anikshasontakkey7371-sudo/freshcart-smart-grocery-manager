'use client';

import { useEffect, useState, useCallback } from 'react';
import { TrendingUp, TrendingDown, Minus, Plus } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useAuth } from '@/components/AuthProvider';
import { apiFetch, formatINR } from '@/lib/api';

export default function PriceTrackerPage() {
  const { activeHousehold } = useAuth();
  const [prices, setPrices] = useState<any[]>([]);
  const [items, setItems] = useState<any[]>([]);
  const [itemId, setItemId] = useState('');
  const [storeName, setStoreName] = useState('');
  const [price, setPrice] = useState('');
  const [feedback, setFeedback] = useState('');

  const load = useCallback(async () => {
    if (!activeHousehold) return;
    const [pr, inv] = await Promise.all([
      apiFetch(`/households/${activeHousehold.id}/prices`),
      apiFetch(`/households/${activeHousehold.id}/inventory`),
    ]);
    setPrices(pr);
    setItems(inv);
  }, [activeHousehold]);

  useEffect(() => {
    load();
  }, [load]);

  const handleRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeHousehold || !itemId) return;
    await apiFetch(`/households/${activeHousehold.id}/prices`, {
      method: 'POST',
      body: JSON.stringify({
        itemId,
        storeName,
        price: Number(price),
        currency: 'INR',
      }),
    });
    setStoreName('');
    setPrice('');
    setFeedback('Price recorded');
    setTimeout(() => setFeedback(''), 2500);
    await load();
  };

  return (
    <AppShell title="Price Tracker (INR)">
      <div className="space-y-6">
        {feedback && <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 text-sm">{feedback}</div>}

        <form onSubmit={handleRecord} className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm">
          <h2 className="font-bold text-sm text-slate-900 mb-3">Record Purchase Price</h2>
          <div className="grid sm:grid-cols-4 gap-3">
            <select
              required
              value={itemId}
              onChange={(e) => setItemId(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="">Select product...</option>
              {items.map((it) => (
                <option key={it.id} value={it.id}>
                  {it.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              placeholder="Store (e.g. DMart)"
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <input
              type="number"
              step="0.01"
              min="0"
              required
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="Price in INR"
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold px-4 py-2 hover:bg-emerald-700"
            >
              <Plus className="w-4 h-4" /> Record Price
            </button>
          </div>
        </form>

        <div className="grid md:grid-cols-2 gap-4">
          {prices.map((p) => {
            const maxPrice = Math.max(...p.history.map((h: any) => h.price), 1);
            return (
              <div key={p.itemId} className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-bold text-slate-900">{p.name}</h3>
                    <div className="text-xs text-slate-500">Latest: {p.latestStore}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-bold text-slate-900">{formatINR(p.latestPrice)}</div>
                    <div className="inline-flex items-center gap-1 text-xs font-semibold">
                      {p.trend === 'up' && <TrendingUp className="w-3.5 h-3.5 text-rose-600" />}
                      {p.trend === 'down' && <TrendingDown className="w-3.5 h-3.5 text-emerald-600" />}
                      {p.trend === 'stable' && <Minus className="w-3.5 h-3.5 text-slate-400" />}
                      <span
                        className={
                          p.trend === 'up' ? 'text-rose-600' : p.trend === 'down' ? 'text-emerald-600' : 'text-slate-500'
                        }
                      >
                        {p.changePercent !== 0 ? `${p.changePercent}%` : 'Stable'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Last 5 Prices Bar Visualization */}
                <div className="flex items-end gap-2 h-24 pt-2 border-t border-slate-100">
                  {p.history.map((h: any) => {
                    const heightPct = Math.max(15, Math.round((h.price / maxPrice) * 100));
                    return (
                      <div key={h.id} className="flex-1 flex flex-col items-center gap-1">
                        <span className="text-[10px] font-semibold text-slate-700">{formatINR(h.price)}</span>
                        <div className="w-full bg-emerald-100 rounded-t-md flex items-end h-12">
                          <div className="w-full bg-emerald-600 rounded-t-md" style={{ height: `${heightPct}%` }} />
                        </div>
                        <span className="text-[10px] text-slate-400 truncate max-w-full">{h.storeName}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
