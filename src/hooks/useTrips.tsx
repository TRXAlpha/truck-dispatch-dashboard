import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { Trip, Driver } from '../types';
import { MOCK_TRIPS, MOCK_DRIVERS } from '../data/mockData';
import { useAuth } from './useAuth';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  deleteDriverRow,
  deleteTripRow,
  fetchDrivers,
  fetchLatestLocations,
  fetchTrips,
  insertDriver,
  insertTrip,
  updateDriverRow,
  updateDriverStatus,
  updateTripRow,
} from '../lib/supabaseApi';
import { ensureUuid } from '../lib/supabaseMappers';
import { normalizePhone, phoneDigits, phonesMatch } from '../lib/phone';
import { cachedPlaceName, coordinateLabel, resolvePlaceName } from '../lib/placeName';
import type { DbLatestLocation } from '../lib/supabaseTypes';
import { roadDistanceKm } from '../lib/roadDistance';

interface TripsContextType {
  trips: Trip[];
  drivers: Driver[];
  loading: boolean;
  error: string | null;
  lastSyncedAt: string | null;
  addTrip: (trip: Trip) => void;
  addDriver: (input: DriverInput) => Promise<DriverResult>;
  updateDriver: (driverId: string, input: DriverInput) => Promise<DriverResult>;
  removeDriver: (driverId: string) => Promise<DriverResult>;
  updateTrip: (trip: Trip) => void;
  deleteTrip: (tripId: string) => void;
  getTripsByDriver: (driverId: string) => Trip[];
  refreshDriverLocations: () => void;
  reload: () => void;
}

export interface DriverInput {
  name: string;
  phone: string;
  licenseNumber?: string;
}

/** driver on success, error (a sentence for the dispatcher) on failure. */
export interface DriverResult {
  driver?: Driver;
  error?: string;
}

/** Turn a Supabase/Postgres error into a sentence for the dispatcher. */
function friendlyDbError(err: unknown): string {
  const code = (err as { code?: string } | null)?.code;
  if (code === '23505') return 'A driver with this phone number already exists.';
  if (code === '42501') return 'The database refused the change. Sign out and sign in again.';
  return 'Could not save. Check the connection and try again.';
}

const TripsContext = createContext<TripsContextType | undefined>(undefined);
/** Trips, driver status and the rest: changes rarely. */
const FULL_POLL_MS = 10_000;
/** Latest GPS position of each driver: one small query, so poll it often. */
const LOCATION_POLL_MS = 2_000;

/** Use the place name if it is already known. Never waits for a lookup. */
function withKnownPlaceName(driver: Driver): Driver {
  const loc = driver.currentLocation;
  if (!loc) return driver;
  const name = cachedPlaceName(loc.latitude, loc.longitude);
  return name && name !== loc.address ? { ...driver, currentLocation: { ...loc, address: name } } : driver;
}

function pingTime(driver?: Driver): number {
  const t = driver?.currentLocation?.timestamp;
  return t ? Date.parse(t) : 0;
}

/** Put the latest GPS pings onto the drivers. Keeps a newer position if one is already shown. */
function applyPings(prev: Driver[], pings: DbLatestLocation[]): Driver[] {
  const byId = new Map(pings.map((p) => [p.driver_id, p]));
  return prev.map((driver) => {
    const ping = byId.get(driver.id);
    if (!ping || Date.parse(ping.recorded_at) <= pingTime(driver)) return driver;
    return withKnownPlaceName({
      ...driver,
      currentLocation: {
        latitude: ping.latitude,
        longitude: ping.longitude,
        accuracy: ping.accuracy ?? undefined,
        timestamp: ping.recorded_at,
        address: coordinateLabel(ping.latitude, ping.longitude),
      },
    });
  });
}

/** Replace a hand-entered distance with the current road distance and save it. */
async function correctTripDistances(trips: Trip[]): Promise<Trip[]> {
  return Promise.all(
    trips.map(async (trip) => {
      const roadKm = await roadDistanceKm(trip.startLocation, trip.endLocation);
      if (Math.abs(roadKm - trip.distanceKm) < 0.15) return trip;
      const corrected = { ...trip, distanceKm: roadKm, updatedAt: new Date().toISOString() };
      try {
        return await updateTripRow(corrected);
      } catch (err) {
        console.error('Could not save corrected trip distance', err);
        return corrected;
      }
    }),
  );
}

function readLocalTrips(): Trip[] {
  const saved = localStorage.getItem('trucktrack_trips');
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (parsed && parsed.length > 0) return parsed;
    } catch {
      localStorage.removeItem('trucktrack_trips');
    }
  }
  return MOCK_TRIPS;
}

function readLocalDrivers(): Driver[] {
  const saved = localStorage.getItem('trucktrack_drivers');
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (parsed && parsed.length > 0) return parsed;
    } catch {
      localStorage.removeItem('trucktrack_drivers');
    }
  }
  return MOCK_DRIVERS;
}

/** Apply dispatcher trip status onto the assigned driver's row. */
async function syncDriverForTrip(trip: Trip, previous?: Trip) {
  if (trip.status === 'in_progress') {
    await updateDriverStatus(trip.driverId, 'on_trip', trip.id);
    return;
  }
  if (trip.status === 'completed' || trip.status === 'cancelled') {
    await updateDriverStatus(trip.driverId, 'available', null);
    return;
  }
  if (previous && previous.driverId !== trip.driverId && previous.status === 'in_progress') {
    await updateDriverStatus(previous.driverId, 'available', null);
  }
}

export function TripsProvider({ children }: { children: ReactNode }) {
  const { company, usingSupabase } = useAuth();
  const [trips, setTrips] = useState<Trip[]>(() => (isSupabaseConfigured() ? [] : readLocalTrips()));
  const [drivers, setDrivers] = useState<Driver[]>(() =>
    isSupabaseConfigured() ? [] : readLocalDrivers(),
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);

  useEffect(() => {
    if (usingSupabase) return;
    localStorage.setItem('trucktrack_trips', JSON.stringify(trips));
    localStorage.setItem('trucktrack_drivers', JSON.stringify(drivers));
  }, [trips, drivers, usingSupabase]);

  /** Look up missing place names in the background, then show them. */
  const fillPlaceNames = useCallback((points: Array<{ latitude: number; longitude: number }>) => {
    for (const point of points) {
      if (cachedPlaceName(point.latitude, point.longitude)) continue;
      void resolvePlaceName(point.latitude, point.longitude).then(() => {
        setDrivers((prev) => prev.map(withKnownPlaceName));
      });
    }
  }, []);

  const pollLocations = useCallback(async (companyId: string) => {
    try {
      const pings = await fetchLatestLocations(companyId);
      setDrivers((prev) => applyPings(prev, pings));
      fillPlaceNames(pings);
      setLastSyncedAt(new Date().toISOString());
    } catch (err) {
      console.error('Location poll failed', err);
    }
  }, [fillPlaceNames]);

  const loadFromSupabase = useCallback(async (companyId: string, quiet = false) => {
    if (!quiet) setLoading(true);
    try {
      const [nextDrivers, fetchedTrips] = await Promise.all([
        fetchDrivers(companyId),
        fetchTrips(companyId),
      ]);
      const nextTrips = await correctTripDistances(fetchedTrips);
      // A location poll may have shown a newer position while this ran.
      setDrivers((prev) =>
        nextDrivers.map((driver) => {
          const shown = prev.find((d) => d.id === driver.id);
          const located = shown && pingTime(shown) > pingTime(driver)
            ? { ...driver, currentLocation: shown.currentLocation }
            : driver;
          return withKnownPlaceName(located);
        }),
      );
      fillPlaceNames(nextDrivers.flatMap((d) => (d.currentLocation ? [d.currentLocation] : [])));
      setTrips(nextTrips);
      setError(null);
      setLastSyncedAt(new Date().toISOString());
    } catch (err) {
      console.error('Failed to load fleet from Supabase', err);
      setError(err instanceof Error ? err.message : 'Failed to load fleet data');
    } finally {
      if (!quiet) setLoading(false);
    }
  }, [fillPlaceNames]);

  useEffect(() => {
    if (!usingSupabase) {
      setTrips(readLocalTrips());
      setDrivers(readLocalDrivers());
      return;
    }
    if (!company?.id) {
      setTrips([]);
      setDrivers([]);
      return;
    }
    const companyId = company.id;
    let stopped = false;
    let fullTimer: number | undefined;
    let locationTimer: number | undefined;

    // setTimeout after each poll ends, not setInterval: a slow network
    // never piles up overlapping requests. Hidden tabs skip the work.
    const fullLoop = async () => {
      if (!document.hidden) await loadFromSupabase(companyId, true);
      if (!stopped) fullTimer = window.setTimeout(fullLoop, FULL_POLL_MS);
    };
    const locationLoop = async () => {
      if (!document.hidden) await pollLocations(companyId);
      if (!stopped) locationTimer = window.setTimeout(locationLoop, LOCATION_POLL_MS);
    };
    const onVisible = () => {
      if (!document.hidden) void pollLocations(companyId);
    };

    void loadFromSupabase(companyId).then(() => {
      if (stopped) return;
      fullTimer = window.setTimeout(fullLoop, FULL_POLL_MS);
      locationTimer = window.setTimeout(locationLoop, LOCATION_POLL_MS);
    });
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      stopped = true;
      window.clearTimeout(fullTimer);
      window.clearTimeout(locationTimer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [company?.id, usingSupabase, loadFromSupabase, pollLocations]);

  const addTrip = (trip: Trip) => {
    const companyId = company?.id ?? trip.companyId;
    const withIds: Trip = {
      ...trip,
      id: ensureUuid(trip.id),
      companyId,
      createdAt: trip.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    if (usingSupabase) {
      void (async () => {
        try {
          const saved = await insertTrip(withIds);
          setTrips((prev) => [saved, ...prev.filter((t) => t.id !== saved.id)]);
          setLastSyncedAt(new Date().toISOString());
        } catch (err) {
          console.error('insertTrip failed', err);
          setError(err instanceof Error ? err.message : 'Failed to create trip');
        }
      })();
      return;
    }

    setTrips((prev) => [...prev, withIds]);
  };

  /**
   * Check a driver form before it is saved. Returns an error for the
   * dispatcher, or null. exceptId skips the driver being edited.
   */
  const driverInputError = (input: DriverInput, exceptId?: string): string | null => {
    if (!input.name.trim()) return 'Enter the driver name.';
    if (phoneDigits(input.phone).length < 9) return 'Enter a phone number with at least 9 digits.';
    const clash = drivers.find((d) => d.id !== exceptId && phonesMatch(d.phone, input.phone));
    if (clash) return `${clash.name} already uses this phone number. Each driver needs their own.`;
    return null;
  };

  const addDriver = async (input: DriverInput): Promise<DriverResult> => {
    const invalid = driverInputError(input);
    if (invalid) return { error: invalid };
    const clean = { ...input, name: input.name.trim(), phone: normalizePhone(input.phone) };
    const companyId = company?.id;

    if (usingSupabase && companyId) {
      try {
        const saved = await insertDriver({ companyId, ...clean });
        setDrivers((prev) => [...prev, saved].sort((a, b) => a.name.localeCompare(b.name)));
        setLastSyncedAt(new Date().toISOString());
        return { driver: saved };
      } catch (err) {
        console.error('insertDriver failed', err);
        return { error: friendlyDbError(err) };
      }
    }

    const now = new Date().toISOString();
    const local: Driver = {
      id: `drv-${Date.now()}`,
      companyId: companyId || 'comp-001',
      name: clean.name,
      phone: clean.phone,
      licenseNumber: clean.licenseNumber?.trim() || '',
      licenseExpiry: '',
      status: 'available',
      createdAt: now,
      updatedAt: now,
    };
    setDrivers((prev) => [...prev, local]);
    return { driver: local };
  };

  const updateDriver = async (driverId: string, input: DriverInput): Promise<DriverResult> => {
    const invalid = driverInputError(input, driverId);
    if (invalid) return { error: invalid };
    const clean = { ...input, name: input.name.trim(), phone: normalizePhone(input.phone) };

    if (usingSupabase) {
      try {
        const saved = await updateDriverRow(driverId, clean);
        setDrivers((prev) =>
          prev.map((d) => (d.id === driverId ? { ...saved, currentLocation: d.currentLocation } : d)),
        );
        return { driver: saved };
      } catch (err) {
        console.error('updateDriverRow failed', err);
        return { error: friendlyDbError(err) };
      }
    }

    let updated: Driver | undefined;
    setDrivers((prev) =>
      prev.map((d) => {
        if (d.id !== driverId) return d;
        updated = {
          ...d,
          name: clean.name,
          phone: clean.phone,
          licenseNumber: clean.licenseNumber?.trim() || '',
          updatedAt: new Date().toISOString(),
        };
        return updated;
      }),
    );
    return { driver: updated };
  };

  /**
   * Remove a driver. Refused only while the driver has a trip that is
   * scheduled or in progress. Finished trips do not block it, but the
   * database deletes them (and their GPS history) with the driver.
   */
  const removeDriver = async (driverId: string): Promise<DriverResult> => {
    const openTrips = trips.filter(
      (t) => t.driverId === driverId && (t.status === 'scheduled' || t.status === 'in_progress'),
    );
    if (openTrips.length > 0) {
      return {
        error: `This driver has ${openTrips.length} scheduled or active trip(s). Complete, cancel or reassign them first.`,
      };
    }
    if (usingSupabase) {
      try {
        await deleteDriverRow(driverId);
      } catch (err) {
        console.error('deleteDriverRow failed', err);
        return { error: friendlyDbError(err) };
      }
    }
    setDrivers((prev) => prev.filter((d) => d.id !== driverId));
    return {};
  };

  const updateTrip = (trip: Trip) => {
    const previous = trips.find((t) => t.id === trip.id);
    const next = { ...trip, updatedAt: new Date().toISOString() };
    if (usingSupabase) {
      void (async () => {
        try {
          const saved = await updateTripRow(next);
          await syncDriverForTrip(saved, previous);
          if (company?.id) await loadFromSupabase(company.id, true);
        } catch (err) {
          console.error('updateTrip failed', err);
          setError(err instanceof Error ? err.message : 'Failed to update trip');
        }
      })();
      return;
    }
    setTrips((prev) => prev.map((t) => (t.id === next.id ? next : t)));
  };

  const deleteTrip = (tripId: string) => {
    const existing = trips.find((t) => t.id === tripId);
    if (usingSupabase) {
      void (async () => {
        try {
          await deleteTripRow(tripId);
          if (existing) await updateDriverStatus(existing.driverId, 'available', null);
          setTrips((prev) => prev.filter((t) => t.id !== tripId));
          if (company?.id) await loadFromSupabase(company.id, true);
        } catch (err) {
          console.error('deleteTrip failed', err);
          setError(err instanceof Error ? err.message : 'Failed to delete trip');
        }
      })();
      return;
    }
    setTrips((prev) => prev.filter((t) => t.id !== tripId));
  };

  const getTripsByDriver = (driverId: string) => trips.filter((t) => t.driverId === driverId);

  const refreshDriverLocations = () => {
    if (usingSupabase && company?.id) {
      void pollLocations(company.id);
      return;
    }

    const now = new Date().toISOString();
    setDrivers((prev) => {
      const updated = prev.map((driver) => {
        if (!driver.currentLocation) return { ...driver, updatedAt: now };
        if (driver.status === 'offline') return { ...driver, updatedAt: now };
        const jitter = driver.status === 'on_trip' ? 0.0012 : 0.0004;
        return {
          ...driver,
          updatedAt: now,
          currentLocation: {
            ...driver.currentLocation,
            latitude: driver.currentLocation.latitude + (Math.random() - 0.5) * jitter,
            longitude: driver.currentLocation.longitude + (Math.random() - 0.5) * jitter,
            timestamp: now,
          },
        };
      });
      localStorage.setItem('trucktrack_drivers', JSON.stringify(updated));
      return updated;
    });
  };

  const reload = () => {
    if (usingSupabase && company?.id) void loadFromSupabase(company.id);
  };

  return (
    <TripsContext.Provider
      value={{
        trips,
        drivers,
        loading,
        error,
        lastSyncedAt,
        addTrip,
        addDriver,
        updateDriver,
        removeDriver,
        updateTrip,
        deleteTrip,
        getTripsByDriver,
        refreshDriverLocations,
        reload,
      }}
    >
      {children}
    </TripsContext.Provider>
  );
}

export function useTrips() {
  const context = useContext(TripsContext);
  if (!context) {
    throw new Error('useTrips must be used within TripsProvider');
  }
  return context;
}
