/** Row shapes matching supabase/migrations/20261215000000_truck_dispatch.sql */

export type DbCompany = {
  id: string;
  name: string;
  security_code: string;
  created_at: string;
};

export type DbDriver = {
  id: string;
  company_id: string;
  name: string;
  phone: string;
  email: string | null;
  license_number: string | null;
  license_expiry: string | null;
  status: 'available' | 'on_trip' | 'offline' | 'break';
  current_trip_id: string | null;
  vehicle_label: string | null;
  created_at: string;
  updated_at: string;
};

export type DbTrip = {
  id: string;
  company_id: string;
  driver_id: string;
  status: 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
  start_label: string | null;
  end_label: string | null;
  start_lat: number | null;
  start_lng: number | null;
  end_lat: number | null;
  end_lng: number | null;
  distance_km: number;
  payout_type: 'per_km' | 'contract';
  payout_per_km: number | null;
  contract_amount: number | null;
  estimated_duration_minutes: number | null;
  scheduled_start_time: string | null;
  scheduled_end_time: string | null;
  actual_start_time: string | null;
  actual_end_time: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type DbLatestLocation = {
  driver_id: string;
  company_id: string;
  trip_id: string | null;
  latitude: number;
  longitude: number;
  accuracy: number | null;
  recorded_at: string;
};
