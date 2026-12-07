'use client';

import { useEffect, useState, useCallback } from 'react';
import { Users, UserPlus, Trash2, KeyRound } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useAuth } from '@/components/AuthProvider';
import { apiFetch } from '@/lib/api';

export default function HouseholdPage() {
  const { activeHousehold, refreshHouseholds, setActiveHouseholdId } = useAuth();
  const [details, setDetails] = useState<any>(null);
  const [newName, setNewName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [acceptToken, setAcceptToken] = useState('');
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!activeHousehold) return;
    const data = await apiFetch(`/households/${activeHousehold.id}`);
    setDetails(data);
  }, [activeHousehold]);

  useEffect(() => {
    load();
  }, [load]);

  const createHousehold = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const created = await apiFetch('/households', {
        method: 'POST',
        body: JSON.stringify({ name: newName, currency: 'INR', timezone: 'Asia/Kolkata' }),
      });
      setNewName('');
      await refreshHouseholds();
      setActiveHouseholdId(created.id);
      setFeedback(`Created household "${created.name}"`);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const inviteMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeHousehold) return;
    setError('');
    try {
      const inv = await apiFetch(`/households/${activeHousehold.id}/invites`, {
        method: 'POST',
        body: JSON.stringify({ email: inviteEmail, role: 'MEMBER' }),
      });
      setInviteEmail('');
      setFeedback(`Invite created! Token: ${inv.token}`);
      await load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleAcceptInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const res = await apiFetch(`/households/invites/${encodeURIComponent(acceptToken)}/accept`, {
        method: 'POST',
      });
      setAcceptToken('');
      await refreshHouseholds();
      setActiveHouseholdId(res.householdId);
      setFeedback('Joined household!');
    } catch (err: any) {
      setError(err.message);
    }
  };

  const removeMember = async (memberId: string) => {
    if (!activeHousehold) return;
    try {
      await apiFetch(`/households/${activeHousehold.id}/members/${memberId}`, { method: 'DELETE' });
      await load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <AppShell title="Household Management">
      <div className="max-w-3xl space-y-6">
        {feedback && <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 text-sm break-all">{feedback}</div>}
        {error && <div className="p-3 rounded-xl bg-rose-50 text-rose-800 text-sm">{error}</div>}

        <div className="grid sm:grid-cols-2 gap-4">
          <form onSubmit={createHousehold} className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-3">
            <h2 className="font-bold text-sm text-slate-900">Create New Household</h2>
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Hostel Block B"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <button type="submit" className="w-full py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold">
              Create Household
            </button>
          </form>

          <form onSubmit={handleAcceptInvite} className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-3">
            <h2 className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
              <KeyRound className="w-4 h-4 text-emerald-600" /> Accept Invite Token
            </h2>
            <input
              type="text"
              required
              value={acceptToken}
              onChange={(e) => setAcceptToken(e.target.value)}
              placeholder="Paste invite token"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <button type="submit" className="w-full py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold">
              Join Household
            </button>
          </form>
        </div>

        {details && (
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-bold text-lg text-slate-900 flex items-center gap-2">
                  <Users className="w-5 h-5 text-emerald-600" /> {details.name}
                </h2>
                <p className="text-xs text-slate-500">
                  Currency: {details.currency} · Timezone: {details.timezone}
                </p>
              </div>
            </div>

            {activeHousehold?.role === 'OWNER' && (
              <form onSubmit={inviteMember} className="flex gap-2">
                <input
                  type="email"
                  required
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="Invite member by email..."
                  className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold"
                >
                  <UserPlus className="w-4 h-4" /> Invite
                </button>
              </form>
            )}

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Members</h3>
              <div className="space-y-2">
                {details.members?.map((m: any) => (
                  <div key={m.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50">
                    <div>
                      <div className="font-semibold text-sm text-slate-900">{m.user.name}</div>
                      <div className="text-xs text-slate-500">{m.user.email}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                        {m.role}
                      </span>
                      {activeHousehold?.role === 'OWNER' && m.role !== 'OWNER' && (
                        <button
                          onClick={() => removeMember(m.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
