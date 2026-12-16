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
}> = ({ trips, driverId, onViewTrip, onShowTripOnMap }) => {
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
    () => trips.filter((t) => !driverId || t.driverId === driverId),
    [trips, driverId],
  );

  const currentSelectedTrip = selectedTrip
    ? trips.find((t) => t.id === selectedTrip.id) || selectedTrip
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
          backgroundColor: statusColors[trip.status],
          borderColor: statusColors[trip.status],
          textColor: '#FFFFFF',
          extendedProps: { tripId: trip.id, driverId: trip.driverId, status: trip.status },
        } as any;
      }),
    [filteredTrips, driverMap],
  );

  const handleEventClick = (info: any) => {
    const tripId = info.event.extendedProps?.tripId || info.event.id?.replace('evt-', '');
    const trip = trips.find((t) => t.id === tripId);
    if (!trip) return;
    if (onViewTrip) {
      onViewTrip(trip);
      return;
    }
    setSelectedTrip(trip);
  };

  const EventContent = (arg: any) => {
    const fcEvent = arg?.event || arg?.eventInfo?.event || arg || {};
    const tripId: string | undefined =
      fcEvent.extendedProps?.tripId || fcEvent.id?.replace(/^evt-/, '') || undefined;
    const trip = tripId ? trips.find((t) => t.id === tripId) : undefined;
    if (!trip) return null;

    const driverName = safeGetDriverName(trip.driverId, driverMap);
    const initials = driverName.split(' ').map((n: string) => n[0]).join('');
    const timeText: string = arg?.timeText || arg?.eventInfo?.timeText || '';
    const routeLabel = `${trip.startLocation.address?.split(',')[0] || 'Start'} → ${trip.endLocation.address?.split(',')[0] || 'End'}`;
    const statusColor = statusColors[trip.status];

    return (
      <Box
        sx={{
          px: 0.75,
          py: 0.5,
          display: 'flex',
          flexDirection: 'column',
          gap: 0.35,
          overflow: 'hidden',
          minHeight: 0,
          width: '100%',
          bgcolor: statusColor,
          color: '#FFFFFF',
          borderRadius: 1,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, minWidth: 0 }}>
          <Avatar
            sx={{
              width: 20,
              height: 20,
              fontSize: '0.6rem',
              fontWeight: 700,
              bgcolor: 'rgba(255,255,255,0.22)',
              color: '#FFFFFF',
              flexShrink: 0,
            }}
            aria-label={`Driver: ${driverName}`}
          >
            {initials}
          </Avatar>
          <Typography
            component="span"
            variant="caption"
            sx={{
              fontWeight: 700,
              fontSize: '0.68rem',
              color: '#FFFFFF',
              whiteSpace: 'nowrap',
            }}
          >
            {timeText || driverName}
          </Typography>
        </Box>
        <Typography
          component="span"
          variant="caption"
          sx={{
            fontSize: '0.68rem',
            lineHeight: 1.25,
            fontWeight: 500,
            color: 'rgba(255,255,255,0.95)',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            display: 'block',
          }}
          title={routeLabel}
        >
          {routeLabel}
        </Typography>
        <Chip
          label={TRIP_STATUS_LABELS[trip.status]}
          size="small"
          sx={{
            alignSelf: 'flex-start',
            height: 18,
            fontSize: '0.6rem',
            fontWeight: 700,
            bgcolor: 'rgba(255,255,255,0.22)',
            color: '#FFFFFF',
            border: 'none',
            '& .MuiChip-label': { px: 0.75, color: '#FFFFFF' },
          }}
          role="status"
          aria-label={`Trip ${TRIP_STATUS_LABELS[trip.status].toLowerCase()}`}
        />
      </Box>
    );
  };

  return (
    <Box
      className="trip-calendar"
      sx={{
        '& .fc': { minHeight: 560 },
      }}
    >
      <FullCalendar
        plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
        initialView="dayGridMonth"
        headerToolbar={{
          left: 'prev,next today',
          center: 'title',
          right: 'dayGridMonth,timeGridWeek,timeGridDay',
        }}
        buttonText={{
          today: 'Today',
          month: 'Month',
          week: 'Week',
          day: 'Day',
        }}
        events={events}
        eventClick={handleEventClick}
        eventContent={EventContent}
        height="auto"
        editable={false}
        dayMaxEvents={3}
      />

      <TripDetailDialog
        open={!!currentSelectedTrip}
        onClose={() => setSelectedTrip(null)}
        trip={currentSelectedTrip}
        driver={currentSelectedTrip ? driverMap[currentSelectedTrip.driverId] || null : null}
        onShowOnMap={onShowTripOnMap}
      />
    </Box>
  );
};
