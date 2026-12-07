'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { apiFetch } from '@/lib/api';
import { getPendingActions, removePendingAction } from '@/lib/offline-db';

interface User {
  id: string;
  email: string;
  name: string;
  timezone?: string;
}

interface Household {
  id: string;
  name: string;
  currency: string;
  timezone: string;
  role: 'OWNER' | 'MEMBER';
}

interface AuthContextValue {
  user: User | null;
  households: Household[];
  activeHousehold: Household | null;
  setActiveHouseholdId: (id: string) => void;
  loading: boolean;
  isOnline: boolean;
  pendingCount: number;
  syncNotice: string | null;
  refreshHouseholds: () => Promise<void>;
  syncPendingActions: () => Promise<void>;
  logout: () => void;
  setAuth: (token: string, user: User) => Promise<void>;
  canInstallPwa: boolean;
  installPwa: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [households, setHouseholds] = useState<Household[]>([]);
  const [activeHouseholdId, setActiveHouseholdIdState] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [isOnline, setIsOnline] = useState(true);
  const [pendingCount, setPendingCount] = useState(0);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  const refreshPendingCount = useCallback(async () => {
    try {
      const actions = await getPendingActions();
      setPendingCount(actions.length);
    } catch {
      // ignore SSR / indexeddb errors
    }
  }, []);

  const refreshHouseholds = useCallback(async () => {
    try {
      const list = await apiFetch<Household[]>('/households');
      setHouseholds(list);
      const savedId = localStorage.getItem('sg_household_id');
      if (savedId && list.some((h) => h.id === savedId)) {
        setActiveHouseholdIdState(savedId);
      } else if (list.length > 0) {
        setActiveHouseholdIdState(list[0].id);
        localStorage.setItem('sg_household_id', list[0].id);
      } else {
        setActiveHouseholdIdState(null);
      }
    } catch {
      // keep existing state when offline
    }
  }, []);

  const syncPendingActions = useCallback(async () => {
    if (!navigator.onLine) return;
    const actions = await getPendingActions();
    if (actions.length === 0) return;

    let synced = 0;
    let skippedConflicts = 0;

    for (const action of actions) {
      try {
        const serverLists = await apiFetch<any[]>(`/households/${action.householdId}/grocery-lists`);
        const targetList = serverLists.find((l) => l.id === action.listId);
        if (!targetList) {
          await removePendingAction(action.id);
          continue;
        }

        if (action.entryId) {
          const serverEntry = targetList.entries.find((e: any) => e.id === action.entryId);
          if (serverEntry && new Date(serverEntry.updatedAt) > new Date(action.clientUpdatedAt)) {
            skippedConflicts++;
            await removePendingAction(action.id);
            continue;
          }
        }

        if (action.type === 'ADD_ENTRY') {
          await apiFetch(`/households/${action.householdId}/grocery-lists/${action.listId}/entries`, {
            method: 'POST',
            body: JSON.stringify(action.payload),
          });
        } else if (action.type === 'TOGGLE_ENTRY' || action.type === 'UPDATE_QTY') {
          await apiFetch(
            `/households/${action.householdId}/grocery-lists/${action.listId}/entries/${action.entryId}`,
            {
              method: 'PATCH',
              body: JSON.stringify(action.payload),
            },
          );
        } else if (action.type === 'DELETE_ENTRY') {
          await apiFetch(
            `/households/${action.householdId}/grocery-lists/${action.listId}/entries/${action.entryId}`,
            { method: 'DELETE' },
          );
        }

        await removePendingAction(action.id);
        synced++;
      } catch {
        // leave in queue for next retry
      }
    }

    await refreshPendingCount();
    if (synced > 0 || skippedConflicts > 0) {
      setSyncNotice(
        `Synced ${synced} offline change(s)${skippedConflicts > 0 ? `, skipped ${skippedConflicts} conflict(s) where newer server data existed` : ''}.`,
      );
      setTimeout(() => setSyncNotice(null), 6000);
    }
  }, [refreshPendingCount]);

  useEffect(() => {
    setIsOnline(navigator.onLine);
    const onOnline = () => {
      setIsOnline(true);
      syncPendingActions();
    };
    const onOffline = () => setIsOnline(false);

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    const onBeforeInstall = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }

    const init = async () => {
      const token = localStorage.getItem('sg_token');
      if (token) {
        try {
          const res = await apiFetch<{ user: User }>('/auth/me');
          setUser(res.user);
          await refreshHouseholds();
        } catch {
          localStorage.removeItem('sg_token');
        }
      }
      await refreshPendingCount();
      setLoading(false);
    };
    init();

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
    };
  }, [refreshHouseholds, refreshPendingCount, syncPendingActions]);

  const setActiveHouseholdId = (id: string) => {
    setActiveHouseholdIdState(id);
    localStorage.setItem('sg_household_id', id);
  };

  const setAuth = async (token: string, newUser: User) => {
    localStorage.setItem('sg_token', token);
    setUser(newUser);
    await refreshHouseholds();
  };

  const logout = () => {
    localStorage.removeItem('sg_token');
    localStorage.removeItem('sg_household_id');
    setUser(null);
    setHouseholds([]);
    setActiveHouseholdIdState(null);
  };

  const installPwa = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
  };

  const activeHousehold = households.find((h) => h.id === activeHouseholdId) || null;

  return (
    <AuthContext.Provider
      value={{
        user,
        households,
        activeHousehold,
        setActiveHouseholdId,
        loading,
        isOnline,
        pendingCount,
        syncNotice,
        refreshHouseholds,
        syncPendingActions,
        logout,
        setAuth,
        canInstallPwa: Boolean(deferredPrompt),
        installPwa,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
