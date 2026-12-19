import type { Location } from '../types';

const distanceCache = new Map<string, number>();
const inflight = new Map<string, Promise<number>>();

function pointKey(lat: number, lng: number): string {
  return `${lat.toFixed(4)},${lng.toFixed(4)}`;
}

function routeKey(start: Location, end: Location): string {
  return `${pointKey(start.latitude, start.longitude)}>${pointKey(end.latitude, end.longitude)}`;
}

/** Straight-line fallback when the road router is unavailable. */
export function straightLineKm(start: Location, end: Location): number {
  const radiusKm = 6371;
  const dLat = ((end.latitude - start.latitude) * Math.PI) / 180;
  const dLng = ((end.longitude - start.longitude) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((start.latitude * Math.PI) / 180) *
      Math.cos((end.latitude * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return Math.round(radiusKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
}

async function fetchRoadKm(start: Location, end: Location): Promise<number> {
  const url =
    `https://router.project-osrm.org/route/v1/driving/` +
    `${start.longitude},${start.latitude};${end.longitude},${end.latitude}` +
    `?overview=false`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`OSRM ${response.status}`);
  const data = (await response.json()) as { routes?: Array<{ distance?: number }> };
  const meters = data.routes?.[0]?.distance;
  if (typeof meters !== 'number') throw new Error('No road distance');
  return Math.round((meters / 1000) * 10) / 10;
}

/** Driving distance in km. Falls back to the straight-line distance if routing fails. */
export function roadDistanceKm(start: Location, end: Location): Promise<number> {
  const key = routeKey(start, end);
  const cached = distanceCache.get(key);
  if (cached != null) return Promise.resolve(cached);
  const pending = inflight.get(key);
  if (pending) return pending;

  const task = fetchRoadKm(start, end)
    .catch(() => straightLineKm(start, end))
    .then((km) => {
      distanceCache.set(key, km);
      inflight.delete(key);
      return km;
    });
  inflight.set(key, task);
  return task;
}

export function remainingKmForStatus(
  status: string,
  plannedKm: number,
  drivenRemainingKm: number | null,
): number {
  if (status === 'completed' || status === 'cancelled') return 0;
  if (status === 'in_progress' && drivenRemainingKm != null) return drivenRemainingKm;
  return plannedKm;
}
