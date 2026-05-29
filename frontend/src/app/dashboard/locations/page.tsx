'use client';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Location } from '@/types';
import { Plus, Trash2, MapPin } from 'lucide-react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';

export default function LocationsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const { register, handleSubmit, reset } = useForm<{ name: string; zone?: string; shelf?: string; bin?: string; description?: string }>();

  const { data: locations = [], isLoading } = useQuery<Location[]>({
    queryKey: ['locations'],
    queryFn: () => api.get('/locations').then(r => r.data),
  });

  const create = useMutation({
    mutationFn: (data: any) => api.post('/locations', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['locations'] });
      reset();
      setShowForm(false);
      toast.success('Location created');
    },
    onError: () => toast.error('Failed to create location'),
  });

  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/locations/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['locations'] });
      toast.success('Location deleted');
    },
    onError: () => toast.error('Failed to delete location'),
  });

  const inputClass = "w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500 placeholder-slate-400";

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Locations</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Manage physical storage locations (zones, shelves, bins)
          </p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-sm font-medium transition"
        >
          <Plus className="w-4 h-4" />
          Add Location
        </button>
      </div>

      {showForm && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
          <h3 className="font-semibold text-slate-900 dark:text-white mb-4">New Location</h3>
          <form onSubmit={handleSubmit(data => create.mutate(data))} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Name *</label>
                <input {...register('name', { required: true })} placeholder="Main Warehouse" className={inputClass} />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Zone</label>
                <input {...register('zone')} placeholder="A, B, C..." className={inputClass} />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Shelf</label>
                <input {...register('shelf')} placeholder="1, 2, 3..." className={inputClass} />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Bin</label>
                <input {...register('bin')} placeholder="A1, B3..." className={inputClass} />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Description</label>
              <input {...register('description')} placeholder="Optional description" className={inputClass} />
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={create.isPending}
                className="px-4 py-2 rounded-xl bg-brand-500 hover:bg-brand-600 disabled:opacity-50 text-white text-sm font-medium transition"
              >
                {create.isPending ? 'Creating...' : 'Create Location'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="space-y-2">
        {isLoading && Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-16 bg-slate-200 dark:bg-slate-800 animate-pulse rounded-xl" />
        ))}

        {!isLoading && locations.length === 0 && (
          <div className="text-center py-16 text-slate-400">
            <MapPin className="w-10 h-10 mx-auto mb-2 opacity-30" />
            <p>No locations yet</p>
          </div>
        )}

        {locations.map((loc) => (
          <div
            key={loc.id}
            className="flex items-center justify-between bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-5 py-4"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-brand-100 dark:bg-brand-900/20 flex items-center justify-center">
                <MapPin className="w-4 h-4 text-brand-500" />
              </div>
              <div>
                <p className="font-medium text-slate-900 dark:text-white">{loc.name}</p>
                <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5">
                  {loc.zone && <span>Zone: {loc.zone}</span>}
                  {loc.shelf && <span>Shelf: {loc.shelf}</span>}
                  {loc.bin && <span>Bin: {loc.bin}</span>}
                  {loc.description && <span>{loc.description}</span>}
                </div>
              </div>
            </div>
            <button
              onClick={() => { if (confirm('Delete this location?')) remove.mutate(loc.id); }}
              className="p-2 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
