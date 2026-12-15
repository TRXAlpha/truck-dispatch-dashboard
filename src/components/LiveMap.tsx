import React, { useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, CircleMarker, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Box, Typography, Chip, Avatar, Button, Tooltip, IconButton } from '@mui/material';
import { DirectionsCar, LocalShipping, LocationOn, MyLocation, ZoomIn, ZoomOut, Layers, Refresh } from '@mui/icons-material';
import { Driver, Trip, Location as LocationType, MapMarker } from '../types';
import { STATUS_COLORS } from '../data/mockData';
import 'leaflet/dist/leaflet.css';

const DEFAULT_CENTER: [number, number] = [40.7589, -73.9851];
const DEFAULT_ZOOM = 11;

const carIcon = new L.DivIcon({
  className: 'custom-car-icon',
  html: `<div style="background:#1565C0;width:32px;height:32px;border-radius:50%;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 8px rgba(0,0,0,0.3);border:3px solid white"><svg width="18" height="18" viewBox="0 0 24 24" fill="white"><path d="M18.92 6.01C18.72 5.42 18.16 5 17.5 5H6.5C5.84 5 5.28 5.42 5.07 6.01L3 12V20H5V14H7V20H17V14H19V20H21V12L18.92 6.01M17 18H7V14H17V18M19 18H5V12H19V18Z"/></svg></div>`,
  iconSize: [32, 32],
  iconAnchor: [16, 16],
});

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

const currentLocationIcon = new L.DivIcon({
  className: 'custom-current-icon',
  html: `<div style="background:#F57F17;width:24px;height:24px;border-radius:50%;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 8px rgba(0,0,0,0.3);border:2px solid white"><svg width="14" height="14" viewBox="0 0 24 24" fill="white"><path d="M12 8C9.79 8 8 9.79 8 12S9.79 16 12 16 16 14.21 16 12 14.21 8 12 8ZM12 10C10.9 10 10 10.9 10 12S10.9 14 12 14 14 13.1 14 12 13.1 10 12 10Z"/></svg></div>`,
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

interface MapMarkersProps {
  drivers: Driver[];
  trips: Trip[];
  selectedDriverId?: string;
  focusedTripId?: string;
  onMarkerClick: (marker: MapMarker) => void;
  onFocusedPickupMarker?: (marker: any) => void;
}

const MapMarkers: React.FC<MapMarkersProps> = ({ drivers, trips, selectedDriverId, focusedTripId, onMarkerClick, onFocusedPickupMarker }) => {
  const activeTrips = trips.filter(t => t.status === 'in_progress');
  const focusedTrip = focusedTripId ? trips.find(t => t.id === focusedTripId) : undefined;
  const focusedIsActive = !!focusedTrip && focusedTrip.status === 'in_progress';
  const visibleTrips = focusedTrip && !focusedIsActive ? [...activeTrips, focusedTrip] : activeTrips;

  const renderTrip = (trip: Trip) => {
    const isFocused = trip.id === focusedTripId;
    const routePts: [number, number][] =
      trip.routePoints && trip.routePoints.length > 1
        ? trip.routePoints.map(p => [p.latitude, p.longitude] as [number, number])
        : [
            [trip.startLocation.latitude, trip.startLocation.longitude],
            [trip.endLocation.latitude, trip.endLocation.longitude],
          ];

    return (
      <React.Fragment key={trip.id}>
        <Marker
          key={`pickup-${trip.id}`}
          position={[trip.startLocation.latitude, trip.startLocation.longitude]}
          icon={pickupIcon}
          zIndexOffset={isFocused ? 1000 : 0}
          ref={(marker) => {
            if (isFocused) onFocusedPickupMarker?.(marker);
          }}
        >
          <Popup>
            <Box sx={{ p: 1, minWidth: 180 }}>
              <Typography variant="caption" color="text.secondary" gutterBottom>PICKUP</Typography>
              <Typography variant="body2" sx={{ fontWeight: 500 }}>{trip.startLocation.address}</Typography>
              <Typography variant="caption" color="text.secondary">
                Distance: {trip.distanceKm.toFixed(1)} km
              </Typography>
            </Box>
          </Popup>
        </Marker>

        <Marker
          key={`delivery-${trip.id}`}
          position={[trip.endLocation.latitude, trip.endLocation.longitude]}
          icon={deliveryIcon}
          zIndexOffset={isFocused ? 1000 : 0}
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

        <Polyline
          key={`route-${trip.id}`}
          positions={routePts}
          color={isFocused ? '#F57F17' : '#1565C0'}
          weight={isFocused ? 5 : 3}
          opacity={isFocused ? 0.95 : 0.6}
          dashArray={isFocused ? undefined : '8, 12'}
          lineCap="round"
          lineJoin="round"
        />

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
        return (
          <Marker
            key={driver.id}
            position={[driver.currentLocation.latitude, driver.currentLocation.longitude]}
            icon={isSelected ? currentLocationIcon : carIcon}
            zIndexOffset={isSelected ? 1000 : 0}
          >
            <Popup
              autoClose={false}
              closeOnClick={false}
              offset={[0, -16]}
              className="custom-popup"
            >
              <Box sx={{ p: 1.5, minWidth: 200 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>{driver.name}</Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                  {driver.vehicleId} • {driver.status.replace('_', ' ')}
                </Typography>
                <Typography variant="caption" sx={{ display: 'block', mt: 1 }}>
                  {driver.currentLocation?.address}
                </Typography>
                <Box sx={{ mt: 1.5, display: 'flex', gap: 1 }}>
                  <Button size="small" onClick={() => onMarkerClick({ id: driver.id, type: 'driver', position: [driver.currentLocation!.latitude, driver.currentLocation!.longitude], label: driver.name, driverId: driver.id })}>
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
  center: [number, number];
  zoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onCenter: () => void;
  onRefresh: () => void;
  showTraffic: boolean;
  onToggleTraffic: () => void;
}> = ({ center, zoom, onZoomIn, onZoomOut, onCenter, onRefresh, showTraffic, onToggleTraffic }) => {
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
      <Tooltip title={showTraffic ? 'Hide Traffic' : 'Show Traffic'}>
        <Button
          variant={showTraffic ? 'contained' : 'outlined'}
          size="small"
          onClick={onToggleTraffic}
          sx={{ minWidth: 36, borderRadius: 2 }}
        >
          <Layers fontSize="small" />
        </Button>
      </Tooltip>
    </Box>
  );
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
  pickupMarkerRef?: React.MutableRefObject<any>;
}> = ({ focusedTrip, pickupMarkerRef }) => {
  const map = useMap();
  const lastFocusedId = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (!focusedTrip) {
      lastFocusedId.current = undefined;
      return;
    }
    if (lastFocusedId.current === focusedTrip.id) return;
    lastFocusedId.current = focusedTrip.id;

    const points: [number, number][] = [];
    if (focusedTrip.routePoints && focusedTrip.routePoints.length > 1) {
      focusedTrip.routePoints.forEach(p => points.push([p.latitude, p.longitude]));
    } else {
      points.push(
        [focusedTrip.startLocation.latitude, focusedTrip.startLocation.longitude],
        [focusedTrip.endLocation.latitude, focusedTrip.endLocation.longitude],
      );
    }
    if (points.length === 0) return;

    const bounds = L.latLngBounds(points);
    map.fitBounds(bounds.pad(0.15), { maxZoom: 15, animate: true });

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
  }, [focusedTrip, map, pickupMarkerRef]);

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
}> = ({ drivers, trips, selectedDriverId, focusedTripId, onFocusedTripChange, onMarkerClick, onCenterMap }) => {
  const [center, setCenter] = useState<[number, number]>([40.7589, -73.9851]);
  const [zoom, setZoom] = useState(11);
  const [showTraffic, setShowTraffic] = useState(false);
  const mapRef = useRef<L.Map | null>(null);
  const focusedPickupRef = useRef<any>(null);

  const handleZoomIn = () => setZoom(z => Math.min(z + 1, 18));
  const handleZoomOut = () => setZoom(z => Math.max(z - 1, 3));
  const handleCenter = () => {
    const activeDrivers = drivers.filter(d => d.currentLocation && d.status !== 'offline');
    if (activeDrivers.length > 0) {
      const avgLat = activeDrivers.reduce((sum, d) => sum + (d.currentLocation?.latitude || 0), 0) / activeDrivers.length;
      const avgLng = activeDrivers.reduce((sum, d) => sum + (d.currentLocation?.longitude || 0), 0) / activeDrivers.length;
      setCenter([avgLat, avgLng]);
      setZoom(11);
    } else {
      setCenter([40.7589, -73.9851]);
      setZoom(11);
    }
  };
  const handleRefresh = () => {
    handleCenter();
  };

  const activeDrivers = drivers.filter(d => d.currentLocation && d.status !== 'offline');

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
        <TileLayer
          url={showTraffic
            ? 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
            : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'}
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          maxZoom={19}
        />
        {showTraffic && (
          <TileLayer
            url="https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://opentopomap.org">OpenTopoMap</a>'
            opacity={0.6}
          />
        )}
        <MapMarkers
          drivers={drivers}
          trips={trips}
          selectedDriverId={selectedDriverId}
          focusedTripId={focusedTripId}
          onMarkerClick={onMarkerClick}
          onFocusedPickupMarker={(marker) => { focusedPickupRef.current = marker; }}
        />
        <MapFocusController
          focusedTrip={focusedTripId ? trips.find(t => t.id === focusedTripId) : undefined}
          pickupMarkerRef={focusedPickupRef}
        />
      </MapContainer>

      <MapControls
        center={center}
        zoom={zoom}
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        onCenter={handleCenter}
        onRefresh={handleRefresh}
        showTraffic={showTraffic}
        onToggleTraffic={() => setShowTraffic(!showTraffic)}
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

      {activeDrivers.length === 0 && !focusedTripId && (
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
          <Typography variant="h6" color="text.secondary">No active drivers on map</Typography>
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