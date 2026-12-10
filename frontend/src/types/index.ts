export type UserRole =
  | 'citizen'
  | 'emergency_responder'
  | 'supplier'
  | 'logistics_coordinator'
  | 'admin';

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  phone?: string;
  role: UserRole;
  organization?: string;
  region?: string;
  is_active: boolean;
}

export interface Emergency {
  id: string;
  title: string;
  description: string;
  category: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  status: 'active' | 'monitoring' | 'contained' | 'resolved';
  region: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  affected_people: number;
  is_simulated: boolean;
  created_at: string;
}

export interface EmergencyRequest {
  id: string;
  category: string;
  status: string;
  urgency: string;
  affected_people: number;
  description: string;
  requested_supplies: string[];
  location_consent: boolean;
  region?: string;
  address?: string;
  is_simulated: boolean;
  created_at: string;
}

export interface ResourceItem {
  id: string;
  supplier_id?: string;
  name: string;
  category: string;
  quantity: number;
  reserved_quantity: number;
  unit: string;
  unit_price: number;
  reorder_threshold: number;
  location: string;
  expiry_date?: string;
  is_simulated: boolean;
}

export interface Supplier {
  id: string;
  business_name: string;
  contact_name: string;
  contact_email: string;
  contact_phone: string;
  region: string;
  address: string;
  categories: string[];
  is_verified: boolean;
  is_available: boolean;
  is_simulated: boolean;
}

export interface SupplyOrder {
  id: string;
  emergency_id?: string;
  supplier_id?: string;
  status: string;
  total_amount: number;
  notes?: string;
  ai_generated: boolean;
  is_simulated: boolean;
  created_at: string;
  order_items?: Array<{
    id: string;
    item_name: string;
    quantity: number;
    unit_price: number;
  }>;
}

export interface Vehicle {
  id: string;
  registration_number: string;
  vehicle_type: string;
  capacity_kg: number;
  driver_name: string;
  driver_phone: string;
  current_location?: string;
  latitude?: number;
  longitude?: number;
  last_location_at?: string;
  status: string;
  is_simulated: boolean;
}

export interface Delivery {
  id: string;
  order_id?: string;
  emergency_id?: string;
  vehicle_id?: string;
  origin_address: string;
  destination_address: string;
  status: string;
  estimated_arrival?: string;
  actual_arrival?: string;
  delay_reason?: string;
  is_simulated: boolean;
  created_at: string;
}

export interface NotificationItem {
  id: string;
  type: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export interface Shelter {
  id: string;
  name: string;
  region: string;
  address: string;
  capacity: number;
  current_occupancy: number;
  facilities: string[];
  contact_phone?: string;
  status: string;
  is_simulated: boolean;
}
