import Link from 'next/link';
import { Leaf, ShoppingCart, Clock, TrendingUp, ScanBarcode, WifiOff, ArrowRight, CheckCircle2 } from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#f6f8f7] text-slate-900">
      <header className="max-w-6xl mx-auto px-6 py-5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-emerald-600 flex items-center justify-center text-white">
            <Leaf className="w-5 h-5" />
          </div>
          <span className="font-bold text-lg">FreshCart</span>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/login" className="px-4 py-2 text-sm font-medium text-slate-700 hover:text-slate-900">
            Log in
          </Link>
          <Link
            href="/register"
            className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 shadow-sm"
          >
            Get Started
          </Link>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 pt-12 pb-20">
        <div className="text-center max-w-3xl mx-auto">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-semibold mb-5">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Built for Families, Hostels & Small Cafés
          </span>
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900 mb-5">
            Smart Grocery Lists &amp; Pantry Inventory, Zero Waste.
          </h1>
          <p className="text-lg text-slate-600 mb-8">
            Track multi-lot expiry dates with FIFO consumption, generate shopping lists from recipes, scan barcodes, import receipts, and monitor INR price trends—even offline.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link
              href="/register"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 text-white font-semibold hover:bg-emerald-700 shadow-sm"
            >
              Create Free Household <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50"
            >
              Demo Sign In
            </Link>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-16">
          {[
            {
              icon: ShoppingCart,
              title: 'Aisle-Sorted Grocery Lists',
              desc: 'Organize multiple lists by store aisle, prevent duplicate suggestions, and share in real time with your household.',
            },
            {
              icon: Clock,
              title: 'FIFO Expiry & Low-Stock Alerts',
              desc: 'Track per-lot expiry dates, consume oldest stock first, and get daily 7 AM restock summaries.',
            },
            {
              icon: ScanBarcode,
              title: 'Barcode & Receipt OCR',
              desc: 'Scan EAN/UPC barcodes with your camera or upload receipts to review and import items directly into inventory.',
            },
            {
              icon: TrendingUp,
              title: 'INR Price History Tracker',
              desc: 'Compare your last 5 purchase prices across stores with trend indicators.',
            },
            {
              icon: WifiOff,
              title: 'Installable Offline PWA',
              desc: 'Check off items in supermarkets with poor signal; changes sync safely when you reconnect.',
            },
            {
              icon: Leaf,
              title: 'Recipe Missing-Item Engine',
              desc: 'Pick a recipe and automatically add only the ingredients your pantry is short on.',
            },
          ].map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-slate-900 mb-2">{f.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
