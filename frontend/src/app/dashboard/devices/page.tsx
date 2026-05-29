'use client';
import { useState, Suspense } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Device, PaginatedDevices } from '@/types';
import { DeviceTable } from '@/components/devices/DeviceTable';
import { DeviceFilters } from '@/components/devices/DeviceFilters';
import { AddDeviceModal } from '@/components/devices/AddDeviceModal';
import { Plus, Download, Upload } from 'lucide-react';
import toast from 'react-hot-toast';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';

function DevicesContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const queryClient = useQueryClient();

  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const page = Number(searchParams.get('page') || 1);
  const q = searchParams.get('q') || '';
  const status = searchParams.get('status') || '';
  const carrier = searchParams.get('carrier') || '';
  const condition = searchParams.get('condition') || '';

  const { data, isLoading } = useQuery<PaginatedDevices>({
    queryKey: ['devices', page, q, status, carrier, condition],
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page), page_size: '20' });
      if (q) params.set('q', q);
      if (status) params.set('status', status);
      if (carrier) params.set('carrier', carrier);
      if (condition) params.set('condition', condition);
      return api.get(`/devices?${params}`).then(r => r.data);
    },
  });

  const handleExport = async (format: string) => {
    try {
      const res = await api.get(`/reports/export?format=${format}`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `inventory.${format}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Export failed');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Devices</h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">
            {data?.total ?? '...'} total devices
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Link
            href="/dashboard/intake"
            className="flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800 transition"
          >
            <Upload className="w-4 h-4" />
            Import CSV
          </Link>
          <div className="relative group">
            <button className="flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800 transition">
              <Download className="w-4 h-4" />
              Export
            </button>
            <div className="absolute right-0 top-full mt-1 w-36 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg py-1 hidden group-hover:block z-10">
              {['csv', 'xlsx', 'pdf'].map(f => (
                <button
                  key={f}
                  onClick={() => handleExport(f)}
                  className="w-full text-left px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 uppercase"
                >
                  {f}
                </button>
              ))}
            </div>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-sm font-semibold transition shadow-md shadow-brand-500/20"
          >
            <Plus className="w-4 h-4" />
            Add Device
          </button>
        </div>
      </div>

      <DeviceFilters />

      <DeviceTable
        devices={data?.items ?? []}
        total={data?.total ?? 0}
        page={page}
        pages={data?.pages ?? 1}
        isLoading={isLoading}
        selectedIds={selectedIds}
        onSelectionChange={setSelectedIds}
      />

      {showAddModal && (
        <AddDeviceModal
          onClose={() => setShowAddModal(false)}
          onSuccess={() => {
            setShowAddModal(false);
            queryClient.invalidateQueries({ queryKey: ['devices'] });
            queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
            toast.success('Device added successfully');
          }}
        />
      )}
    </div>
  );
}

export default function DevicesPage() {
  return (
    <Suspense fallback={<div className="animate-pulse h-96 bg-slate-100 dark:bg-slate-800 rounded-2xl" />}>
      <DevicesContent />
    </Suspense>
  );
}
