import { Company, Driver, Trip, Location, DriverStatus, TripStatus, PayoutType, DashboardStats, CalendarEvent } from '../types';

export const MOCK_COMPANY: Company = {
  id: 'comp-001',
  name: 'Apex Logistics',
  securityCode: 'APEX-2024',
  createdAt: '2024-01-15T08:00:00Z',
};

export const MOCK_DRIVERS: Driver[] = [
  {
    id: 'drv-001',
    companyId: 'comp-001',
    name: 'James Mitchell',
    phone: '+1 (555) 234-5678',
    email: 'james.m@apexlogistics.com',
    licenseNumber: 'CDL-12345678',
    licenseExpiry: '2026-03-15',
    status: 'on_trip',
    currentLocation: {
      latitude: 40.7589,
      longitude: -73.9851,
      accuracy: 10,
      timestamp: new Date().toISOString(),
      address: 'Times Square, New York, NY',
    },
    currentTripId: 'trip-001',
    vehicleId: 'veh-001',
    createdAt: '2024-02-01T09:00:00Z',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'drv-002',
    companyId: 'comp-001',
    name: 'Sarah Chen',
    phone: '+1 (555) 345-6789',
    email: 'sarah.c@apexlogistics.com',
    licenseNumber: 'CDL-23456789',
    licenseExpiry: '2026-07-22',
    status: 'available',
    currentLocation: {
      latitude: 40.7505,
      longitude: -73.9934,
      accuracy: 15,
      timestamp: new Date(Date.now() - 300000).toISOString(),
      address: 'Chelsea, Manhattan, NY',
    },
    vehicleId: 'veh-002',
    createdAt: '2024-02-15T09:00:00Z',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'drv-003',
    companyId: 'comp-001',
    name: 'Marcus Johnson',
    phone: '+1 (555) 456-7890',
    email: 'marcus.j@apexlogistics.com',
    licenseNumber: 'CDL-34567890',
    licenseExpiry: '2025-11-30',
    status: 'on_trip',
    currentLocation: {
      latitude: 40.7282,
      longitude: -73.7949,
      accuracy: 8,
      timestamp: new Date().toISOString(),
      address: 'JFK Airport, Queens, NY',
    },
    currentTripId: 'trip-002',
    vehicleId: 'veh-003',
    createdAt: '2024-03-01T09:00:00Z',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'drv-004',
    companyId: 'comp-001',
    name: 'Elena Rodriguez',
    phone: '+1 (555) 567-8901',
    email: 'elena.r@apexlogistics.com',
    licenseNumber: 'CDL-45678901',
    licenseExpiry: '2026-09-18',
    status: 'available',
    currentLocation: {
      latitude: 40.6892,
      longitude: -74.0445,
      accuracy: 12,
      timestamp: new Date(Date.now() - 600000).toISOString(),
      address: 'Staten Island, NY',
    },
    vehicleId: 'veh-004',
    createdAt: '2024-03-20T09:00:00Z',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'drv-005',
    companyId: 'comp-001',
    name: 'David Park',
    phone: '+1 (555) 678-9012',
    email: 'david.p@apexlogistics.com',
    licenseNumber: 'CDL-56789012',
    licenseExpiry: '2026-01-25',
    status: 'offline',
    currentLocation: {
      latitude: 40.7614,
      longitude: -73.9776,
      accuracy: 20,
      timestamp: new Date(Date.now() - 86400000).toISOString(),
      address: 'Midtown East, Manhattan, NY',
    },
    vehicleId: 'veh-005',
    createdAt: '2024-04-10T09:00:00Z',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'drv-006',
    companyId: 'comp-001',
    name: 'Lisa Thompson',
    phone: '+1 (555) 789-0123',
    email: 'lisa.t@apexlogistics.com',
    licenseNumber: 'CDL-67890123',
    licenseExpiry: '2026-05-12',
    status: 'break',
    currentLocation: {
      latitude: 40.7549,
      longitude: -73.9840,
      accuracy: 10,
      timestamp: new Date(Date.now() - 1800000).toISOString(),
      address: 'Bryant Park, Manhattan, NY',
    },
    vehicleId: 'veh-006',
    createdAt: '2024-05-01T09:00:00Z',
    updatedAt: new Date().toISOString(),
  },
];

// Re-export types for convenience
export type { Driver, Trip, Location, DriverStatus, TripStatus, PayoutType, DashboardStats, CalendarEvent, Company };

const now = new Date();
const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
const addMinutes = (date: Date, minutes: number) => new Date(date.getTime() + minutes * 60000);
const addHours = (date: Date, hours: number) => new Date(date.getTime() + hours * 3600000);
const addDays = (date: Date, days: number) => new Date(date.getTime() + days * 86400000);

const baseLocations: Record<string, Location> = {
  warehouseNYC: { latitude: 40.7505, longitude: -73.9934, timestamp: new Date().toISOString(), address: 'Apex Warehouse, Chelsea, Manhattan, NY' },
  warehouseNJ: { latitude: 40.7357, longitude: -74.1724, timestamp: new Date().toISOString(), address: 'Apex Warehouse, Jersey City, NJ' },
  warehouseLI: { latitude: 40.7891, longitude: -73.1350, timestamp: new Date().toISOString(), address: 'Apex Warehouse, Huntington, Long Island, NY' },
  clientA: { latitude: 40.7484, longitude: -73.9857, timestamp: new Date().toISOString(), address: 'Client A - Empire State Building, 350 5th Ave, NY' },
  clientB: { latitude: 40.7614, longitude: -73.9776, timestamp: new Date().toISOString(), address: 'Client B - Midtown Office, 120 E 42nd St, NY' },
  clientC: { latitude: 40.7282, longitude: -73.7949, timestamp: new Date().toISOString(), address: 'Client C - JFK Cargo Terminal 4, Queens, NY' },
  clientD: { latitude: 40.6892, longitude: -74.0445, timestamp: new Date().toISOString(), address: 'Client D - Staten Island Distribution, 500 Bay St, NY' },
  clientE: { latitude: 40.7891, longitude: -73.1350, timestamp: new Date().toISOString(), address: 'Client E - Huntington Mall, 300 Walt Whitman Rd, NY' },
  clientF: { latitude: 41.0481, longitude: -73.8629, timestamp: new Date().toISOString(), address: 'Client F - Westchester Depot, 200 Westchester Ave, NY' },
  clientG: { latitude: 40.7549, longitude: -73.9840, timestamp: new Date().toISOString(), address: 'Client G - Bryant Park Building, 42nd St & 6th Ave, NY' },
};

export const MOCK_TRIPS: Trip[] = [
  {
    id: 'trip-001',
    companyId: 'comp-001',
    driverId: 'drv-001',
    status: 'in_progress',
    startLocation: baseLocations.warehouseNYC,
    endLocation: baseLocations.clientA,
    distanceKm: 8.5,
    payoutType: 'per_km',
    payoutPerKm: 2.50,
    estimatedDurationMinutes: 45,
    actualStartTime: addMinutes(todayStart, 8 * 60 + 15).toISOString(),
    scheduledStartTime: addMinutes(todayStart, 8 * 60).toISOString(),
    scheduledEndTime: addMinutes(todayStart, 8 * 60 + 45).toISOString(),
    routePoints: [
      { ...baseLocations.warehouseNYC, timestamp: addMinutes(todayStart, 8 * 60).toISOString() },
      { latitude: 40.7520, longitude: -73.9900, timestamp: addMinutes(todayStart, 8 * 60 + 15).toISOString() },
      { latitude: 40.7550, longitude: -73.9870, timestamp: new Date().toISOString() },
      { ...baseLocations.clientA, timestamp: addMinutes(todayStart, 8 * 60 + 45).toISOString() },
    ],
    notes: 'Priority delivery - fragile goods',
    createdAt: addDays(todayStart, -1).toISOString(),
    updatedAt: new Date().toISOString(),
  },
  // All scheduledStartTime/scheduledEndTime use UTC ISO format (ending in 'Z')
  // Timezone strategy: All dates are stored in UTC and displayed in local timezone
  // Use moment.utc() in TripCalendar for parsing to maintain consistency
  {
    id: 'trip-002',
    companyId: 'comp-001',
    driverId: 'drv-003',
    status: 'in_progress',
    startLocation: baseLocations.warehouseNJ,
    endLocation: baseLocations.clientC,
    distanceKm: 35.2,
    payoutType: 'contract',
    contractAmount: 180.00,
    estimatedDurationMinutes: 75,
    actualStartTime: addMinutes(todayStart, 9 * 60).toISOString(),
    scheduledStartTime: addMinutes(todayStart, 9 * 60).toISOString(),
    scheduledEndTime: addMinutes(todayStart, 10 * 60 + 15).toISOString(),
    routePoints: [
      { ...baseLocations.warehouseNJ, timestamp: addMinutes(todayStart, 9 * 60).toISOString() },
      { latitude: 40.7300, longitude: -74.0000, timestamp: addMinutes(todayStart, 9 * 60 + 25).toISOString() },
      { latitude: 40.7290, longitude: -73.8500, timestamp: new Date().toISOString() },
      { ...baseLocations.clientC, timestamp: addMinutes(todayStart, 10 * 60 + 15).toISOString() },
    ],
    notes: 'Airport cargo - time sensitive',
    createdAt: addDays(todayStart, -1).toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'trip-003',
    companyId: 'comp-001',
    driverId: 'drv-002',
    status: 'scheduled',
    startLocation: baseLocations.warehouseNYC,
    endLocation: baseLocations.clientB,
    distanceKm: 4.2,
    payoutType: 'per_km',
    payoutPerKm: 2.75,
    estimatedDurationMinutes: 25,
    scheduledStartTime: addMinutes(todayStart, 13 * 60).toISOString(),
    scheduledEndTime: addMinutes(todayStart, 13 * 60 + 25).toISOString(),
    notes: 'Standard delivery',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'trip-004',
    companyId: 'comp-001',
    driverId: 'drv-004',
    status: 'scheduled',
    startLocation: baseLocations.warehouseLI,
    endLocation: baseLocations.clientE,
    distanceKm: 12.8,
    payoutType: 'contract',
    contractAmount: 95.00,
    estimatedDurationMinutes: 35,
    scheduledStartTime: addMinutes(todayStart, 14 * 60 + 30).toISOString(),
    scheduledEndTime: addMinutes(todayStart, 15 * 60 + 5).toISOString(),
    notes: 'Return trip with empty container',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'trip-005',
    companyId: 'comp-001',
    driverId: 'drv-002',
    status: 'scheduled',
    startLocation: baseLocations.clientB,
    endLocation: baseLocations.clientD,
    distanceKm: 28.5,
    payoutType: 'per_km',
    payoutPerKm: 2.25,
    estimatedDurationMinutes: 55,
    scheduledStartTime: addMinutes(todayStart, 15 * 60 + 30).toISOString(),
    scheduledEndTime: addMinutes(todayStart, 16 * 60 + 25).toISOString(),
    notes: 'Multi-stop route',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'trip-006',
    companyId: 'comp-001',
    driverId: 'drv-006',
    status: 'completed',
    startLocation: baseLocations.warehouseNYC,
    endLocation: baseLocations.clientG,
    distanceKm: 3.1,
    payoutType: 'per_km',
    payoutPerKm: 3.00,
    estimatedDurationMinutes: 15,
    actualStartTime: addMinutes(todayStart, 6 * 60 + 30).toISOString(),
    actualEndTime: addMinutes(todayStart, 6 * 60 + 48).toISOString(),
    scheduledStartTime: addMinutes(todayStart, 6 * 60 + 30).toISOString(),
    scheduledEndTime: addMinutes(todayStart, 6 * 60 + 45).toISOString(),
    notes: 'Early morning express',
    createdAt: addDays(todayStart, -2).toISOString(),
    updatedAt: addMinutes(todayStart, 6 * 60 + 48).toISOString(),
  },
  {
    id: 'trip-007',
    companyId: 'comp-001',
    driverId: 'drv-003',
    status: 'completed',
    startLocation: baseLocations.clientC,
    endLocation: baseLocations.warehouseNJ,
    distanceKm: 35.2,
    payoutType: 'contract',
    contractAmount: 180.00,
    estimatedDurationMinutes: 75,
    actualStartTime: addMinutes(todayStart, 7 * 60).toISOString(),
    actualEndTime: addMinutes(todayStart, 8 * 60 + 20).toISOString(),
    scheduledStartTime: addMinutes(todayStart, 7 * 60).toISOString(),
    scheduledEndTime: addMinutes(todayStart, 8 * 60 + 15).toISOString(),
    notes: 'Return from airport',
    createdAt: addDays(todayStart, -2).toISOString(),
    updatedAt: addMinutes(todayStart, 8 * 60 + 20).toISOString(),
  },
];

const statusColors: Record<string, string> = {
  scheduled: '#1565C0',
  in_progress: '#00695C',
  completed: '#2E7D32',
  cancelled: '#C62828',
};

export const MOCK_CALENDAR_EVENTS: any[] = [
  // Calendar events use moment.utc() parsing in TripCalendar for UTC consistency
  // start/end are converted to Date objects via moment.utc().toDate()
  {
    id: 'evt-trip-001',
    driverId: 'drv-001',
    driverName: 'James Mitchell',
    tripId: 'trip-001',
    title: 'James Mitchell: Apex Warehouse → Client A',
    start: new Date(todayStart.getTime() + 8 * 60 * 60000),
    end: new Date(todayStart.getTime() + 8 * 60 * 60000 + 45 * 60000),
    status: 'in_progress',
    color: '#1565C0',
  },
  {
    id: 'evt-trip-002',
    driverId: 'drv-003',
    driverName: 'Marcus Johnson',
    tripId: 'trip-002',
    title: 'Marcus Johnson: Apex Warehouse NJ → Client C',
    start: new Date(todayStart.getTime() + 9 * 60 * 60000),
    end: new Date(todayStart.getTime() + 10 * 60 * 60000 + 15 * 60000),
    status: 'in_progress',
    color: '#00695C',
  },
  {
    id: 'evt-trip-003',
    driverId: 'drv-002',
    driverName: 'Sarah Chen',
    tripId: 'trip-003',
    title: 'Sarah Chen: Apex Warehouse → Client B',
    start: new Date(todayStart.getTime() + 13 * 60 * 60000),
    end: new Date(todayStart.getTime() + 13 * 60 * 60000 + 25 * 60000),
    status: 'scheduled',
    color: '#1565C0',
  },
];

export const MOCK_STATS: any = {
  totalDrivers: 6,
  activeTrips: 2,
  availableDrivers: 2,
  completedToday: 0,
  totalDistanceToday: 43.7,
  totalRevenueToday: 201.25,
};

export const getDriverById = (id: string) => MOCK_DRIVERS.find((d) => d.id === id);
export const getTripById = (id: string) => MOCK_TRIPS.find((t) => t.id === id);
export const getTripsByDriverId = (driverId: string) => MOCK_TRIPS.filter((t) => t.driverId === driverId);
export const getActiveTrips = () => MOCK_TRIPS.filter((t) => t.status === 'in_progress');
export const getScheduledTrips = () => MOCK_TRIPS.filter((t) => t.status === 'scheduled');
export const getCompletedTrips = () => MOCK_TRIPS.filter((t) => t.status === 'completed');

export const STATUS_LABELS: Record<string, string> = {
  available: 'Available',
  on_trip: 'On Trip',
  offline: 'Offline',
  break: 'On Break',
};

export const STATUS_COLORS: Record<string, string> = {
  available: '#2E7D32',
  on_trip: '#1565C0',
  offline: '#757575',
  break: '#F57F17',
};

export const TRIP_STATUS_LABELS: Record<string, string> = {
  scheduled: 'Scheduled',
  in_progress: 'In Progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
};