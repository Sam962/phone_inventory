'use client';
import { Device } from '@/types';
import { cn, STATUS_COLORS, CONDITION_COLORS, formatDate } from '@/lib/utils';
import Link from 'next/link';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { ChevronLeft, ChevronRight, QrCode, Edit2 } from 'lucide-react';
import Image from 'next/image';

interface Props {
  devices: Device[];
  total: number;
  page: number;
  pages: number;
  isLoading: boolean;
  selectedIds: string[];
  onSelectionChange: (ids: string[]) => void;
}

export function DeviceTable({ devices, total, page, pages, isLoading, selectedIds, onSelectionChange }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const setPage = (p: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('page', String(p));
    router.push(`${pathname}?${params}`);
  };

  const toggleAll = () => {
    if (selectedIds.length === devices.length) {
      onSelectionChange([]);
    } else {
      onSelectionChange(devices.map(d => d.id));
    }
  };

  const toggleOne = (id: string) => {
    if (selectedIds.includes(id)) {
      onSelectionChange(selectedIds.filter(i => i !== id));
    } else {
      onSelectionChange([...selectedIds, id]);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-14 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
              <th className="w-10 px-4 py-3">
                <input
                  type="checkbox"
                  checked={selectedIds.length === devices.length && devices.length > 0}
                  onChange={toggleAll}
                  className="rounded"
                />
              </th>
              <th className="text-left px-4 py-3 font-semibold text-slate-600 dark:text-slate-300">ID</th>
              <th className="text-left px-4 py-3 font-semibold text-slate-600 dark:text-slate-300">Device</th>
              <th className="text-left px-4 py-3 font-semibold text-slate-600 dark:text-slate-300 hidden md:table-cell">IMEI</th>
              <th className="text-left px-4 py-3 font-semibold text-slate-600 dark:text-slate-300 hidden lg:table-cell">Carrier</th>
              <th className="text-left px-4 py-3 font-semibold text-slate-600 dark:text-slate-300">Status</th>
              <th className="text-left px-4 py-3 font-semibold text-slate-600 dark:text-slate-300 hidden lg:table-cell">Condition</th>
              <th className="text-left px-4 py-3 font-semibold text-slate-600 dark:text-slate-300 hidden xl:table-cell">Price</th>
              <th className="text-left px-4 py-3 font-semibold text-slate-600 dark:text-slate-300 hidden xl:table-cell">Added</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {devices.length === 0 && (
              <tr>
                <td colSpan={10} className="text-center py-16 text-slate-400">
                  No devices found
                </td>
              </tr>
            )}
            {devices.map((device) => (
              <tr
                key={device.id}
                className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
                onClick={() => router.push(`/dashboard/devices/${device.id}`)}
              >
                <td className="px-4 py-3" onClick={e => e.stopPropagation()}>
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(device.id)}
                    onChange={() => toggleOne(device.id)}
                    className="rounded"
                  />
                </td>
                <td className="px-4 py-3">
                  <span className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-lg text-slate-700 dark:text-slate-300">
                    {device.inventory_id}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    {device.photos?.[0] ? (
                      <div className="w-10 h-10 rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-800 flex-shrink-0">
                        <img
                          src={`${process.env.NEXT_PUBLIC_API_URL}${device.photos[0].thumbnail_url || device.photos[0].url}`}
                          alt={device.model}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 flex-shrink-0 flex items-center justify-center text-slate-400 text-xs">
                        📱
                      </div>
                    )}
                    <div>
                      <p className="font-medium text-slate-900 dark:text-white">{device.brand} {device.model}</p>
                      <p className="text-xs text-slate-500">{device.storage} {device.color}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 hidden md:table-cell">
                  <span className="font-mono text-xs text-slate-500">{device.imei || '—'}</span>
                </td>
                <td className="px-4 py-3 hidden lg:table-cell text-slate-600 dark:text-slate-400 text-xs">
                  {device.carrier || '—'}
                </td>
                <td className="px-4 py-3">
                  <span className={cn('px-2.5 py-1 rounded-full text-xs font-medium capitalize', STATUS_COLORS[device.status])}>
                    {device.status}
                  </span>
                </td>
                <td className="px-4 py-3 hidden lg:table-cell">
                  <span className={cn('px-2.5 py-1 rounded-full text-xs font-medium capitalize', CONDITION_COLORS[device.condition])}>
                    {device.condition.replace('_', ' ')}
                  </span>
                </td>
                <td className="px-4 py-3 hidden xl:table-cell text-slate-600 dark:text-slate-400 text-xs">
                  {device.sale_price ? `$${device.sale_price}` : '—'}
                </td>
                <td className="px-4 py-3 hidden xl:table-cell text-slate-400 text-xs">
                  {formatDate(device.created_at).split(',')[0]}
                </td>
                <td className="px-4 py-3" onClick={e => e.stopPropagation()}>
                  <div className="flex items-center gap-1">
                    <Link
                      href={`/dashboard/devices/${device.id}`}
                      className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-white transition"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </Link>
                    {device.qr_code_url && (
                      <a
                        href={`${process.env.NEXT_PUBLIC_API_URL}${device.qr_code_url}`}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-white transition"
                      >
                        <QrCode className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {pages > 1 && (
        <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200 dark:border-slate-800">
          <p className="text-sm text-slate-500">
            Page {page} of {pages} ({total} total)
          </p>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setPage(page - 1)}
              disabled={page <= 1}
              className="p-2 rounded-lg disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 transition"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            {Array.from({ length: Math.min(pages, 5) }, (_, i) => {
              const p = Math.max(1, Math.min(page - 2, pages - 4)) + i;
              return p <= pages ? (
                <button
                  key={p}
                  onClick={() => setPage(p)}
                  className={cn(
                    'w-8 h-8 rounded-lg text-sm font-medium transition',
                    p === page
                      ? 'bg-brand-500 text-white'
                      : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400'
                  )}
                >
                  {p}
                </button>
              ) : null;
            })}
            <button
              onClick={() => setPage(page + 1)}
              disabled={page >= pages}
              className="p-2 rounded-lg disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 transition"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
