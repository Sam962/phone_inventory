'use client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Device } from '@/types';
import { cn, STATUS_COLORS, CONDITION_COLORS, formatDate, formatCurrency } from '@/lib/utils';
import { useRouter } from 'next/navigation';
import { ArrowLeft, QrCode, Barcode, Camera, RefreshCw, Trash2, Clock } from 'lucide-react';
import { useState, useRef } from 'react';
import toast from 'react-hot-toast';
import Image from 'next/image';

export default function DeviceDetailPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);

  const { data: device, isLoading } = useQuery<Device>({
    queryKey: ['device', params.id],
    queryFn: () => api.get(`/devices/${params.id}`).then(r => r.data),
  });

  const uploadPhoto = useMutation({
    mutationFn: async (file: File) => {
      const form = new FormData();
      form.append('file', file);
      return api.post(`/devices/${params.id}/photos`, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['device', params.id] });
      toast.success('Photo uploaded');
    },
    onError: () => toast.error('Upload failed'),
  });

  const regenerateQR = useMutation({
    mutationFn: () => api.post(`/devices/${params.id}/regenerate-qr`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['device', params.id] });
      toast.success('QR regenerated');
    },
  });

  const deleteDevice = useMutation({
    mutationFn: () => api.delete(`/devices/${params.id}`),
    onSuccess: () => {
      toast.success('Device deleted');
      router.push('/dashboard/devices');
    },
    onError: () => toast.error('Delete failed'),
  });

  if (isLoading) return <div className="animate-pulse h-96 bg-slate-100 dark:bg-slate-800 rounded-2xl" />;
  if (!device) return <div>Device not found</div>;

  const API_URL = process.env.NEXT_PUBLIC_API_URL || '';

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button onClick={() => router.back()} className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            {device.brand} {device.model}
          </h1>
          <div className="flex items-center gap-2 mt-1">
            <code className="text-xs bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-lg font-mono text-slate-600 dark:text-slate-400">
              {device.inventory_id}
            </code>
            <span className={cn('px-2.5 py-0.5 rounded-full text-xs font-medium capitalize', STATUS_COLORS[device.status])}>
              {device.status}
            </span>
            <span className={cn('px-2.5 py-0.5 rounded-full text-xs font-medium capitalize', CONDITION_COLORS[device.condition])}>
              {device.condition.replace('_', ' ')}
            </span>
          </div>
        </div>
        <button
          onClick={() => { if (confirm('Delete this device?')) deleteDevice.mutate(); }}
          className="flex items-center gap-2 px-3 py-2 rounded-xl text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition text-sm"
        >
          <Trash2 className="w-4 h-4" />
          Delete
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main info */}
        <div className="lg:col-span-2 space-y-6">
          {/* Details card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
            <h2 className="font-semibold text-slate-900 dark:text-white mb-4">Device Details</h2>
            <dl className="grid grid-cols-2 gap-4">
              {[
                ['Brand', device.brand],
                ['Model', device.model],
                ['IMEI', device.imei || '—'],
                ['Serial Number', device.serial_number || '—'],
                ['Storage', device.storage || '—'],
                ['Color', device.color || '—'],
                ['Carrier', device.carrier || '—'],
                ['Battery Health', device.battery_health ? `${device.battery_health}%` : '—'],
                ['Locked', device.is_locked ? `Yes (${device.lock_carrier || 'unknown'})` : 'No'],
                ['Purchase Price', device.purchase_price ? formatCurrency(device.purchase_price) : '—'],
                ['Sale Price', device.sale_price ? formatCurrency(device.sale_price) : '—'],
                ['Added', formatDate(device.created_at)],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="text-xs text-slate-500 dark:text-slate-400 mb-0.5">{label}</dt>
                  <dd className="text-sm font-medium text-slate-900 dark:text-white">{value}</dd>
                </div>
              ))}
            </dl>
            {device.notes && (
              <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                <p className="text-xs text-slate-500 mb-1">Notes</p>
                <p className="text-sm text-slate-700 dark:text-slate-300">{device.notes}</p>
              </div>
            )}
          </div>

          {/* Photos */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-slate-900 dark:text-white">Photos</h2>
              <button
                onClick={() => fileRef.current?.click()}
                className="flex items-center gap-2 text-sm px-3 py-1.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white transition"
              >
                <Camera className="w-3.5 h-3.5" />
                Upload
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={e => e.target.files?.[0] && uploadPhoto.mutate(e.target.files[0])}
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              {device.photos.length === 0 && (
                <p className="col-span-3 text-sm text-slate-400 text-center py-8">No photos yet</p>
              )}
              {device.photos.map(photo => (
                <div key={photo.id} className="aspect-square rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800">
                  <img
                    src={`${API_URL}${photo.thumbnail_url || photo.url}`}
                    alt={photo.filename}
                    className="w-full h-full object-cover"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Status history */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
            <h2 className="font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
              <Clock className="w-4 h-4" />
              Status History
            </h2>
            <div className="space-y-3">
              {device.status_history.length === 0 && (
                <p className="text-sm text-slate-400">No history yet</p>
              )}
              {[...device.status_history].reverse().map(entry => (
                <div key={entry.id} className="flex items-start gap-3 text-sm">
                  <div className="w-2 h-2 rounded-full bg-brand-500 mt-1.5 flex-shrink-0" />
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      {entry.from_status && (
                        <span className={cn('px-2 py-0.5 rounded-full text-xs capitalize', STATUS_COLORS[entry.from_status])}>
                          {entry.from_status}
                        </span>
                      )}
                      {entry.from_status && <span className="text-slate-400">→</span>}
                      <span className={cn('px-2 py-0.5 rounded-full text-xs capitalize', STATUS_COLORS[entry.to_status])}>
                        {entry.to_status}
                      </span>
                    </div>
                    {entry.notes && <p className="text-xs text-slate-500 mt-0.5">{entry.notes}</p>}
                    <p className="text-xs text-slate-400 mt-0.5">{formatDate(entry.created_at)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* QR / Barcode sidebar */}
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <QrCode className="w-4 h-4" />
                QR Code
              </h3>
              <button
                onClick={() => regenerateQR.mutate()}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-white transition"
                title="Regenerate"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>
            {device.qr_code_url ? (
              <div className="text-center">
                <img
                  src={`${API_URL}${device.qr_code_url}`}
                  alt="QR Code"
                  className="mx-auto w-40 h-40 rounded-xl"
                />
                <a
                  href={`${API_URL}${device.qr_code_url}`}
                  download
                  className="mt-3 block text-xs text-brand-500 hover:underline"
                >
                  Download QR
                </a>
              </div>
            ) : (
              <p className="text-sm text-slate-400 text-center py-4">No QR code generated</p>
            )}
          </div>

          {device.barcode_url && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
              <h3 className="font-semibold text-slate-900 dark:text-white flex items-center gap-2 mb-3">
                <Barcode className="w-4 h-4" />
                Barcode
              </h3>
              <img
                src={`${API_URL}${device.barcode_url}`}
                alt="Barcode"
                className="w-full rounded-xl"
              />
            </div>
          )}

          {/* Print label */}
          <button
            onClick={() => {
              if (device.qr_code_url) {
                const w = window.open('', '_blank');
                w?.document.write(`
                  <html><head><title>Label - ${device.inventory_id}</title>
                  <style>body{font-family:sans-serif;text-align:center;padding:20px}img{width:150px}</style>
                  </head><body>
                  <img src="${API_URL}${device.qr_code_url}" />
                  <p><strong>${device.inventory_id}</strong></p>
                  <p>${device.brand} ${device.model}</p>
                  <p>${device.storage || ''} ${device.color || ''}</p>
                  <script>window.print();window.close();</script>
                  </body></html>
                `);
              }
            }}
            className="w-full py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
          >
            🖨️ Print Label
          </button>
        </div>
      </div>
    </div>
  );
}
