'use client';
import { DashboardStats } from '@/types';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell
} from 'recharts';

interface Props {
  stats?: DashboardStats;
}

const STATUS_CHART_COLORS: Record<string, string> = {
  available: '#10b981',
  intake: '#3b82f6',
  testing: '#f59e0b',
  repair: '#f97316',
  reserved: '#8b5cf6',
  sold: '#64748b',
  locked: '#ef4444',
  parts: '#6b7280',
  archived: '#94a3b8',
};

export function InventoryChart({ stats }: Props) {
  if (!stats) return null;

  const data = [
    { name: 'Available', value: stats.available, key: 'available' },
    { name: 'Intake', value: stats.intake, key: 'intake' },
    { name: 'Testing', value: stats.testing, key: 'testing' },
    { name: 'Repair', value: stats.repair, key: 'repair' },
    { name: 'Reserved', value: stats.reserved, key: 'reserved' },
    { name: 'Sold', value: stats.sold, key: 'sold' },
    { name: 'Locked', value: stats.locked, key: 'locked' },
    { name: 'Parts', value: stats.parts, key: 'parts' },
  ].filter(d => d.value > 0);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
      <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-4">
        Inventory by Status
      </h2>
      <ResponsiveContainer width="100%" height={240}>
        <BarChart data={data} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" className="dark:opacity-20" />
          <XAxis dataKey="name" tick={{ fontSize: 12 }} />
          <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
          <Tooltip
            contentStyle={{
              background: '#1e293b',
              border: '1px solid #334155',
              borderRadius: '8px',
              color: '#f8fafc',
            }}
          />
          <Bar dataKey="value" radius={[6, 6, 0, 0]}>
            {data.map((entry) => (
              <Cell key={entry.key} fill={STATUS_CHART_COLORS[entry.key] || '#94a3b8'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
