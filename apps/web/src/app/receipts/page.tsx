'use client';

import { useState } from 'react';
import { Upload, CheckCircle2, Trash2 } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useAuth } from '@/components/AuthProvider';
import { apiFetch, UNITS } from '@/lib/api';

export default function ReceiptImportPage() {
  const { activeHousehold } = useAuth();
  const [file, setFile] = useState<File | null>(null);
  const [storeName, setStoreName] = useState('');
  const [purchaseDate, setPurchaseDate] = useState('');
  const [items, setItems] = useState<any[]>([]);
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeHousehold || !file) return;
    setLoading(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await apiFetch(`/households/${activeHousehold.id}/import/receipt`, {
        method: 'POST',
        body: formData,
      });
      setStoreName(res.storeName || 'Fresh Mart');
      setPurchaseDate(res.purchaseDate || new Date().toISOString().split('T')[0]);
      setItems(res.items || []);
      setNote(res.note || '');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async () => {
    if (!activeHousehold || items.length === 0) return;
    setError('');
    try {
      const res = await apiFetch(`/households/${activeHousehold.id}/import/receipt/confirm`, {
        method: 'POST',
        body: JSON.stringify({ storeName, purchaseDate, items }),
      });
      setFeedback(`Imported ${res.importedCount} item(s) into Pantry & Price History!`);
      setItems([]);
      setFile(null);
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <AppShell title="Receipt Import">
      <div className="max-w-3xl space-y-6">
        {feedback && <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 text-sm">{feedback}</div>}
        {error && <div className="p-3 rounded-xl bg-rose-50 text-rose-800 text-sm">{error}</div>}

        <form onSubmit={handleUpload} className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-4">
          <h2 className="font-bold text-slate-900">Upload Grocery Receipt (JPG, PNG, WEBP, PDF ≤ 5MB)</h2>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,application/pdf"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="block w-full text-sm text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-emerald-50 file:text-emerald-700 file:font-semibold"
          />
          <button
            type="submit"
            disabled={!file || loading}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-40"
          >
            <Upload className="w-4 h-4" /> {loading ? 'Extracting...' : 'Extract Items via OCR'}
          </button>
        </form>

        {items.length > 0 && (
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold text-slate-900">Review &amp; Edit Extracted Items</h3>
              {note && <span className="text-xs text-amber-700 bg-amber-50 px-2.5 py-1 rounded-lg">{note}</span>}
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                placeholder="Store Name"
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                type="date"
                value={purchaseDate}
                onChange={(e) => setPurchaseDate(e.target.value)}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div className="space-y-2.5">
              {items.map((item, idx) => (
                <div key={idx} className="grid sm:grid-cols-5 gap-2 items-center p-2.5 rounded-xl bg-slate-50">
                  <input
                    type="text"
                    value={item.name}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx].name = e.target.value;
                      setItems(next);
                    }}
                    className="sm:col-span-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm"
                  />
                  <input
                    type="number"
                    step="0.1"
                    value={item.quantity}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx].quantity = Number(e.target.value);
                      setItems(next);
                    }}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm"
                  />
                  <select
                    value={item.unit}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx].unit = e.target.value;
                      setItems(next);
                    }}
                    className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm"
                  >
                    {UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      step="0.5"
                      value={item.price}
                      onChange={(e) => {
                        const next = [...items];
                        next[idx].price = Number(e.target.value);
                        setItems(next);
                      }}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setItems(items.filter((_, i) => i !== idx))}
                      className="p-1.5 text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <button
              onClick={handleConfirm}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
            >
              <CheckCircle2 className="w-4 h-4" /> Confirm &amp; Import to Pantry
            </button>
          </div>
        )}
      </div>
    </AppShell>
  );
}
