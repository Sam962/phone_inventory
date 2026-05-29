'use client';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { DashboardStats } from '@/types';
import { StatsCard } from '@/components/dashboard/StatsCard';
import { RecentActivity } from '@/components/dashboard/RecentActivity';
import { InventoryChart } from '@/components/dashboard/InventoryChart';
import {
  Smartphone, CheckCircle, Wrench, DollarSign,
  Package, AlertTriangle, Archive, TrendingUp
} from 'lucide-react';
import { formatCurrency } from '@/lib/utils';

export default function DashboardPage() {
  const { data: stats, isLoading } = useQuery<DashboardStats>({
    queryKey: ['dashboard-stats'],
    queryFn: () => api.get('/devices/dashboard/stats').then(r => r.data),
    refetchInterval: 60_000,
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-28 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
        ))}
      </div>
    );
  }

  const statCards = [
    { label: 'Total Devices', value: stats?.total ?? 0, icon: Smartphone, color: 'blue', change: null },
    { label: 'Available', value: stats?.available ?? 0, icon: CheckCircle, color: 'green', change: null },
    { label: 'In Repair', value: stats?.repair ?? 0, icon: Wrench, color: 'orange', change: null },
    { label: 'Sold', value: stats?.sold ?? 0, icon: DollarSign, color: 'purple', change: null },
    { label: 'Intake', value: stats?.intake ?? 0, icon: Package, color: 'cyan', change: null },
    { label: 'Locked', value: stats?.locked ?? 0, icon: AlertTriangle, color: 'red', change: null },
    { label: 'Inventory Value', value: formatCurrency(stats?.total_inventory_value ?? 0), icon: TrendingUp, color: 'emerald', change: null, isText: true },
    { label: 'Total Sold Value', value: formatCurrency(stats?.total_sold_value ?? 0), icon: Archive, color: 'violet', change: null, isText: true },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Dashboard</h1>
        <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">Phone inventory overview</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {statCards.map((card) => (
          <StatsCard key={card.label} {...card} />
        ))}
      </div>

      {/* Charts + Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <InventoryChart stats={stats} />
        </div>
        <div>
          <RecentActivity activity={stats?.recent_activity ?? []} />
        </div>
      </div>
    </div>
  );
}
