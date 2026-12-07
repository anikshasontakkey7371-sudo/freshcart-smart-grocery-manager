'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Package, AlertTriangle, Clock, ShoppingCart, TrendingUp, Plus, ArrowRight } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useAuth } from '@/components/AuthProvider';
import { apiFetch, formatINR } from '@/lib/api';

export default function DashboardPage() {
  const { activeHousehold } = useAuth();
  const [inventory, setInventory] = useState<any[]>([]);
  const [suggestions, setSuggestions] = useState<any>(null);
  const [lists, setLists] = useState<any[]>([]);
  const [prices, setPrices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!activeHousehold) {
      setLoading(false);
      return;
    }
    const load = async () => {
      setLoading(true);
      try {
        const [inv, sug, gl, pr] = await Promise.all([
          apiFetch(`/households/${activeHousehold.id}/inventory`),
          apiFetch(`/households/${activeHousehold.id}/suggestions`),
          apiFetch(`/households/${activeHousehold.id}/grocery-lists`),
          apiFetch(`/households/${activeHousehold.id}/prices`),
        ]);
        setInventory(inv);
        setSuggestions(sug);
        setLists(gl);
        setPrices(pr);
      } catch {
        // handled gracefully
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [activeHousehold]);

  if (!activeHousehold) {
    return (
      <AppShell title="Dashboard">
        <div className="bg-white rounded-2xl p-8 border border-slate-200/80 text-center max-w-lg mx-auto mt-8">
          <h2 className="text-lg font-bold mb-2">Create or join a household</h2>
          <p className="text-sm text-slate-600 mb-4">You need an active household to manage inventory and grocery lists.</p>
          <Link href="/household" className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 text-white font-medium">
            <Plus className="w-4 h-4" /> Set Up Household
          </Link>
        </div>
      </AppShell>
    );
  }

  const allEntries = lists.flatMap((l) => l.entries || []);
  const purchasedCount = allEntries.filter((e) => e.isPurchased).length;
  const completionPct = allEntries.length > 0 ? Math.round((purchasedCount / allEntries.length) * 100) : 0;

  return (
    <AppShell title="Dashboard">
      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-2xl bg-white animate-pulse border border-slate-200/60" />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          {/* KPI Cards */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-sm mb-2">
                <span>Inventory Products</span>
                <Package className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-bold text-slate-900">{inventory.length}</div>
              <Link href="/inventory" className="text-xs text-emerald-600 font-medium hover:underline mt-1 inline-block">
                View pantry →
              </Link>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-sm mb-2">
                <span>Items Running Low</span>
                <AlertTriangle className="w-4 h-4 text-amber-500" />
              </div>
              <div className="text-2xl font-bold text-slate-900">{suggestions?.lowStock?.length || 0}</div>
              <Link href="/grocery-list" className="text-xs text-emerald-600 font-medium hover:underline mt-1 inline-block">
                Restock now →
              </Link>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-sm mb-2">
                <span>Expiring Soon</span>
                <Clock className="w-4 h-4 text-rose-500" />
              </div>
              <div className="text-2xl font-bold text-slate-900">
                {(suggestions?.expiringSoon?.length || 0) + (suggestions?.expired?.length || 0)}
              </div>
              <Link href="/expiry" className="text-xs text-emerald-600 font-medium hover:underline mt-1 inline-block">
                Check expiry tracker →
              </Link>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-sm mb-2">
                <span>Grocery Completion</span>
                <ShoppingCart className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-bold text-slate-900">{completionPct}%</div>
              <div className="w-full h-1.5 bg-slate-100 rounded-full mt-2 overflow-hidden">
                <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${completionPct}%` }} />
              </div>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            {/* Smart Restock Suggestions */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-bold text-slate-900">Smart Restock Suggestions</h2>
                <Link href="/grocery-list" className="text-xs font-semibold text-emerald-600 flex items-center gap-1">
                  Open List <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              {suggestions?.lowStock?.length ? (
                <div className="space-y-3">
                  {suggestions.lowStock.slice(0, 5).map((s: any) => (
                    <div key={s.itemId} className="flex items-center justify-between p-3 rounded-xl bg-amber-50/60 border border-amber-100">
                      <div>
                        <div className="font-semibold text-sm text-slate-900">{s.name}</div>
                        <div className="text-xs text-slate-600">
                          Available: {s.availableQuantity} {s.unit} (Min: {s.minStock} {s.unit})
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-white border border-amber-200 text-xs font-semibold text-amber-800">
                        +{s.suggestedRestockQuantity} {s.unit}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-500">All pantry items are well stocked.</p>
              )}
            </div>

            {/* Price Insights */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-bold text-slate-900 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-emerald-600" /> Price Insights (INR)
                </h2>
                <Link href="/prices" className="text-xs font-semibold text-emerald-600 flex items-center gap-1">
                  All Prices <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              {prices.length ? (
                <div className="space-y-3">
                  {prices.slice(0, 5).map((p: any) => (
                    <div key={p.itemId} className="flex items-center justify-between p-3 rounded-xl bg-slate-50">
                      <div>
                        <div className="font-semibold text-sm text-slate-900">{p.name}</div>
                        <div className="text-xs text-slate-500">{p.latestStore}</div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-sm text-slate-900">{formatINR(p.latestPrice)}</div>
                        <div
                          className={`text-xs font-medium ${
                            p.trend === 'up' ? 'text-rose-600' : p.trend === 'down' ? 'text-emerald-600' : 'text-slate-500'
                          }`}
                        >
                          {p.trend === 'up' ? `▲ +${p.changePercent}%` : p.trend === 'down' ? `▼ ${p.changePercent}%` : '• Stable'}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-500">No price history recorded yet.</p>
              )}
            </div>
          </div>

          {/* Recent Inventory */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-slate-900">Recent Pantry Activity</h2>
              <Link href="/inventory" className="text-xs font-semibold text-emerald-600">
                Manage Inventory →
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-slate-500 border-b border-slate-100">
                  <tr>
                    <th className="py-2 pr-4">Product</th>
                    <th className="py-2 pr-4">Category</th>
                    <th className="py-2 pr-4">Available</th>
                    <th className="py-2">Next Expiry</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {inventory.slice(0, 6).map((item) => (
                    <tr key={item.id}>
                      <td className="py-2.5 pr-4 font-medium text-slate-900">{item.name}</td>
                      <td className="py-2.5 pr-4 text-slate-600">{item.category}</td>
                      <td className="py-2.5 pr-4">
                        <span className={item.isLowStock ? 'text-amber-700 font-semibold' : 'text-slate-800'}>
                          {item.totalAvailable} {item.defaultUnit}
                        </span>
                      </td>
                      <td className="py-2.5 text-slate-500">
                        {item.nextExpiry ? new Date(item.nextExpiry).toLocaleDateString('en-IN') : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
