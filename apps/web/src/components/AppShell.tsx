'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Clock,
  ChefHat,
  ScanBarcode,
  Receipt,
  TrendingUp,
  Bell,
  Users,
  Settings,
  LogOut,
  WifiOff,
  RefreshCw,
  Download,
  Menu,
  X,
  Leaf,
} from 'lucide-react';
import { useAuth } from './AuthProvider';

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/grocery-list', label: 'Grocery List', icon: ShoppingCart },
  { href: '/inventory', label: 'Pantry', icon: Package },
  { href: '/expiry', label: 'Expiry Tracker', icon: Clock },
  { href: '/recipes', label: 'Recipes', icon: ChefHat },
  { href: '/scanner', label: 'Barcode', icon: ScanBarcode },
  { href: '/receipts', label: 'Receipts', icon: Receipt },
  { href: '/prices', label: 'Price Tracker', icon: TrendingUp },
  { href: '/notifications', label: 'Notifications', icon: Bell },
  { href: '/household', label: 'Household', icon: Users },
  { href: '/settings', label: 'Settings', icon: Settings },
];

export function AppShell({ title, children }: { title: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    user,
    households,
    activeHousehold,
    setActiveHouseholdId,
    loading,
    isOnline,
    pendingCount,
    syncNotice,
    syncPendingActions,
    logout,
    canInstallPwa,
    installPwa,
  } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f6f8f7]">
        <div className="animate-pulse text-emerald-700 font-medium">Loading FreshCart...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#f6f8f7] p-6 text-center">
        <Leaf className="w-10 h-10 text-emerald-600 mb-3" />
        <h2 className="text-xl font-semibold text-slate-900 mb-2">Sign in to continue</h2>
        <p className="text-slate-600 mb-4 text-sm">Access your household pantry, smart grocery lists, and expiry alerts.</p>
        <div className="flex gap-3">
          <Link href="/login" className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-medium hover:bg-emerald-700">
            Log in
          </Link>
          <Link href="/register" className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 font-medium hover:bg-slate-50">
            Register
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f6f8f7] text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 bg-white border-r border-slate-200/80 p-4 sticky top-0 h-screen">
        <Link href="/dashboard" className="flex items-center gap-2.5 px-2 py-2 mb-4">
          <div className="w-9 h-9 rounded-xl bg-emerald-600 flex items-center justify-center text-white shadow-sm">
            <Leaf className="w-5 h-5" />
          </div>
          <div>
            <div className="font-bold text-slate-900 leading-tight">FreshCart</div>
            <div className="text-xs text-slate-500">Smart Pantry & Lists</div>
          </div>
        </Link>

        {households.length > 0 && (
          <div className="mb-4 px-1">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block mb-1">
              Household
            </label>
            <select
              value={activeHousehold?.id || ''}
              onChange={(e) => setActiveHouseholdId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              {households.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <nav className="flex-1 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  active
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? 'text-emerald-600' : 'text-slate-400'}`} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="pt-3 border-t border-slate-100 space-y-2">
          {canInstallPwa && (
            <button
              onClick={installPwa}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
            >
              <Download className="w-4 h-4" />
              Install App
            </button>
          )}
          <div className="flex items-center justify-between px-2 py-1">
            <div className="truncate">
              <div className="text-sm font-medium text-slate-800 truncate">{user.name}</div>
              <div className="text-xs text-slate-500 truncate">{user.email}</div>
            </div>
            <button
              onClick={() => {
                logout();
                router.push('/login');
              }}
              title="Log out"
              className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 lg:pb-0">
        <header className="bg-white/90 backdrop-blur border-b border-slate-200/80 sticky top-0 z-20 px-4 lg:px-8 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-600"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <h1 className="text-lg lg:text-xl font-bold text-slate-900">{title}</h1>
          </div>

          <div className="flex items-center gap-2">
            {!isOnline && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
                <WifiOff className="w-3.5 h-3.5" />
                Offline Mode
              </span>
            )}
            {pendingCount > 0 && (
              <button
                onClick={syncPendingActions}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Sync ({pendingCount})
              </button>
            )}
          </div>
        </header>

        {syncNotice && (
          <div className="mx-4 lg:mx-8 mt-4 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
            {syncNotice}
          </div>
        )}

        {mobileMenuOpen && (
          <div className="lg:hidden bg-white border-b border-slate-200 px-4 py-3 space-y-1">
            {households.length > 0 && (
              <select
                value={activeHousehold?.id || ''}
                onChange={(e) => setActiveHouseholdId(e.target.value)}
                className="w-full mb-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium"
              >
                {households.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name}
                  </option>
                ))}
              </select>
            )}
            <div className="grid grid-cols-2 gap-1.5">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium ${
                      active ? 'bg-emerald-50 text-emerald-700' : 'text-slate-600'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        <main className="flex-1 p-4 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 flex justify-around py-2 z-20">
        {[NAV_ITEMS[0], NAV_ITEMS[1], NAV_ITEMS[2], NAV_ITEMS[3], NAV_ITEMS[8]].map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-0.5 text-[11px] font-medium ${
                active ? 'text-emerald-600' : 'text-slate-500'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.label.split(' ')[0]}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
