export interface Company {
  id: string;
  name: string;
  securityCode: string;
  createdAt: string;
}

export interface Driver {
  id: string;
  companyId: string;
  name: string;
  phone: string;
  email?: string;
  licenseNumber: string;
  licenseExpiry: string;
  avatar?: string;
  status: DriverStatus;
  currentLocation?: Location;
  currentTripId?: string;
  vehicleId?: string;
  createdAt: string;
  updatedAt: string;
}

export type DriverStatus = 'available' | 'on_trip' | 'offline' | 'break';

export interface Location {
  latitude: number;
  longitude: number;
  accuracy?: number;
  timestamp?: string;
  address?: string;
}

export interface Trip {
  id: string;
  companyId: string;
  driverId: string;
  status: TripStatus;
  startLocation: Location;
  endLocation: Location;
  distanceKm: number;
  payoutType: PayoutType;
  payoutPerKm?: number;
  contractAmount?: number;
  estimatedDurationMinutes: number;
  actualStartTime?: string;
  actualEndTime?: string;
  scheduledStartTime: string;
  scheduledEndTime: string;
  routePoints?: Location[];
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export type TripStatus = 'scheduled' | 'in_progress' | 'completed' | 'cancelled';

export type PayoutType = 'per_km' | 'contract';

export interface CalendarEvent {
  id: string;
  driverId: string;
  driverName: string;
  tripId: string;
  title: string;
  start: Date;
  end: Date;
  status: TripStatus;
  color: string;
}

export interface SecurityCodeData {
  code: string;
  companyName: string;
}

export interface MapMarker {
  id: string;
  position: [number, number];
  type: 'driver' | 'pickup' | 'delivery' | 'current';
  label: string;
  driverId?: string;
  tripId?: string;
}

export interface DashboardStats {
  totalDrivers: number;
  activeTrips: number;
  availableDrivers: number;
  completedToday: number;
  totalDistanceToday: number;
  totalRevenueToday: number;
}