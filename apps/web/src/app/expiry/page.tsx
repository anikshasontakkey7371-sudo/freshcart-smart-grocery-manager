'use client';

import { useEffect, useState, useCallback } from 'react';
import { Clock, AlertOctagon, CheckCircle2 } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useAuth } from '@/components/AuthProvider';
import { apiFetch } from '@/lib/api';

export default function ExpiryTrackerPage() {
  const { activeHousehold } = useAuth();
  const [data, setData] = useState<any>(null);
  const [feedback, setFeedback] = useState('');

  const load = useCallback(async () => {
    if (!activeHousehold) return;
    const res = await apiFetch(`/households/${activeHousehold.id}/suggestions`);
    setData(res);
  }, [activeHousehold]);

  useEffect(() => {
    load();
  }, [load]);

  const consumeAll = async (lot: any) => {
    if (!activeHousehold) return;
    await apiFetch(`/households/${activeHousehold.id}/inventory/items/${lot.itemId}/consume`, {
      method: 'POST',
      body: JSON.stringify({ quantity: lot.availableQuantity }),
    });
    setFeedback(`Marked ${lot.availableQuantity} ${lot.unit} of ${lot.name} as consumed`);
    setTimeout(() => setFeedback(''), 2500);
    await load();
  };

  return (
    <AppShell title="Expiry Tracker">
      <div className="space-y-6">
        {feedback && <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 text-sm">{feedback}</div>}

        {/* Expired */}
        <div className="bg-white rounded-2xl p-6 border border-rose-200/80 shadow-sm">
          <h2 className="font-bold text-rose-700 flex items-center gap-2 mb-4">
            <AlertOctagon className="w-5 h-5" /> Expired Products ({data?.expired?.length || 0})
          </h2>
          {data?.expired?.length ? (
            <div className="space-y-3">
              {data.expired.map((lot: any) => (
                <div key={lot.lotId} className="flex items-center justify-between p-3.5 rounded-xl bg-rose-50 border border-rose-100">
                  <div>
                    <div className="font-semibold text-slate-900">{lot.name}</div>
                    <div className="text-xs text-rose-700">
                      {lot.availableQuantity} {lot.unit} · Expired {lot.daysOverdue} day(s) ago
                    </div>
                  </div>
                  <button
                    onClick={() => consumeAll(lot)}
                    className="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700"
                  >
                    Discard / Clear
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500">No expired products in your pantry.</p>
          )}
        </div>

        {/* Expiring Soon */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm">
          <h2 className="font-bold text-amber-700 flex items-center gap-2 mb-4">
            <Clock className="w-5 h-5" /> Expiring Within 5 Days ({data?.expiringSoon?.length || 0})
          </h2>
          {data?.expiringSoon?.length ? (
            <div className="space-y-3">
              {data.expiringSoon.map((lot: any) => (
                <div key={lot.lotId} className="flex items-center justify-between p-3.5 rounded-xl bg-amber-50/70 border border-amber-100">
                  <div>
                    <div className="font-semibold text-slate-900">{lot.name}</div>
                    <div className="text-xs text-amber-800">{lot.recommendation}</div>
                  </div>
                  <button
                    onClick={() => consumeAll(lot)}
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                  >
                    Mark Consumed
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-center gap-2 text-sm text-emerald-700">
              <CheckCircle2 className="w-4 h-4" /> Nothing expiring in the next 5 days.
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
