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
  insertTrip,
  updateTripRow,
} from '../lib/supabaseApi';
import { ensureUuid } from '../lib/supabaseMappers';

interface TripsContextType {
  trips: Trip[];
  drivers: Driver[];
  loading: boolean;
  error: string | null;
  addTrip: (trip: Trip) => void;
  updateTrip: (trip: Trip) => void;
  deleteTrip: (tripId: string) => void;
  getTripsByDriver: (driverId: string) => Trip[];
  refreshDriverLocations: () => void;
  reload: () => void;
}

const TripsContext = createContext<TripsContextType | undefined>(undefined);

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

export function TripsProvider({ children }: { children: ReactNode }) {
  const { company, usingSupabase } = useAuth();
  const [trips, setTrips] = useState<Trip[]>(() => (isSupabaseConfigured() ? [] : readLocalTrips()));
  const [drivers, setDrivers] = useState<Driver[]>(() =>
    isSupabaseConfigured() ? [] : readLocalDrivers(),
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Persist mock mode only — Supabase is source of truth when configured.
  useEffect(() => {
    if (usingSupabase) return;
    localStorage.setItem('trucktrack_trips', JSON.stringify(trips));
    localStorage.setItem('trucktrack_drivers', JSON.stringify(drivers));
  }, [trips, drivers, usingSupabase]);

  const loadFromSupabase = useCallback(async (companyId: string) => {
    setLoading(true);
    setError(null);
    try {
      const [nextDrivers, nextTrips] = await Promise.all([
        fetchDrivers(companyId),
        fetchTrips(companyId),
      ]);
      setDrivers(nextDrivers);
      setTrips(nextTrips);
    } catch (err) {
      console.error('Failed to load fleet from Supabase', err);
      setError(err instanceof Error ? err.message : 'Failed to load fleet data');
    } finally {
      setLoading(false);
    }
  }, []);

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
    void loadFromSupabase(company.id);
  }, [company?.id, usingSupabase, loadFromSupabase]);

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
          setTrips((prev) => [...prev, saved]);
        } catch (err) {
          console.error('insertTrip failed', err);
          setError(err instanceof Error ? err.message : 'Failed to create trip');
        }
      })();
      return;
    }

    setTrips((prev) => [...prev, withIds]);
  };

  const updateTrip = (trip: Trip) => {
    const next = { ...trip, updatedAt: new Date().toISOString() };
    if (usingSupabase) {
      void (async () => {
        try {
          const saved = await updateTripRow(next);
          setTrips((prev) => prev.map((t) => (t.id === saved.id ? saved : t)));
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
    if (usingSupabase) {
      void (async () => {
        try {
          await deleteTripRow(tripId);
          setTrips((prev) => prev.filter((t) => t.id !== tripId));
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
      void (async () => {
        try {
          const pings = await fetchLatestLocations(company.id);
          const byId = new Map(pings.map((p) => [p.driver_id, p]));
          setDrivers((prev) =>
            prev.map((driver) => {
              const ping = byId.get(driver.id);
              if (!ping) return { ...driver, updatedAt: new Date().toISOString() };
              return {
                ...driver,
                updatedAt: new Date().toISOString(),
                currentLocation: {
                  latitude: ping.latitude,
                  longitude: ping.longitude,
                  accuracy: ping.accuracy ?? undefined,
                  timestamp: ping.recorded_at,
                },
              };
            }),
          );
        } catch (err) {
          console.error('refreshDriverLocations failed', err);
          setError(err instanceof Error ? err.message : 'Failed to refresh locations');
        }
      })();
      return;
    }

    // Mock mode: jitter active drivers slightly.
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
        addTrip,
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
