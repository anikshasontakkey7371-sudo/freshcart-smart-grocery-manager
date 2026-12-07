'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Save, LogOut } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useAuth } from '@/components/AuthProvider';
import { apiFetch } from '@/lib/api';

export default function SettingsPage() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [timezone, setTimezone] = useState(user?.timezone || 'Asia/Kolkata');
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    apiFetch('/users/profile')
      .then((p) => {
        setName(p.name);
        setTimezone(p.timezone || 'Asia/Kolkata');
      })
      .catch(() => {});
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/users/profile', {
      method: 'PATCH',
      body: JSON.stringify({ name, timezone }),
    });
    setFeedback('Profile settings saved');
    setTimeout(() => setFeedback(''), 2500);
  };

  return (
    <AppShell title="User Settings">
      <div className="max-w-xl space-y-6">
        {feedback && <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 text-sm">{feedback}</div>}

        <form onSubmit={handleSave} className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
            <input
              type="email"
              disabled
              value={user?.email || ''}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Timezone</label>
            <input
              type="text"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
          >
            <Save className="w-4 h-4" /> Save Changes
          </button>
        </form>

        <button
          onClick={() => {
            logout();
            router.push('/login');
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-50 text-rose-700 text-sm font-semibold hover:bg-rose-100"
        >
          <LogOut className="w-4 h-4" /> Sign Out
        </button>
      </div>
    </AppShell>
  );
}
