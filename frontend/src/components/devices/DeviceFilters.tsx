'use client';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { Filter, X } from 'lucide-react';
import { Suspense } from 'react';

const STATUSES = ['intake', 'testing', 'repair', 'available', 'reserved', 'sold', 'locked', 'parts', 'archived'];
const CONDITIONS = ['new', 'like_new', 'good', 'fair', 'poor', 'for_parts'];

function FiltersContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const setParam = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    params.delete('page');
    router.push(`${pathname}?${params}`);
  };

  const clearAll = () => {
    router.push(pathname);
  };

  const hasFilters = searchParams.has('status') || searchParams.has('condition') || searchParams.has('carrier');

  return (
    <div className="flex items-center gap-3 flex-wrap">
      <div className="flex items-center gap-1.5 text-sm text-slate-500">
        <Filter className="w-4 h-4" />
        Filters:
      </div>

      <select
        value={searchParams.get('status') || ''}
        onChange={e => setParam('status', e.target.value)}
        className="text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500"
      >
        <option value="">All Statuses</option>
        {STATUSES.map(s => (
          <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
        ))}
      </select>

      <select
        value={searchParams.get('condition') || ''}
        onChange={e => setParam('condition', e.target.value)}
        className="text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500"
      >
        <option value="">All Conditions</option>
        {CONDITIONS.map(c => (
          <option key={c} value={c}>{c.replace('_', ' ')}</option>
        ))}
      </select>

      {hasFilters && (
        <button
          onClick={clearAll}
          className="flex items-center gap-1 text-sm text-slate-400 hover:text-slate-700 dark:hover:text-white transition"
        >
          <X className="w-3.5 h-3.5" />
          Clear filters
        </button>
      )}
    </div>
  );
}

export function DeviceFilters() {
  return (
    <Suspense fallback={null}>
      <FiltersContent />
    </Suspense>
  );
}
