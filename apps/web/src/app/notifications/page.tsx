'use client';

import { useEffect, useState, useCallback } from 'react';
import { Bell, CheckCheck, RefreshCw } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useAuth } from '@/components/AuthProvider';
import { apiFetch } from '@/lib/api';

export default function NotificationsPage() {
  const { activeHousehold } = useAuth();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [feedback, setFeedback] = useState('');

  const load = useCallback(async () => {
    if (!activeHousehold) return;
    const data = await apiFetch(`/households/${activeHousehold.id}/notifications`);
    setNotifications(data);
  }, [activeHousehold]);

  useEffect(() => {
    load();
  }, [load]);

  const markRead = async (id: string) => {
    if (!activeHousehold) return;
    await apiFetch(`/households/${activeHousehold.id}/notifications/${id}/read`, { method: 'PATCH' });
    await load();
  };

  const markAllRead = async () => {
    if (!activeHousehold) return;
    await apiFetch(`/households/${activeHousehold.id}/notifications/read-all`, { method: 'POST' });
    await load();
  };

  const runCheckNow = async () => {
    if (!activeHousehold) return;
    const res = await apiFetch(`/households/${activeHousehold.id}/jobs/run-check`, { method: 'POST' });
    setFeedback(`Alert check complete: ${res.lowStockCount} low-stock, ${res.expiryCount} expiry alerts`);
    setTimeout(() => setFeedback(''), 3500);
    await load();
  };

  return (
    <AppShell title="Notifications">
      <div className="max-w-3xl space-y-5">
        {feedback && <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 text-sm">{feedback}</div>}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={runCheckNow}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
          >
            <RefreshCw className="w-4 h-4" /> Run Alert Check Now
          </button>
          <button
            onClick={markAllRead}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-sm font-medium hover:bg-slate-50"
          >
            <CheckCheck className="w-4 h-4" /> Mark All Read
          </button>
        </div>

        <div className="space-y-3">
          {notifications.length === 0 ? (
            <div className="bg-white rounded-2xl p-8 text-center text-slate-500 border border-slate-200/80">
              <Bell className="w-8 h-8 mx-auto mb-2 text-slate-300" />
              No notifications yet.
            </div>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                className={`p-4 rounded-2xl border flex items-start justify-between gap-4 ${
                  n.isRead ? 'bg-white border-slate-200/70 opacity-75' : 'bg-emerald-50/50 border-emerald-200'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                      {n.type}
                    </span>
                    <h3 className="font-semibold text-sm text-slate-900">{n.title}</h3>
                  </div>
                  <p className="text-sm text-slate-600 mt-1">{n.message}</p>
                  <div className="text-xs text-slate-400 mt-1">
                    {new Date(n.createdAt).toLocaleString('en-IN')}
                  </div>
                </div>
                {!n.isRead && (
                  <button
                    onClick={() => markRead(n.id)}
                    className="px-3 py-1 rounded-lg bg-white border border-slate-200 text-xs font-medium hover:bg-slate-50 shrink-0"
                  >
                    Mark Read
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </AppShell>
  );
}
