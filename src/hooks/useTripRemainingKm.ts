import { useEffect, useState } from 'react';
import type { Driver, Trip } from '../types';
import { remainingKmForStatus, roadDistanceKm } from '../lib/roadDistance';

/** Kilometres still left on a trip. In-progress trips use the driver's latest GPS. */
export function useTripRemainingKm(trip: Trip | null | undefined, driver?: Driver | null): number | null {
  const [remainingKm, setRemainingKm] = useState<number | null>(null);

  useEffect(() => {
    if (!trip) {
      setRemainingKm(null);
      return;
    }
    if (trip.status === 'completed' || trip.status === 'cancelled') {
      setRemainingKm(0);
      return;
    }
    const location = driver?.currentLocation;
    if (trip.status !== 'in_progress' || !location) {
      setRemainingKm(trip.distanceKm);
      return;
    }

    let cancelled = false;
    setRemainingKm(null);
    void roadDistanceKm(
      {
        latitude: location.latitude,
        longitude: location.longitude,
        timestamp: location.timestamp || new Date().toISOString(),
      },
      trip.endLocation,
    ).then((km) => {
      if (!cancelled) setRemainingKm(remainingKmForStatus(trip.status, trip.distanceKm, km));
    });
    return () => {
      cancelled = true;
    };
  }, [
    trip,
    trip?.id,
    trip?.status,
    trip?.distanceKm,
    trip?.endLocation.latitude,
    trip?.endLocation.longitude,
    driver?.currentLocation?.latitude,
    driver?.currentLocation?.longitude,
  ]);

  return remainingKm;
}
