'use client';
import { useState, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { api } from '@/lib/api';
import { Upload, Camera, Scan, CheckCircle, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';

const schema = z.object({
  brand: z.string().min(1, 'Required'),
  model: z.string().min(1, 'Required'),
  imei: z.string().optional(),
  serial_number: z.string().optional(),
  storage: z.string().optional(),
  color: z.string().optional(),
  carrier: z.string().optional(),
  condition: z.enum(['new', 'like_new', 'good', 'fair', 'poor', 'for_parts']).default('good'),
  purchase_price: z.coerce.number().optional().or(z.literal('')),
  notes: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

export default function IntakePage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [loading, setLoading] = useState(false);
  const [ocrLoading, setOcrLoading] = useState(false);
  const [success, setSuccess] = useState<{ inventory_id: string; qr_code_url?: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [photos, setPhotos] = useState<File[]>([]);

  const { register, handleSubmit, setValue, formState: { errors }, reset } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { condition: 'good' },
  });

  const handleOCR = async (file: File) => {
    setOcrLoading(true);
    try {
      const form = new FormData();
      form.append('file', file);
      const res = await api.post('/ocr/extract', form, { headers: { 'Content-Type': 'multipart/form-data' } });
      if (res.data.imei) setValue('imei', res.data.imei);
      if (res.data.serial_number) setValue('serial_number', res.data.serial_number);
      if (res.data.model) toast.success(`Detected: ${res.data.model}`);
      else toast('OCR complete - verify fields', { icon: '🔍' });
    } catch {
      toast.error('OCR extraction failed');
    } finally {
      setOcrLoading(false);
    }
  };

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    try {
      const res = await api.post('/devices', {
        ...data,
        purchase_price: data.purchase_price === '' ? undefined : data.purchase_price,
        status: 'intake',
        is_locked: false,
        is_unlocked: true,
      });
      const device = res.data;

      // Upload photos
      for (const photo of photos) {
        const form = new FormData();
        form.append('file', photo);
        await api.post(`/devices/${device.id}/photos`, form, { headers: { 'Content-Type': 'multipart/form-data' } });
      }

      queryClient.invalidateQueries({ queryKey: ['devices'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
      setSuccess({ inventory_id: device.inventory_id, qr_code_url: device.qr_code_url });
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to create device');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    const API_URL = process.env.NEXT_PUBLIC_API_URL || '';
    return (
      <div className="max-w-md mx-auto text-center space-y-6 py-12">
        <div className="w-20 h-20 bg-green-100 dark:bg-green-900/20 rounded-full flex items-center justify-center mx-auto">
          <CheckCircle className="w-10 h-10 text-green-500" />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Device Added!</h2>
          <p className="text-slate-500 mt-1">Inventory ID: <strong>{success.inventory_id}</strong></p>
        </div>
        {success.qr_code_url && (
          <img
            src={`${API_URL}${success.qr_code_url}`}
            alt="QR Code"
            className="mx-auto w-48 h-48 rounded-2xl border-4 border-white dark:border-slate-800 shadow-xl"
          />
        )}
        <div className="flex gap-3 justify-center">
          <button
            onClick={() => { setSuccess(null); reset(); setPhotos([]); }}
            className="px-6 py-3 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-semibold transition"
          >
            Add Another
          </button>
          <button
            onClick={() => router.push('/dashboard/devices')}
            className="px-6 py-3 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition"
          >
            View Inventory
          </button>
        </div>
      </div>
    );
  }

  const inputClass = "w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500 placeholder-slate-400";

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Quick Intake</h1>
        <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
          Add a new device to inventory. Use OCR to auto-fill from a photo.
        </p>
      </div>

      {/* OCR Photo Upload */}
      <div className="bg-gradient-to-br from-brand-500/10 to-brand-500/5 border border-brand-200 dark:border-brand-800 rounded-2xl p-5">
        <h3 className="font-semibold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
          <Scan className="w-4 h-4 text-brand-500" />
          Auto-Extract with OCR
        </h3>
        <p className="text-sm text-slate-600 dark:text-slate-400 mb-3">
          Upload a photo of the phone's settings screen or IMEI sticker to auto-fill fields.
        </p>
        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={e => e.target.files?.[0] && handleOCR(e.target.files[0])}
          />
          <span className="flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-sm font-medium transition">
            {ocrLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Camera className="w-4 h-4" />}
            {ocrLoading ? 'Extracting...' : 'Upload for OCR'}
          </span>
        </label>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <h3 className="font-semibold text-slate-900 dark:text-white">Device Info</h3>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Brand *</label>
              <input {...register('brand')} placeholder="Apple" className={inputClass} />
              {errors.brand && <p className="mt-1 text-xs text-red-500">{errors.brand.message}</p>}
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Model *</label>
              <input {...register('model')} placeholder="iPhone 15 Pro" className={inputClass} />
              {errors.model && <p className="mt-1 text-xs text-red-500">{errors.model.message}</p>}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">IMEI (auto-filled by OCR)</label>
              <input {...register('imei')} placeholder="15-digit IMEI" className={inputClass} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Serial Number</label>
              <input {...register('serial_number')} className={inputClass} />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Storage</label>
              <input {...register('storage')} placeholder="128GB" className={inputClass} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Color</label>
              <input {...register('color')} placeholder="Black" className={inputClass} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Carrier</label>
              <input {...register('carrier')} placeholder="Unlocked" className={inputClass} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Condition</label>
              <select {...register('condition')} className={inputClass}>
                {['new', 'like_new', 'good', 'fair', 'poor', 'for_parts'].map(c => (
                  <option key={c} value={c}>{c.replace('_', ' ')}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Purchase Price</label>
              <input {...register('purchase_price')} type="number" step="0.01" placeholder="0.00" className={inputClass} />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Notes</label>
            <textarea {...register('notes')} rows={2} className={inputClass} />
          </div>
        </div>

        {/* Photos */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
          <h3 className="font-semibold text-slate-900 dark:text-white mb-3">Device Photos</h3>
          <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-xl p-8 cursor-pointer hover:border-brand-400 transition">
            <Upload className="w-8 h-8 text-slate-400 mb-2" />
            <p className="text-sm text-slate-500">Click to upload photos</p>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={e => setPhotos(Array.from(e.target.files || []))}
            />
          </label>
          {photos.length > 0 && (
            <div className="grid grid-cols-4 gap-2 mt-3">
              {photos.map((f, i) => (
                <img key={i} src={URL.createObjectURL(f)} className="w-full aspect-square object-cover rounded-lg" alt="" />
              ))}
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-4 bg-brand-500 hover:bg-brand-600 disabled:opacity-50 text-white font-bold rounded-2xl transition text-lg shadow-lg shadow-brand-500/20"
        >
          {loading ? 'Adding Device...' : '✓ Add to Inventory'}
        </button>
      </form>
    </div>
  );
}
