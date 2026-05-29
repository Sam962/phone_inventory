'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { PaginatedDevices, Device } from '@/types';
import { Download, Printer, QrCode } from 'lucide-react';
import toast from 'react-hot-toast';

export default function QRPage() {
  const [selected, setSelected] = useState<string[]>([]);
  const [generating, setGenerating] = useState(false);

  const { data, isLoading } = useQuery<PaginatedDevices>({
    queryKey: ['devices-qr'],
    queryFn: () => api.get('/devices?page_size=100').then(r => r.data),
  });

  const API_URL = process.env.NEXT_PUBLIC_API_URL || '';

  const toggleDevice = (id: string) => {
    setSelected(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  const selectAll = () => {
    setSelected(data?.items.map(d => d.id) || []);
  };

  const printSelected = () => {
    const devices = data?.items.filter(d => selected.includes(d.id)) || [];
    const html = `
      <html><head><title>QR Labels</title>
      <style>
        body { margin: 0; font-family: sans-serif; }
        .grid { display: flex; flex-wrap: wrap; gap: 8px; padding: 8px; }
        .label { width: 150px; text-align: center; border: 1px solid #ccc; padding: 8px; border-radius: 8px; page-break-inside: avoid; }
        .label img { width: 120px; height: 120px; }
        .label p { margin: 2px 0; font-size: 11px; }
        .label .id { font-weight: bold; font-family: monospace; font-size: 10px; }
        @media print { body { margin: 0; } }
      </style></head><body>
      <div class="grid">
        ${devices.map(d => `
          <div class="label">
            ${d.qr_code_url ? `<img src="${API_URL}${d.qr_code_url}" />` : '<div style="width:120px;height:120px;background:#eee;margin:auto"></div>'}
            <p class="id">${d.inventory_id}</p>
            <p>${d.brand} ${d.model}</p>
            <p>${d.storage || ''} ${d.color || ''}</p>
          </div>
        `).join('')}
      </div>
      <script>window.print();window.close();</script>
      </body></html>
    `;
    const w = window.open('', '_blank');
    w?.document.write(html);
  };

  const devices = data?.items || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">QR Codes</h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
            View, download, and print QR labels for devices
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={selectAll}
            className="text-sm px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
          >
            Select All
          </button>
          <button
            onClick={printSelected}
            disabled={selected.length === 0}
            className="flex items-center gap-2 text-sm px-4 py-2 rounded-xl bg-brand-500 hover:bg-brand-600 disabled:opacity-40 text-white transition"
          >
            <Printer className="w-4 h-4" />
            Print Selected ({selected.length})
          </button>
        </div>
      </div>

      {isLoading && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="aspect-square rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
        {devices.map((device) => (
          <div
            key={device.id}
            onClick={() => toggleDevice(device.id)}
            className={`cursor-pointer rounded-2xl border-2 p-4 transition text-center ${
              selected.includes(device.id)
                ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/20'
                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
            }`}
          >
            {device.qr_code_url ? (
              <img
                src={`${API_URL}${device.qr_code_url}`}
                alt={device.inventory_id}
                className="w-full aspect-square object-contain rounded-xl mb-2"
              />
            ) : (
              <div className="w-full aspect-square bg-slate-100 dark:bg-slate-800 rounded-xl mb-2 flex items-center justify-center">
                <QrCode className="w-8 h-8 text-slate-300" />
              </div>
            )}
            <p className="font-mono text-xs font-bold text-slate-700 dark:text-slate-300 truncate">
              {device.inventory_id}
            </p>
            <p className="text-xs text-slate-400 truncate">{device.brand} {device.model}</p>
            {device.qr_code_url && (
              <a
                href={`${API_URL}${device.qr_code_url}`}
                download
                onClick={e => e.stopPropagation()}
                className="mt-1 inline-flex items-center gap-1 text-xs text-brand-500 hover:underline"
              >
                <Download className="w-3 h-3" />
                Download
              </a>
            )}
          </div>
        ))}
      </div>

      {devices.length === 0 && !isLoading && (
        <div className="text-center py-16 text-slate-400">
          <QrCode className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p>No devices found</p>
        </div>
      )}
    </div>
  );
}
