/**
 * Turn a GPS ping into a place name the dispatcher can read.
 * Photon is used because the browser can call it directly and it returns
 * the village (Baldovinești), not only the commune.
 */

const cache = new Map<string, string>();
const inflight = new Map<string, Promise<string>>();
let chain: Promise<void> = Promise.resolve();

// 3 decimals = about 110 m. A moving truck then needs a new lookup only
// every few hundred metres, not on every GPS ping.
function cacheKey(latitude: number, longitude: number): string {
  return `${latitude.toFixed(3)},${longitude.toFixed(3)}`;
}

/** The place name if it is already known, else null. Never waits. */
export function cachedPlaceName(latitude: number, longitude: number): string | null {
  return cache.get(cacheKey(latitude, longitude)) ?? null;
}

export function coordinateLabel(latitude: number, longitude: number): string {
  return `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
}

function labelFromPhoton(properties: Record<string, unknown> | undefined): string | null {
  if (!properties) return null;
  const place = [properties.district, properties.locality, properties.city, properties.name]
    .find((value) => typeof value === 'string' && value.trim()) as string | undefined;
  const county = typeof properties.county === 'string' ? properties.county.trim() : '';
  if (place && county && place !== county) return `${place}, ${county}`;
  return place || county || null;
}

async function lookupPlace(latitude: number, longitude: number): Promise<string> {
  const fallback = coordinateLabel(latitude, longitude);
  const url =
    `https://photon.komoot.io/reverse?lat=${encodeURIComponent(String(latitude))}` +
    `&lon=${encodeURIComponent(String(longitude))}`;
  // A slow or blocked Photon server must not hold up the map.
  const response = await fetch(url, { signal: AbortSignal.timeout(3000) });
  if (!response.ok) return fallback;
  const data = (await response.json()) as {
    features?: Array<{ properties?: Record<string, unknown> }>;
  };
  return labelFromPhoton(data.features?.[0]?.properties) ?? fallback;
}

/** Resolve one coordinate. Repeated lookups of the same point reuse the cached name. */
export function resolvePlaceName(latitude: number, longitude: number): Promise<string> {
  const key = cacheKey(latitude, longitude);
  const cached = cache.get(key);
  if (cached) return Promise.resolve(cached);
  const pending = inflight.get(key);
  if (pending) return pending;

  const task = new Promise<string>((resolve) => {
    chain = chain
      .then(async () => {
        try {
          const label = await lookupPlace(latitude, longitude);
          cache.set(key, label);
          resolve(label);
        } catch {
          resolve(coordinateLabel(latitude, longitude));
        } finally {
          inflight.delete(key);
        }
      })
      .then(() => undefined);
  });
  inflight.set(key, task);
  return task;
}

/** Look up coordinates for a typed address. Returns null when Photon finds nothing. */
export async function geocodeAddress(query: string): Promise<{ latitude: number; longitude: number; address: string } | null> {
  const trimmed = query.trim();
  if (!trimmed) return null;
  const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(trimmed)}&limit=1`;
  const response = await fetch(url);
  if (!response.ok) return null;
  const data = (await response.json()) as {
    features?: Array<{
      geometry?: { coordinates?: [number, number] };
      properties?: Record<string, unknown>;
    }>;
  };
  const feature = data.features?.[0];
  const coordinates = feature?.geometry?.coordinates;
  if (!coordinates || coordinates.length < 2) return null;
  const [longitude, latitude] = coordinates;
  return {
    latitude,
    longitude,
    address: labelFromPhoton(feature?.properties) || trimmed,
  };
}

/** Fill driver.currentLocation.address with the place at that GPS point. */
export async function withPlaceNames<T extends { currentLocation?: { latitude: number; longitude: number; address?: string } }>(
  drivers: T[],
): Promise<T[]> {
  return Promise.all(
    drivers.map(async (driver) => {
      const location = driver.currentLocation;
      if (!location) return driver;
      const address = await resolvePlaceName(location.latitude, location.longitude);
      return {
        ...driver,
        currentLocation: { ...location, address },
      };
    }),
  );
}
