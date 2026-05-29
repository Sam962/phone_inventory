'use client';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { api } from '@/lib/api';
import { X } from 'lucide-react';
import toast from 'react-hot-toast';

const schema = z.object({
  brand: z.string().min(1, 'Brand required'),
  model: z.string().min(1, 'Model required'),
  imei: z.string().optional(),
  serial_number: z.string().optional(),
  storage: z.string().optional(),
  color: z.string().optional(),
  carrier: z.string().optional(),
  condition: z.enum(['new', 'like_new', 'good', 'fair', 'poor', 'for_parts']).default('good'),
  battery_health: z.coerce.number().min(0).max(100).optional().or(z.literal('')),
  is_locked: z.boolean().default(false),
  status: z.enum(['intake', 'testing', 'repair', 'available', 'reserved', 'sold', 'locked', 'parts', 'archived']).default('intake'),
  purchase_price: z.coerce.number().optional().or(z.literal('')),
  sale_price: z.coerce.number().optional().or(z.literal('')),
  notes: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

interface Props {
  onClose: () => void;
  onSuccess: () => void;
  initialData?: Partial<FormData>;
}

export function AddDeviceModal({ onClose, onSuccess, initialData }: Props) {
  const [loading, setLoading] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { condition: 'good', status: 'intake', is_locked: false, ...initialData },
  });

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    try {
      const payload = {
        ...data,
        battery_health: data.battery_health === '' ? undefined : data.battery_health,
        purchase_price: data.purchase_price === '' ? undefined : data.purchase_price,
        sale_price: data.sale_price === '' ? undefined : data.sale_price,
      };
      await api.post('/devices', payload);
      onSuccess();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to add device');
    } finally {
      setLoading(false);
    }
  };

  const inputClass = "w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500 placeholder-slate-400";
  const labelClass = "block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between p-6 border-b border-slate-200 dark:border-slate-800 sticky top-0 bg-white dark:bg-slate-900 z-10">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Add New Device</h2>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition">
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Brand *</label>
              <input {...register('brand')} placeholder="Apple, Samsung..." className={inputClass} />
              {errors.brand && <p className="mt-1 text-xs text-red-500">{errors.brand.message}</p>}
            </div>
            <div>
              <label className={labelClass}>Model *</label>
              <input {...register('model')} placeholder="iPhone 15 Pro..." className={inputClass} />
              {errors.model && <p className="mt-1 text-xs text-red-500">{errors.model.message}</p>}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>IMEI</label>
              <input {...register('imei')} placeholder="15-digit IMEI" className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Serial Number</label>
              <input {...register('serial_number')} placeholder="Serial number" className={inputClass} />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className={labelClass}>Storage</label>
              <input {...register('storage')} placeholder="128GB" className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Color</label>
              <input {...register('color')} placeholder="Space Black" className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Carrier</label>
              <input {...register('carrier')} placeholder="Unlocked, AT&T..." className={inputClass} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Condition</label>
              <select {...register('condition')} className={inputClass}>
                {['new', 'like_new', 'good', 'fair', 'poor', 'for_parts'].map(c => (
                  <option key={c} value={c}>{c.replace('_', ' ')}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Status</label>
              <select {...register('status')} className={inputClass}>
                {['intake', 'testing', 'repair', 'available', 'reserved', 'sold', 'locked', 'parts', 'archived'].map(s => (
                  <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className={labelClass}>Battery Health %</label>
              <input {...register('battery_health')} type="number" min={0} max={100} placeholder="85" className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Purchase Price</label>
              <input {...register('purchase_price')} type="number" step="0.01" placeholder="0.00" className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Sale Price</label>
              <input {...register('sale_price')} type="number" step="0.01" placeholder="0.00" className={inputClass} />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <input {...register('is_locked')} type="checkbox" id="is_locked" className="rounded" />
            <label htmlFor="is_locked" className="text-sm text-slate-700 dark:text-slate-300">
              Device is carrier locked
            </label>
          </div>

          <div>
            <label className={labelClass}>Notes</label>
            <textarea {...register('notes')} rows={3} placeholder="Any notes about this device..." className={inputClass} />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 disabled:opacity-50 text-white text-sm font-semibold transition">
              {loading ? 'Adding...' : 'Add Device'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
