export interface Device {
  id: string;
  inventory_id: string;
  brand: string;
  model: string;
  imei?: string;
  imei2?: string;
  serial_number?: string;
  storage?: string;
  color?: string;
  carrier?: string;
  condition: DeviceCondition;
  battery_health?: number;
  is_locked: boolean;
  is_unlocked: boolean;
  lock_carrier?: string;
  status: DeviceStatus;
  purchase_price?: number;
  sale_price?: number;
  sold_price?: number;
  sold_at?: string;
  notes?: string;
  internal_notes?: string;
  location_id?: string;
  qr_code_url?: string;
  barcode_url?: string;
  ai_condition_grade?: string;
  suggested_price?: number;
  created_at: string;
  updated_at: string;
  photos: DevicePhoto[];
  status_history: StatusHistory[];
}

export interface DevicePhoto {
  id: string;
  url: string;
  thumbnail_url?: string;
  filename: string;
  is_primary: boolean;
}

export interface StatusHistory {
  id: string;
  from_status?: string;
  to_status: string;
  notes?: string;
  changed_by?: string;
  created_at: string;
}

export type DeviceStatus =
  | 'intake'
  | 'testing'
  | 'repair'
  | 'available'
  | 'reserved'
  | 'sold'
  | 'locked'
  | 'parts'
  | 'archived';

export type DeviceCondition = 'new' | 'like_new' | 'good' | 'fair' | 'poor' | 'for_parts';

export interface PaginatedDevices {
  items: Device[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}

export interface DashboardStats {
  total: number;
  intake: number;
  testing: number;
  repair: number;
  available: number;
  reserved: number;
  sold: number;
  locked: number;
  parts: number;
  archived: number;
  total_inventory_value: number;
  total_sold_value: number;
  recent_activity: Array<{
    device_id: string;
    from_status?: string;
    to_status: string;
    notes?: string;
    created_at: string;
  }>;
}

export interface User {
  id: string;
  email: string;
  full_name?: string;
  role: 'admin' | 'manager' | 'staff' | 'viewer';
  is_active: boolean;
  created_at: string;
}

export interface Location {
  id: string;
  name: string;
  zone?: string;
  shelf?: string;
  bin?: string;
  description?: string;
  parent_id?: string;
  created_at: string;
}
