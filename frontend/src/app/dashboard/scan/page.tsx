'use client';
import { useState, useRef, useEffect } from 'react';
import { Html5QrcodeScanner, Html5QrcodeScanType } from 'html5-qrcode';
import { ScanLine, Keyboard, X, CheckCircle } from 'lucide-react';
import { api } from '@/lib/api';
import { Device } from '@/types';
import { cn, STATUS_COLORS, CONDITION_COLORS } from '@/lib/utils';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';

export default function ScanPage() {
  const [mode, setMode] = useState<'camera' | 'manual'>('camera');
  const [manualInput, setManualInput] = useState('');
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState<Device | null>(null);
  const [notFound, setNotFound] = useState(false);
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);
  const router = useRouter();

  const lookupDevice = async (value: string) => {
    setNotFound(false);
    setResult(null);
    const q = value.trim();
    if (!q) return;
    try {
      const res = await api.get(`/devices/${q}`);
      setResult(res.data);
    } catch {
      // Try search by IMEI
      try {
        const res = await api.get(`/devices?imei=${q}&page_size=1`);
        if (res.data.items.length > 0) {
          setResult(res.data.items[0]);
        } else {
          setNotFound(true);
        }
      } catch {
        setNotFound(true);
      }
    }
  };

  useEffect(() => {
    if (mode !== 'camera') return;
    const scanner = new Html5QrcodeScanner(
      'qr-reader',
      {
        fps: 10,
        qrbox: { width: 250, height: 250 },
        supportedScanTypes: [Html5QrcodeScanType.SCAN_TYPE_CAMERA],
      },
      false
    );
    scanner.render(
      (decodedText) => {
        scanner.clear();
        // Extract inventory ID from URL or use as-is
        const match = decodedText.match(/\/devices\/([A-Z0-9\-]+)/);
        lookupDevice(match ? match[1] : decodedText);
      },
      (err) => {}
    );
    scannerRef.current = scanner;
    return () => {
      scanner.clear().catch(() => {});
    };
  }, [mode]);

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Scan Device</h1>
        <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
          Scan QR/barcode or enter IMEI / inventory ID
        </p>
      </div>

      {/* Mode toggle */}
      <div className="flex bg-slate-100 dark:bg-slate-800 rounded-xl p-1 gap-1">
        <button
          onClick={() => setMode('camera')}
          className={cn(
            'flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition',
            mode === 'camera'
              ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          )}
        >
          <ScanLine className="w-4 h-4" />
          Camera Scan
        </button>
        <button
          onClick={() => setMode('manual')}
          className={cn(
            'flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition',
            mode === 'manual'
              ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          )}
        >
          <Keyboard className="w-4 h-4" />
          Manual Entry
        </button>
      </div>

      {/* Camera scanner */}
      {mode === 'camera' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          <div id="qr-reader" className="w-full" />
        </div>
      )}

      {/* Manual input */}
      {mode === 'manual' && (
        <form
          onSubmit={e => { e.preventDefault(); lookupDevice(manualInput); }}
          className="flex gap-2"
        >
          <input
            value={manualInput}
            onChange={e => setManualInput(e.target.value)}
            placeholder="Scan barcode, enter IMEI or Inventory ID..."
            autoFocus
            className="flex-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500 placeholder-slate-400"
          />
          <button
            type="submit"
            className="px-5 py-3 bg-brand-500 hover:bg-brand-600 text-white rounded-xl font-medium transition"
          >
            Lookup
          </button>
        </form>
      )}

      {/* Result */}
      {notFound && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-2xl p-5 text-center">
          <X className="w-8 h-8 text-red-500 mx-auto mb-2" />
          <p className="font-medium text-red-700 dark:text-red-400">Device not found</p>
          <p className="text-sm text-red-500 mt-1">No device matched that scan</p>
        </div>
      )}

      {result && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-green-500" />
            <span className="font-semibold text-slate-900 dark:text-white">Device Found</span>
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-slate-400 text-xs">Inventory ID</p>
              <p className="font-mono font-bold text-slate-900 dark:text-white">{result.inventory_id}</p>
            </div>
            <div>
              <p className="text-slate-400 text-xs">Status</p>
              <span className={cn('px-2 py-0.5 rounded-full text-xs font-medium capitalize', STATUS_COLORS[result.status])}>
                {result.status}
              </span>
            </div>
            <div>
              <p className="text-slate-400 text-xs">Device</p>
              <p className="font-medium text-slate-900 dark:text-white">{result.brand} {result.model}</p>
            </div>
            <div>
              <p className="text-slate-400 text-xs">IMEI</p>
              <p className="font-mono text-xs text-slate-600 dark:text-slate-400">{result.imei || '—'}</p>
            </div>
            <div>
              <p className="text-slate-400 text-xs">Storage</p>
              <p className="text-slate-700 dark:text-slate-300">{result.storage || '—'}</p>
            </div>
            <div>
              <p className="text-slate-400 text-xs">Condition</p>
              <span className={cn('px-2 py-0.5 rounded-full text-xs font-medium capitalize', CONDITION_COLORS[result.condition])}>
                {result.condition.replace('_', ' ')}
              </span>
            </div>
          </div>

          <button
            onClick={() => router.push(`/dashboard/devices/${result.id}`)}
            className="w-full py-3 bg-brand-500 hover:bg-brand-600 text-white rounded-xl font-semibold transition"
          >
            View Full Details →
          </button>
        </div>
      )}
    </div>
  );
}
