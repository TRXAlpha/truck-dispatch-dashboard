import React, { useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, CircleMarker, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Box, Typography, Button, Tooltip } from '@mui/material';
import { DirectionsCar, LocationOn, MyLocation, ZoomIn, ZoomOut, Refresh } from '@mui/icons-material';
import { Driver, Trip, Location as LocationType, MapMarker, DriverStatus } from '../types';
import { STATUS_COLORS, STATUS_LABELS } from '../data/mockData';
import 'leaflet/dist/leaflet.css';

const DEFAULT_CENTER: [number, number] = [40.7589, -73.9851];
const DEFAULT_ZOOM = 11;

export type MapViewCommandType = 'center' | 'refresh' | 'zoomIn' | 'zoomOut';

export interface MapViewCommand {
  type: MapViewCommandType;
  id: number;
}

function fitMapToDrivers(map: L.Map, drivers: Driver[]) {
  const located = drivers.filter((d) => d.currentLocation);
  if (located.length === 0) {
    map.setView(DEFAULT_CENTER, DEFAULT_ZOOM, { animate: true });
    return;
  }
  if (located.length === 1) {
    const loc = located[0].currentLocation!;
    map.setView([loc.latitude, loc.longitude], 13, { animate: true });
    return;
  }
  const bounds = L.latLngBounds(
    located.map((d) => [d.currentLocation!.latitude, d.currentLocation!.longitude] as [number, number]),
  );
  map.fitBounds(bounds.pad(0.2), { maxZoom: 13, animate: true });
}

const CAR_SVG = `<svg width="18" height="18" viewBox="0 0 24 24" fill="white"><path d="M18.92 6.01C18.72 5.42 18.16 5 17.5 5H6.5C5.84 5 5.28 5.42 5.07 6.01L3 12V20H5V14H7V20H17V14H19V20H21V12L18.92 6.01M17 18H7V14H17V18M19 18H5V12H19V18Z"/></svg>`;

const driverIconCache = new Map<string, L.DivIcon>();

function createDriverIcon(status: DriverStatus, selected = false): L.DivIcon {
  const key = `${status}:${selected ? '1' : '0'}`;
  const cached = driverIconCache.get(key);
  if (cached) return cached;

  const color = STATUS_COLORS[status] || STATUS_COLORS.offline;
  const size = selected ? 36 : 32;
  const opacity = status === 'offline' ? 0.8 : 1;
  const border = selected ? '3px solid #FFD54F' : '3px solid white';
  const icon = new L.DivIcon({
    className: 'custom-driver-icon',
    html: `<div style="background:${color};opacity:${opacity};width:${size}px;height:${size}px;border-radius:50%;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 8px rgba(0,0,0,0.35);border:${border}">${CAR_SVG}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
  driverIconCache.set(key, icon);
  return icon;
}

const pickupIcon = new L.DivIcon({
  className: 'custom-pickup-icon',
  html: `<div style="background:#00695C;width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 8px rgba(0,0,0,0.3);border:2px solid white"><svg width="16" height="16" viewBox="0 0 24 24" fill="white"><path d="M20 8H4V6H20V8ZM20 14H4V12H20V14ZM20 20H4V18H20V20Z"/></svg></div>`,
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});

const deliveryIcon = new L.DivIcon({
  className: 'custom-delivery-icon',
  html: `<div style="background:#C62828;width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 8px rgba(0,0,0,0.3);border:2px solid white"><svg width="16" height="16" viewBox="0 0 24 24" fill="white"><path d="M12 2C8.13 2 5 5.13 5 9C5 14.25 12 22 12 22S19 14.25 19 9C19 5.13 15.87 2 12 2ZM12 11.5C10.23 11.5 9 10.27 9 8.5S10.23 5.5 12 5.5 15 6.73 15 8.5 13.77 11.5 12 11.5Z"/></svg></div>`,
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});

function formatElapsed(iso?: string): string {
  if (!iso) return 'Unknown duration';
  const ms = Date.now() - new Date(iso).getTime();
  if (Number.isNaN(ms) || ms < 0) return 'Just now';
  const mins = Math.floor(ms / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) {
    const rem = mins % 60;
    return rem ? `${hours}h ${rem}m` : `${hours}h`;
  }
  const days = Math.floor(hours / 24);
  const remHours = hours % 24;
  return remHours ? `${days}d ${remHours}h` : `${days}d`;
}

function fallbackRoute(trip: Trip): [number, number][] {
  if (trip.routePoints && trip.routePoints.length > 1) {
    return trip.routePoints.map((p) => [p.latitude, p.longitude] as [number, number]);
  }
  return [
    [trip.startLocation.latitude, trip.startLocation.longitude],
    [trip.endLocation.latitude, trip.endLocation.longitude],
  ];
}

async function fetchRoadRoute(start: LocationType, end: LocationType): Promise<[number, number][]> {
  const url =
    `https://router.project-osrm.org/route/v1/driving/` +
    `${start.longitude},${start.latitude};${end.longitude},${end.latitude}` +
    `?overview=full&geometries=geojson`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`OSRM ${res.status}`);
  const data = await res.json();
  const coords = data.routes?.[0]?.geometry?.coordinates as [number, number][] | undefined;
  if (!coords?.length) throw new Error('No route geometry');
  return coords.map(([lng, lat]) => [lat, lng] as [number, number]);
}

interface MapMarkersProps {
  drivers: Driver[];
  trips: Trip[];
  selectedDriverId?: string;
  focusedTripId?: string;
  roadRoutes: Record<string, [number, number][]>;
  onMarkerClick: (marker: MapMarker) => void;
  onPickupClick: (tripId: string) => void;
  onFocusedPickupMarker?: (marker: any) => void;
}

const MapMarkers: React.FC<MapMarkersProps> = ({
  drivers,
  trips,
  selectedDriverId,
  focusedTripId,
  roadRoutes,
  onMarkerClick,
  onPickupClick,
  onFocusedPickupMarker,
}) => {
  const activeTrips = trips.filter((t) => t.status === 'in_progress');
  const focusedTrip = focusedTripId ? trips.find((t) => t.id === focusedTripId) : undefined;
  const focusedIsActive = !!focusedTrip && focusedTrip.status === 'in_progress';
  const visibleTrips = focusedTrip && !focusedIsActive ? [...activeTrips, focusedTrip] : activeTrips;

  const renderTrip = (trip: Trip) => {
    const isFocused = trip.id === focusedTripId;
    const routePts = isFocused && roadRoutes[trip.id]?.length
      ? roadRoutes[trip.id]
      : fallbackRoute(trip);

    return (
      <React.Fragment key={trip.id}>
        <Marker
          key={`pickup-${trip.id}`}
          position={[trip.startLocation.latitude, trip.startLocation.longitude]}
          icon={pickupIcon}
          zIndexOffset={isFocused ? 2500 : 1800}
          eventHandlers={{
            click: (event) => {
              L.DomEvent.stopPropagation(event.originalEvent);
              onPickupClick(trip.id);
            },
          }}
          ref={(marker) => {
            if (isFocused) onFocusedPickupMarker?.(marker);
          }}
        >
          <Popup>
            <Box sx={{ p: 1, minWidth: 180 }}>
              <Typography variant="caption" color="text.secondary" gutterBottom>PICKUP</Typography>
              <Typography variant="body2" sx={{ fontWeight: 500 }}>{trip.startLocation.address}</Typography>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                Distance: {trip.distanceKm.toFixed(1)} km
              </Typography>
              <Typography variant="caption" color="primary" sx={{ display: 'block', mt: 0.5 }}>
                Click to show road to delivery
              </Typography>
            </Box>
          </Popup>
        </Marker>

        <Marker
          key={`delivery-${trip.id}`}
          position={[trip.endLocation.latitude, trip.endLocation.longitude]}
          icon={deliveryIcon}
          zIndexOffset={isFocused ? 2400 : 1700}
        >
          <Popup>
            <Box sx={{ p: 1, minWidth: 180 }}>
              <Typography variant="caption" color="text.secondary" gutterBottom>DELIVERY</Typography>
              <Typography variant="body2" sx={{ fontWeight: 500 }}>{trip.endLocation.address}</Typography>
              <Typography variant="caption" color="text.secondary">
                ETA: {new Date(trip.scheduledEndTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </Typography>
            </Box>
          </Popup>
        </Marker>

        {isFocused && (
          <Polyline
            key={`route-${trip.id}-${routePts.length}`}
            positions={routePts}
            pathOptions={{
              color: '#F57F17',
              weight: 6,
              opacity: 0.95,
              lineCap: 'round',
              lineJoin: 'round',
            }}
          />
        )}

        {isFocused && (
          <CircleMarker
            key={`focus-halo-${trip.id}`}
            center={[trip.startLocation.latitude, trip.startLocation.longitude]}
            radius={16}
            pathOptions={{ color: '#F57F17', weight: 2, fill: false, opacity: 0.9 }}
          />
        )}
      </React.Fragment>
    );
  };

  return (
    <>
      {drivers.map((driver) => {
        if (!driver.currentLocation) return null;
        const isSelected = selectedDriverId === driver.id;
        const statusLabel = STATUS_LABELS[driver.status] || driver.status;
        const lastSeen = driver.currentLocation.timestamp || driver.updatedAt;
        const elapsed = formatElapsed(lastSeen);
        const statusDetail =
          driver.status === 'offline'
            ? `Offline for ${elapsed}`
            : driver.status === 'break'
              ? `On break for ${elapsed}`
              : null;

        return (
          <Marker
            key={driver.id}
            position={[driver.currentLocation.latitude, driver.currentLocation.longitude]}
            icon={createDriverIcon(driver.status, isSelected)}
            zIndexOffset={isSelected ? 1000 : driver.status === 'offline' ? 100 : 500}
            opacity={driver.status === 'offline' ? 0.9 : 1}
          >
            <Popup
              autoClose={false}
              closeOnClick={false}
              offset={[0, -16]}
              className="custom-popup"
            >
              <Box sx={{ p: 1.5, minWidth: 200 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>{driver.name}</Typography>
                <Typography
                  variant="caption"
                  sx={{
                    display: 'inline-block',
                    mt: 0.5,
                    px: 1,
                    py: 0.25,
                    borderRadius: 1,
                    backgroundColor: `${STATUS_COLORS[driver.status]}22`,
                    color: STATUS_COLORS[driver.status],
                    fontWeight: 600,
                  }}
                >
                  {statusLabel}
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.75 }}>
                  {driver.vehicleId}
                </Typography>
                <Typography variant="caption" sx={{ display: 'block', mt: 1 }}>
                  {driver.status === 'offline' ? 'Last location: ' : ''}
                  {driver.currentLocation.address}
                </Typography>
                {statusDetail && (
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                    {statusDetail}
                  </Typography>
                )}
                <Box sx={{ mt: 1.5, display: 'flex', gap: 1 }}>
                  <Button
                    size="small"
                    onClick={() => onMarkerClick({
                      id: driver.id,
                      type: 'driver',
                      position: [driver.currentLocation!.latitude, driver.currentLocation!.longitude],
                      label: driver.name,
                      driverId: driver.id,
                    })}
                  >
                    View Details
                  </Button>
                </Box>
              </Box>
            </Popup>
          </Marker>
        );
      })}

      {visibleTrips.map(renderTrip)}
    </>
  );
};

const MapControls: React.FC<{
  onZoomIn: () => void;
  onZoomOut: () => void;
  onCenter: () => void;
  onRefresh: () => void;
}> = ({ onZoomIn, onZoomOut, onCenter, onRefresh }) => {
  return (
    <Box
      sx={{
        position: 'absolute',
        top: 16,
        right: 16,
        zIndex: 1000,
        display: 'flex',
        flexDirection: 'column',
        gap: 1,
      }}
    >
      <Tooltip title="Zoom In">
        <Button variant="outlined" size="small" onClick={onZoomIn} sx={{ minWidth: 36, borderRadius: 2 }}>
          <ZoomIn fontSize="small" />
        </Button>
      </Tooltip>
      <Tooltip title="Zoom Out">
        <Button variant="outlined" size="small" onClick={onZoomOut} sx={{ minWidth: 36, borderRadius: 2 }}>
          <ZoomOut fontSize="small" />
        </Button>
      </Tooltip>
      <Tooltip title="Center on Fleet">
        <Button variant="outlined" size="small" onClick={onCenter} sx={{ minWidth: 36, borderRadius: 2 }}>
          <MyLocation fontSize="small" />
        </Button>
      </Tooltip>
      <Tooltip title="Refresh Positions">
        <Button variant="outlined" size="small" onClick={onRefresh} sx={{ minWidth: 36, borderRadius: 2 }}>
          <Refresh fontSize="small" />
        </Button>
      </Tooltip>
    </Box>
  );
};

/** Apply page/floating map commands imperatively (react-leaflet center/zoom props are mount-only). */
const MapViewCommander: React.FC<{
  command: MapViewCommand | null;
  drivers: Driver[];
}> = ({ command, drivers }) => {
  const map = useMap();
  const lastId = useRef<number | null>(null);

  useEffect(() => {
    if (!command || lastId.current === command.id) return;
    lastId.current = command.id;

    if (command.type === 'zoomIn') {
      map.setZoom(Math.min(map.getZoom() + 1, 18));
      return;
    }
    if (command.type === 'zoomOut') {
      map.setZoom(Math.max(map.getZoom() - 1, 3));
      return;
    }

    fitMapToDrivers(map, drivers);
    window.setTimeout(() => map.invalidateSize({ animate: false }), 250);
  }, [command, drivers, map]);

  return null;
};

/** Fit once when the first driver GPS ping arrives (Supabase / Android phones). */
const FitFleetWhenLocated: React.FC<{ drivers: Driver[] }> = ({ drivers }) => {
  const map = useMap();
  const fitted = useRef(false);

  useEffect(() => {
    if (fitted.current) return;
    if (!drivers.some((d) => d.currentLocation)) return;
    fitted.current = true;
    fitMapToDrivers(map, drivers);
    window.setTimeout(() => map.invalidateSize({ animate: false }), 250);
  }, [drivers, map]);

  return null;
};

/** Keep Leaflet in sync when its flex/card container changes size. */
const InvalidateSizeOnResize: React.FC = () => {
  const map = useMap();

  useEffect(() => {
    const container = map.getContainer();
    const invalidate = () => map.invalidateSize({ animate: false });
    invalidate();

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', invalidate);
      return () => window.removeEventListener('resize', invalidate);
    }

    const observer = new ResizeObserver(() => invalidate());
    observer.observe(container);
    return () => observer.disconnect();
  }, [map]);

  return null;
};

/**
 * Imperatively moves the Leaflet map when a trip is focused.
 * react-leaflet's center/zoom props are initial-only, so panning/zooming
 * after mount requires useMap() — fit bounds to the trip first, then open
 * its pickup popup once the map has settled.
 */
const MapFocusController: React.FC<{
  focusedTrip?: Trip;
  roadRoute?: [number, number][];
  pickupMarkerRef?: React.MutableRefObject<any>;
}> = ({ focusedTrip, roadRoute, pickupMarkerRef }) => {
  const map = useMap();
  const lastFocusedKey = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (!focusedTrip) {
      lastFocusedKey.current = undefined;
      return;
    }

    const routeKey = `${focusedTrip.id}:${roadRoute?.length ?? 0}`;
    if (lastFocusedKey.current === routeKey) return;
    lastFocusedKey.current = routeKey;

    const points: [number, number][] = roadRoute?.length
      ? roadRoute
      : fallbackRoute(focusedTrip);
    if (points.length === 0) return;

    const bounds = L.latLngBounds(points);
    map.fitBounds(bounds.pad(0.15), { maxZoom: 15, animate: true });
    window.setTimeout(() => map.invalidateSize({ animate: false }), 300);

    let cancelled = false;
    const tryOpen = () => {
      if (cancelled) return true;
      const marker = pickupMarkerRef?.current;
      if (!marker) return false;
      // Prefer the Leaflet API; fall back to a DOM click on the icon element
      // (markers always open their popup on click).
      if (typeof marker.openPopup === 'function') {
        try { marker.openPopup(); return true; } catch { /* fall through */ }
      }
      const el: HTMLElement | undefined =
        (typeof marker.getElement === 'function' && marker.getElement()) ||
        (marker.dragging && marker.dragging._draggable && marker.dragging._draggable._element) ||
        undefined;
      if (el) {
        el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
        return true;
      }
      return false;
    };
    // Marker ref may mount a tick after fitBounds starts; retry briefly.
    const t1 = window.setTimeout(() => { if (!tryOpen()) window.setTimeout(tryOpen, 500); }, 650);
    const t2 = window.setTimeout(() => { if (!tryOpen()) window.setTimeout(tryOpen, 500); }, 1400);
    return () => {
      cancelled = true;
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [focusedTrip, roadRoute, map, pickupMarkerRef]);

  return null;
};

const MapAttribution: React.FC = () => (
  <Box
    sx={{
      position: 'absolute',
      bottom: 8,
      left: 8,
      zIndex: 1000,
      backgroundColor: 'rgba(255,255,255,0.9)',
      backdropFilter: 'blur(4px)',
      borderRadius: 1,
      p: 0.5,
      fontSize: '0.65rem',
      color: 'text.secondary',
      maxWidth: 200,
    }}
  >
    © OpenStreetMap contributors | TruckTrack Fleet Dashboard
  </Box>
);

export const LiveMap: React.FC<{
  drivers: Driver[];
  trips: Trip[];
  selectedDriverId?: string;
  focusedTripId?: string;
  onFocusedTripChange?: (tripId: string | undefined) => void;
  onMarkerClick: (marker: MapMarker) => void;
  onCenterMap: () => void;
  viewCommand?: MapViewCommand | null;
  onRefreshPositions?: () => void;
}> = ({
  drivers,
  trips,
  selectedDriverId,
  focusedTripId,
  onFocusedTripChange,
  onMarkerClick,
  onCenterMap,
  viewCommand = null,
  onRefreshPositions,
}) => {
  const [center] = useState<[number, number]>(DEFAULT_CENTER);
  const [zoom] = useState(DEFAULT_ZOOM);
  const [internalCommand, setInternalCommand] = useState<MapViewCommand | null>(null);
  const [roadRoutes, setRoadRoutes] = useState<Record<string, [number, number][]>>({});
  const mapRef = useRef<L.Map | null>(null);
  const focusedPickupRef = useRef<any>(null);
  const roadFetchedRef = useRef<Set<string>>(new Set());

  const driversOnMap = drivers.filter((d) => d.currentLocation);
  const activeCommand = viewCommand && (!internalCommand || viewCommand.id >= internalCommand.id)
    ? viewCommand
    : internalCommand;

  const fireCommand = (type: MapViewCommandType) => {
    setInternalCommand({ type, id: Date.now() });
  };

  const handleZoomIn = () => fireCommand('zoomIn');
  const handleZoomOut = () => fireCommand('zoomOut');
  const handleCenter = () => fireCommand('center');
  const handleRefresh = () => {
    onRefreshPositions?.();
    // Slight delay so marker positions update before fitting bounds.
    window.setTimeout(() => fireCommand('refresh'), 50);
  };

  const loadRoadRoute = async (trip: Trip, force = false) => {
    if (!force && roadFetchedRef.current.has(trip.id)) return;
    try {
      const points = await fetchRoadRoute(trip.startLocation, trip.endLocation);
      roadFetchedRef.current.add(trip.id);
      setRoadRoutes((prev) => ({ ...prev, [trip.id]: points }));
    } catch {
      setRoadRoutes((prev) => ({ ...prev, [trip.id]: prev[trip.id] ?? fallbackRoute(trip) }));
    }
  };

  const handlePickupClick = (tripId: string) => {
    const trip = trips.find((t) => t.id === tripId);
    if (!trip) return;
    // Show a route immediately, then upgrade to OSRM road geometry.
    setRoadRoutes((prev) => ({ ...prev, [tripId]: prev[tripId] ?? fallbackRoute(trip) }));
    onFocusedTripChange?.(tripId);
    void loadRoadRoute(trip);
  };

  useEffect(() => {
    if (!focusedTripId) return;
    const trip = trips.find((t) => t.id === focusedTripId);
    if (!trip) return;
    setRoadRoutes((prev) => ({ ...prev, [trip.id]: prev[trip.id] ?? fallbackRoute(trip) }));
    void loadRoadRoute(trip);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusedTripId, trips]);

  useEffect(() => {
    trips
      .filter((t) => t.status === 'in_progress')
      .forEach((trip) => {
        void loadRoadRoute(trip);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trips]);

  return (
    <Box
      sx={{
        position: 'relative',
        width: '100%',
        height: '100%',
        minHeight: 500,
        flex: 1,
        alignSelf: 'stretch',
        overflow: 'hidden',
        borderRadius: 'inherit',
      }}
    >
      <MapContainer
        center={center}
        zoom={zoom}
        zoomControl={false}
        scrollWheelZoom={true}
        ref={mapRef}
        style={{ width: '100%', height: '100%', minHeight: '100%' }}
        whenReady={() => {}}
      >
        <InvalidateSizeOnResize />
        <FitFleetWhenLocated drivers={drivers} />
        <MapViewCommander command={activeCommand} drivers={drivers} />
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          maxZoom={19}
        />
        <MapMarkers
          drivers={drivers}
          trips={trips}
          selectedDriverId={selectedDriverId}
          focusedTripId={focusedTripId}
          roadRoutes={roadRoutes}
          onMarkerClick={onMarkerClick}
          onPickupClick={handlePickupClick}
          onFocusedPickupMarker={(marker) => { focusedPickupRef.current = marker; }}
        />
        <MapFocusController
          focusedTrip={focusedTripId ? trips.find((t) => t.id === focusedTripId) : undefined}
          roadRoute={focusedTripId ? roadRoutes[focusedTripId] : undefined}
          pickupMarkerRef={focusedPickupRef}
        />
      </MapContainer>

      <MapControls
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        onCenter={handleCenter}
        onRefresh={handleRefresh}
      />

      <Box
        sx={{
          position: 'absolute',
          bottom: 8,
          left: 8,
          zIndex: 1000,
          backgroundColor: 'rgba(255,255,255,0.9)',
          backdropFilter: 'blur(4px)',
          borderRadius: 1,
          p: 0.5,
          fontSize: '0.65rem',
          color: 'text.secondary',
          maxWidth: 200,
        }}
      >
        © OpenStreetMap contributors | TruckTrack Fleet Dashboard
      </Box>

      {focusedTripId && (
        <Box
          sx={{
            position: 'absolute',
            top: 16,
            left: 16,
            zIndex: 1000,
            backgroundColor: 'background.paper',
            borderRadius: 2,
            boxShadow: 2,
            px: 1.5,
            py: 1,
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            maxWidth: 'calc(100% - 120px)',
          }}
        >
          <LocationOn sx={{ color: '#F57F17', flexShrink: 0 }} fontSize="small" />
          <Typography variant="body2" sx={{ fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {(() => {
              const t = trips.find(x => x.id === focusedTripId);
              return t ? `${t.startLocation.address?.split(',')[0] || 'Pickup'} → ${t.endLocation.address?.split(',')[0] || 'Delivery'}` : 'Trip on map';
            })()}
          </Typography>
          <Button size="small" onClick={() => onFocusedTripChange?.(undefined)}>
            Clear
          </Button>
        </Box>
      )}

      {driversOnMap.length === 0 && !focusedTripId && (
        <Box
          sx={{
            position: 'absolute',
            top: 0, left: 0, right: 0, bottom: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            backgroundColor: 'rgba(245,247,250,0.95)', zIndex: 100,
            flexDirection: 'column', gap: 2, p: 4, textAlign: 'center',
          }}
        >
          <Box sx={{ width: 64, height: 64, borderRadius: '50%', backgroundColor: 'primary.light', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <DirectionsCar fontSize="large" />
          </Box>
          <Typography variant="h6" color="text.secondary">No drivers on map</Typography>
          <Typography variant="body2" color="text.secondary">
            Drivers will appear here when they share their location
          </Typography>
          <Button variant="outlined" onClick={onCenterMap} startIcon={<MyLocation />}>
            Center Map
          </Button>
        </Box>
      )}
    </Box>
  );
};