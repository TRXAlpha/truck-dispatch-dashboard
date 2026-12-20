import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { Trip, Driver } from '../types';
import { MOCK_TRIPS, MOCK_DRIVERS } from '../data/mockData';
import { useAuth } from './useAuth';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  deleteTripRow,
  fetchDrivers,
  fetchLatestLocations,
  fetchTrips,
  insertDriver,
  insertTrip,
  updateDriverStatus,
  updateTripRow,
} from '../lib/supabaseApi';
import { ensureUuid } from '../lib/supabaseMappers';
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
  addDriver: (input: { name: string; phone: string; licenseNumber?: string }) => Promise<boolean>;
  updateTrip: (trip: Trip) => void;
  deleteTrip: (tripId: string) => void;
  getTripsByDriver: (driverId: string) => Trip[];
  refreshDriverLocations: () => void;
  reload: () => void;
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

  const addDriver = async (input: { name: string; phone: string; licenseNumber?: string }) => {
    const companyId = company?.id;
    if (!input.name.trim() || !input.phone.trim()) return false;

    if (usingSupabase && companyId) {
      try {
        const saved = await insertDriver({
          companyId,
          name: input.name,
          phone: input.phone,
          licenseNumber: input.licenseNumber,
        });
        setDrivers((prev) => [...prev, saved].sort((a, b) => a.name.localeCompare(b.name)));
        setLastSyncedAt(new Date().toISOString());
        return true;
      } catch (err) {
        console.error('insertDriver failed', err);
        setError(err instanceof Error ? err.message : 'Failed to add driver');
        return false;
      }
    }

    const now = new Date().toISOString();
    const local: Driver = {
      id: `drv-${Date.now()}`,
      companyId: companyId || 'comp-001',
      name: input.name.trim(),
      phone: input.phone.trim(),
      licenseNumber: input.licenseNumber?.trim() || '',
      licenseExpiry: '',
      status: 'available',
      createdAt: now,
      updatedAt: now,
    };
    setDrivers((prev) => [...prev, local]);
    return true;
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
