import React, { useMemo, useState } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import { Box, Typography, Chip, Avatar } from '@mui/material';
import { Trip, TripStatus } from '../types';
import { TRIP_STATUS_LABELS } from '../data/mockData';
import { useTrips } from '../hooks/useTrips';
import { TripDetailDialog, TRIP_STATUS_COLORS } from './TripDetailDialog';
import moment from 'moment';

const statusColors: Record<TripStatus, string> = TRIP_STATUS_COLORS;

const safeGetDriverName = (driverId: string, driverMap: Record<string, any>): string => {
  const driver = driverMap[driverId];
  return driver?.name || 'Unknown Driver';
};

export const TripCalendar: React.FC<{
  trips: Trip[];
  driverId?: string;
  onViewTrip?: (trip: Trip) => void;
  onEditTrip?: (trip: any) => void;
  onDeleteTrip?: (tripId: string) => void;
  onShowTripOnMap?: (trip: Trip) => void;
}> = ({ trips, driverId, onViewTrip, onEditTrip, onDeleteTrip, onShowTripOnMap }) => {
  const { drivers } = useTrips();
  const [selectedTrip, setSelectedTrip] = useState<Trip | null>(null);

  const driverMap = useMemo(
    () =>
      drivers.reduce((acc, d) => {
        acc[d.id] = d;
        return acc;
      }, {} as Record<string, any>),
    [drivers],
  );

  const filteredTrips = useMemo(
    () => trips.filter(t => !driverId || t.driverId === driverId),
    [trips, driverId],
  );

  // Resolve selected trip against live trips so edits/deletes reflect immediately.
  const currentSelectedTrip = selectedTrip
    ? trips.find(t => t.id === selectedTrip.id) || selectedTrip
    : null;

  const events = useMemo(
    () =>
      filteredTrips.map((trip) => {
        const driverName = safeGetDriverName(trip.driverId, driverMap);
        return {
          id: `evt-${trip.id}`,
          tripId: trip.id,
          driverId: trip.driverId,
          driverName,
          title: `${driverName}: ${trip.startLocation.address?.split(',')[0] || 'Start'} → ${trip.endLocation.address?.split(',')[0] || 'End'}`,
          start: moment.utc(trip.scheduledStartTime).toDate(),
          end: moment.utc(trip.scheduledEndTime).toDate(),
          status: trip.status,
          color: statusColors[trip.status],
          extendedProps: { tripId: trip.id, driverId: trip.driverId, status: trip.status },
        } as any;
      }),
    [filteredTrips, driverMap],
  );

  const handleEventClick = (info: any) => {
    const tripId = info.event.extendedProps?.tripId || info.event.id?.replace('evt-', '');
    const trip = trips.find(t => t.id === tripId);
    if (!trip) return;
    // Parent owns the dialog when it provides onViewTrip (avoids duplicates).
    if (onViewTrip) {
      onViewTrip(trip);
      return;
    }
    setSelectedTrip(trip);
  };

  const EventContent = (arg: any) => {
    // FullCalendar via Preact passes the raw event API object; be defensive
    // about the exact shape across versions.
    const fcEvent = arg?.event || arg?.eventInfo?.event || arg || {};
    const tripId: string | undefined =
      fcEvent.extendedProps?.tripId || fcEvent.id?.replace(/^evt-/, '') || undefined;
    const trip = tripId ? trips.find(t => t.id === tripId) : undefined;
    if (!trip) return null;
    const ev: any = {
      id: fcEvent.id,
      tripId: trip.id,
      driverId: trip.driverId,
      driverName: safeGetDriverName(trip.driverId, driverMap),
      title: fcEvent.title || `${safeGetDriverName(trip.driverId, driverMap)} trip`,
      status: trip.status,
    };
    const driver = driverMap[ev.driverId];
    const timeText: string = arg?.timeText || arg?.eventInfo?.timeText || '';

    return (
      <Box sx={{ p: 1, display: 'flex', flexDirection: 'column', gap: 0.25, overflow: 'hidden', minHeight: 0, backgroundColor: 'transparent' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, overflow: 'hidden', flexShrink: 0 }}>
          <Avatar
            sx={{ width: 24, height: 24, fontSize: '0.65rem', fontWeight: 600 }}
            style={{ background: `hsl(${ev.driverId?.charCodeAt(0) * 10 % 360 || 0}, 60%, 45%)` }}
            aria-label={`Driver: ${safeGetDriverName(ev.driverId, driverMap)}`}
          >
            {safeGetDriverName(ev.driverId, driverMap)?.split(' ').map((n: string) => n[0]).join('')}
          </Avatar>
          <Typography
            variant="caption"
            sx={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontWeight: 500, fontSize: '0.7rem' }}
          >
            {timeText}
          </Typography>
        </Box>
        <Typography
          variant="caption"
          sx={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontSize: '0.7rem', lineHeight: 1.2, fontWeight: 400 }}
          title={ev.title}
        >
          {ev.title}
        </Typography>
        <Chip
          label={TRIP_STATUS_LABELS[ev.status]}
          size="small"
          variant="outlined"
          sx={{
            borderColor: `${statusColors[ev.status]}40`,
            color: statusColors[ev.status],
            fontSize: '0.6rem',
            height: 16,
            px: 0.5,
          }}
          role="status"
          aria-label={`Trip ${TRIP_STATUS_LABELS[ev.status].toLowerCase()}`}
        />
        {driver && (
          <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.6rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {driver.vehicleId || ''}
          </Typography>
        )}
      </Box>
    );
  };

  return (
    <>
      <FullCalendar
        plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
        initialView="dayGridMonth"
        headerToolbar={{
          left: 'prev,next today',
          center: 'title',
          right: 'dayGridMonth,timeGridWeek,timeGridDay',
        }}
        events={events}
        eventClick={handleEventClick}
        eventContent={EventContent}
        height="auto"
        editable={false}
      />

      <TripDetailDialog
        open={!!currentSelectedTrip}
        onClose={() => setSelectedTrip(null)}
        trip={currentSelectedTrip}
        driver={currentSelectedTrip ? driverMap[currentSelectedTrip.driverId] || null : null}
        onShowOnMap={onShowTripOnMap}
      />
    </>
  );
};
