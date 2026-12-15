import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Trip, Driver } from '../types';
import { MOCK_TRIPS, MOCK_DRIVERS } from '../data/mockData';

interface TripsContextType {
  trips: Trip[];
  drivers: Driver[];
  addTrip: (trip: Trip) => void;
  updateTrip: (trip: Trip) => void;
  deleteTrip: (tripId: string) => void;
  getTripsByDriver: (driverId: string) => Trip[];
}

// Remove the old context, create fresh one
const TripsContext = createContext<TripsContextType | undefined>(undefined);

export function TripsProvider({ children }: { children: ReactNode }) {
  // Start with mock data as fallback, then sync with localStorage
  const [trips, setTrips] = useState<Trip[]>(() => {
    // Check localStorage first for real data, fall back to mock
    const saved = localStorage.getItem('trucktrack_trips');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.length > 0) {
          return parsed;
        }
      } catch {
        localStorage.removeItem('trucktrack_trips');
      }
    }
    return MOCK_TRIPS;
  });
  const [drivers, setDrivers] = useState<Driver[]>(() => {
    const saved = localStorage.getItem('trucktrack_drivers');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.length > 0) {
          return parsed;
        }
      } catch {
        localStorage.removeItem('trucktrack_drivers');
      }
    }
    return MOCK_DRIVERS;
  });

  // Sync with localStorage on state changes
  useEffect(() => {
    localStorage.setItem('trucktrack_trips', JSON.stringify(trips));
    localStorage.setItem('trucktrack_drivers', JSON.stringify(drivers));
  }, [trips, drivers]);

  const saveToStorage = (newTrips: Trip[], newDrivers: Driver[]) => {
    setTrips(newTrips);
    setDrivers(newDrivers);
  };

  const addTrip = (trip: Trip) => {
    setTrips(prev => {
      const updated = [...prev, trip];
      saveToStorage(updated, drivers);
      return updated;
    });
  };

  const updateTrip = (trip: Trip) => {
    setTrips(prev => {
      const updated = prev.map(t => t.id === trip.id ? trip : t);
      saveToStorage(updated, drivers);
      return updated;
    });
  };

  const deleteTrip = (tripId: string) => {
    setTrips(prev => {
      const updated = prev.filter(t => t.id !== tripId);
      saveToStorage(updated, drivers);
      return updated;
    });
  };

  const getTripsByDriver = (driverId: string) => {
    return trips.filter(t => t.driverId === driverId);
  };

  return (
    <TripsContext.Provider value={{ trips, drivers, addTrip, updateTrip, deleteTrip, getTripsByDriver }}>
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