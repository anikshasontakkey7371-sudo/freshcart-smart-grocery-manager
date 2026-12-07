'use client';

import { useEffect, useRef, useState } from 'react';
import { Camera, Search, Plus, StopCircle } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useAuth } from '@/components/AuthProvider';
import { apiFetch, UNITS } from '@/lib/api';

export default function BarcodeScannerPage() {
  const { activeHousehold } = useAuth();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [scanning, setScanning] = useState(false);
  const [barcode, setBarcode] = useState('');
  const [result, setResult] = useState<any>(null);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const lookupCode = async (code: string) => {
    if (!activeHousehold || !code.trim()) return;
    setError('');
    try {
      const res = await apiFetch(`/households/${activeHousehold.id}/import/barcode/${encodeURIComponent(code.trim())}`);
      setResult(res);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const startCamera = async () => {
    setError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setScanning(true);

      const BarcodeDetectorCtor = (window as any).BarcodeDetector;
      if (BarcodeDetectorCtor) {
        const detector = new BarcodeDetectorCtor({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] });
        const interval = setInterval(async () => {
          if (!videoRef.current || !scanning) {
            clearInterval(interval);
            return;
          }
          try {
            const codes = await detector.detect(videoRef.current);
            if (codes.length > 0) {
              const detected = codes[0].rawValue;
              setBarcode(detected);
              stopCamera();
              clearInterval(interval);
              lookupCode(detected);
            }
          } catch {
            // ignore frame detection errors
          }
        }, 500);
      }
    } catch {
      setError('Camera access denied or unavailable. Use manual barcode entry below.');
    }
  };

  const stopCamera = () => {
    setScanning(false);
    if (videoRef.current?.srcObject) {
      const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
      tracks.forEach((t) => t.stop());
      videoRef.current.srcObject = null;
    }
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const addToPantry = async () => {
    if (!activeHousehold || !result?.product) return;
    const p = result.product;
    await apiFetch(`/households/${activeHousehold.id}/inventory/items`, {
      method: 'POST',
      body: JSON.stringify({
        name: p.name,
        brand: p.brand,
        category: p.category || 'Pantry',
        preferredAisle: p.preferredAisle || 'General',
        defaultUnit: UNITS.includes(p.defaultUnit) ? p.defaultUnit : 'PIECE',
        barcode: p.barcode,
      }),
    });
    setFeedback(`Added "${p.name}" to your Pantry!`);
    setTimeout(() => setFeedback(''), 3000);
  };

  return (
    <AppShell title="Barcode Scanner">
      <div className="max-w-2xl space-y-6">
        {feedback && <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 text-sm">{feedback}</div>}
        {error && <div className="p-3 rounded-xl bg-rose-50 text-rose-800 text-sm">{error}</div>}

        {/* Camera Scanner */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-900">Camera Scanner (EAN / UPC)</h2>
            {!scanning ? (
              <button
                onClick={startCamera}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
              >
                <Camera className="w-4 h-4" /> Start Camera
              </button>
            ) : (
              <button
                onClick={stopCamera}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-600 text-white text-sm font-semibold"
              >
                <StopCircle className="w-4 h-4" /> Stop Camera
              </button>
            )}
          </div>

          <video
            ref={videoRef}
            className={`w-full rounded-xl bg-slate-900 ${scanning ? 'h-64 object-cover' : 'hidden'}`}
            muted
            playsInline
          />

          <form
            onSubmit={(e) => {
              e.preventDefault();
              lookupCode(barcode);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={barcode}
              onChange={(e) => setBarcode(e.target.value)}
              placeholder="Enter barcode manually (e.g. 8901262010016)"
              className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold"
            >
              <Search className="w-4 h-4" /> Lookup
            </button>
          </form>
        </div>

        {result && (
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                Source: {result.source}
              </span>
              <span className="text-xs text-slate-500">Barcode: {result.product.barcode}</span>
            </div>
            <div className="text-lg font-bold text-slate-900">{result.product.name}</div>
            <div className="text-sm text-slate-600">
              Brand: {result.product.brand || 'Unknown'} · Category: {result.product.category} · Unit:{' '}
              {result.product.defaultUnit}
            </div>
            <button
              onClick={addToPantry}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
            >
              <Plus className="w-4 h-4" /> Add Product to Pantry
            </button>
          </div>
        )}
      </div>
    </AppShell>
  );
}
