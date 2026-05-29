import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatDate(date: string | Date): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(date));
}

export const STATUS_COLORS: Record<string, string> = {
  intake: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  testing: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
  repair: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
  available: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  reserved: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
  sold: 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300',
  locked: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  parts: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400',
  archived: 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-500',
};

export const CONDITION_COLORS: Record<string, string> = {
  new: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  like_new: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  good: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  fair: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
  poor: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
  for_parts: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
};
