'use client';
import { useState } from 'react';
import { FileText, Table, File, Download, Loader2 } from 'lucide-react';
import { api } from '@/lib/api';
import toast from 'react-hot-toast';

const formats = [
  { id: 'csv', label: 'CSV', icon: Table, desc: 'Spreadsheet-compatible comma-separated values' },
  { id: 'xlsx', label: 'Excel', icon: FileText, desc: 'Microsoft Excel workbook with styled header' },
  { id: 'pdf', label: 'PDF', icon: File, desc: 'Formatted inventory report for printing' },
];

export default function ReportsPage() {
  const [loadingFormat, setLoadingFormat] = useState<string | null>(null);
  const [status, setStatus] = useState('');

  const exportReport = async (format: string) => {
    setLoadingFormat(format);
    try {
      const params = new URLSearchParams({ format });
      if (status) params.set('status', status);
      const res = await api.get(`/reports/export?${params}`, { responseType: 'blob' });

      const ext = format === 'csv' ? 'csv' : format === 'xlsx' ? 'xlsx' : 'pdf';
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `inventory_report_${new Date().toISOString().slice(0, 10)}.${ext}`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`${format.toUpperCase()} downloaded`);
    } catch {
      toast.error('Export failed');
    } finally {
      setLoadingFormat(null);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Reports & Exports</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Export inventory data in multiple formats
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
        <h3 className="font-semibold text-slate-900 dark:text-white mb-3">Filter Options</h3>
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">Filter by Status</label>
          <select
            value={status}
            onChange={e => setStatus(e.target.value)}
            className="w-full max-w-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
          >
            <option value="">All Statuses</option>
            {['intake', 'testing', 'repair', 'available', 'reserved', 'sold', 'locked', 'parts', 'archived'].map(s => (
              <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Export buttons */}
      <div className="grid gap-3">
        {formats.map(({ id, label, icon: Icon, desc }) => (
          <div
            key={id}
            className="flex items-center justify-between bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5"
          >
            <div className="flex items-center gap-4">
              <div className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                <Icon className="w-5 h-5 text-slate-500" />
              </div>
              <div>
                <p className="font-semibold text-slate-900 dark:text-white">{label}</p>
                <p className="text-sm text-slate-400">{desc}</p>
              </div>
            </div>
            <button
              onClick={() => exportReport(id)}
              disabled={!!loadingFormat}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-500 hover:bg-brand-600 disabled:opacity-50 text-white text-sm font-medium transition"
            >
              {loadingFormat === id ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              Export
            </button>
          </div>
        ))}
      </div>

      {/* Import section */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
        <h3 className="font-semibold text-slate-900 dark:text-white mb-2">Bulk Import</h3>
        <p className="text-sm text-slate-400 mb-4">Upload a CSV file to import multiple devices at once.</p>
        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="file"
            accept=".csv"
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              const form = new FormData();
              form.append('file', file);
              try {
                const res = await api.post('/import/csv', form, { headers: { 'Content-Type': 'multipart/form-data' } });
                toast.success(`Imported ${res.data.imported} devices (${res.data.skipped} skipped)`);
              } catch {
                toast.error('Import failed');
              }
            }}
          />
          <span className="px-4 py-2 rounded-xl border border-dashed border-slate-300 dark:border-slate-600 text-sm text-slate-600 dark:text-slate-400 hover:border-brand-400 hover:text-brand-500 transition">
            Choose CSV file to import
          </span>
        </label>
      </div>
    </div>
  );
}
