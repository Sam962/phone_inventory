'use client';
import { formatDate, STATUS_COLORS } from '@/lib/utils';
import { cn } from '@/lib/utils';
import { ArrowRight } from 'lucide-react';

interface Activity {
  device_id: string;
  from_status?: string;
  to_status: string;
  notes?: string;
  created_at: string;
}

export function RecentActivity({ activity }: { activity: Activity[] }) {
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm h-full">
      <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-4">
        Recent Activity
      </h2>
      {activity.length === 0 ? (
        <p className="text-slate-400 text-sm text-center py-8">No recent activity</p>
      ) : (
        <div className="space-y-3 overflow-y-auto max-h-72">
          {activity.map((a, i) => (
            <div key={i} className="flex items-center gap-2 text-xs">
              {a.from_status && (
                <>
                  <span className={cn('px-2 py-0.5 rounded-full font-medium capitalize', STATUS_COLORS[a.from_status])}>
                    {a.from_status}
                  </span>
                  <ArrowRight className="w-3 h-3 text-slate-400 flex-shrink-0" />
                </>
              )}
              <span className={cn('px-2 py-0.5 rounded-full font-medium capitalize', STATUS_COLORS[a.to_status])}>
                {a.to_status}
              </span>
              <span className="text-slate-400 ml-auto flex-shrink-0">
                {formatDate(a.created_at)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
