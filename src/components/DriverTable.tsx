import React, { useState } from 'react';
import {
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Chip, Avatar, IconButton, Tooltip, Box, TextField, TablePagination,
  TableSortLabel, TableFooter, Typography
} from '@mui/material';
import { Search, DirectionsCar, Visibility } from '@mui/icons-material';
import { Driver, DriverStatus } from '../types';
import { STATUS_LABELS, STATUS_COLORS } from '../data/mockData';

interface DriverTableProps {
  drivers: Driver[];
  onViewDriver: (driver: Driver) => void;
  onAssignTrip: (driver: Driver) => void;
}

const statusOrder: Record<DriverStatus, number> = { on_trip: 0, available: 1, break: 2, offline: 3 };

export const DriverTable: React.FC<DriverTableProps> = ({ drivers, onViewDriver, onAssignTrip }) => {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [sortConfig, setSortConfig] = useState<{ key: keyof Driver; direction: 'asc' | 'desc' }>({ key: 'status', direction: 'asc' });

  const filteredDrivers = drivers
    .filter((d) =>
      d.name.toLowerCase().includes(search.toLowerCase()) ||
      d.phone.includes(search) ||
      d.status.toLowerCase().includes(search.toLowerCase()) ||
      d.currentLocation?.address?.toLowerCase().includes(search.toLowerCase())
    )
    .sort((a, b) => {
      const aVal = a[sortConfig.key];
      const bVal = b[sortConfig.key];
      if (sortConfig.key === 'status') {
        return sortConfig.direction === 'asc'
          ? statusOrder[a.status] - statusOrder[b.status]
          : statusOrder[b.status] - statusOrder[a.status];
      }
      if (typeof aVal === 'string' && typeof bVal === 'string') {
        return sortConfig.direction === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
      }
      return 0;
    });

  const paginatedDrivers = filteredDrivers.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

  const handleSort = (key: keyof Driver) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc',
    }));
  };

  const getStatusChip = (status: DriverStatus) => (
    <Chip
      label={STATUS_LABELS[status]}
      size="small"
      color="default"
      role="status"
      aria-label={`${STATUS_LABELS[status]} driver status`}
      sx={{
        backgroundColor: `${STATUS_COLORS[status]}15`,
        color: STATUS_COLORS[status],
        borderColor: `${STATUS_COLORS[status]}40`,
        fontWeight: 500,
      }}
    />
  );

  const getInitials = (name: string) => name.split(' ').map(n => n[0]).join('').toUpperCase();

  return (
    <Box sx={{ mx: 1 }}>
      <Box sx={{ mb: 2, display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
        <Box sx={{ position: 'relative', minWidth: 280, flexGrow: 1 }}>
          <Search color="action" sx={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
          <TextField
            placeholder="Search drivers..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(0); }}
            size="small"
            fullWidth
            sx={{ '& .MuiOutlinedInput-root': { paddingLeft: 40 } }}
            aria-label="Search drivers"
          />
        </Box>
      </Box>

      <TableContainer>
        <Table stickyHeader>
          <TableHead>
            <TableRow>
              <TableCell style={{ width: 60 }}>
                <TableSortLabel
                  active={sortConfig.key === 'status'}
                  direction={sortConfig.key === 'status' ? sortConfig.direction : 'asc'}
                  onClick={() => handleSort('status')}
                >
                  Status
                </TableSortLabel>
              </TableCell>
              <TableCell style={{ width: 200 }}>
                <TableSortLabel
                  active={sortConfig.key === 'name'}
                  direction={sortConfig.key === 'name' ? sortConfig.direction : 'asc'}
                  onClick={() => handleSort('name')}
                >
                  Driver
                </TableSortLabel>
              </TableCell>
              <TableCell>
                <TableSortLabel
                  active={sortConfig.key === 'currentLocation'}
                  direction={sortConfig.key === 'currentLocation' ? sortConfig.direction : 'asc'}
                  onClick={() => handleSort('currentLocation')}
                >
                  Current Location
                </TableSortLabel>
              </TableCell>
              <TableCell style={{ width: 140 }}>Phone</TableCell>
              <TableCell style={{ width: 100 }}>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {paginatedDrivers.map((driver) => (
              <TableRow
                key={driver.id}
                hover
                sx={{ '&:last-child td': { borderBottom: 0 }, cursor: 'pointer' }}
                onClick={() => onViewDriver(driver)}
              >
                <TableCell>{getStatusChip(driver.status)}</TableCell>
                <TableCell>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <Avatar sx={{ width: 36, height: 36, fontSize: '0.875rem', fontWeight: 600 }}>
                      {getInitials(driver.name)}
                    </Avatar>
                    <Box>
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>{driver.name}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {driver.vehicleId ? `Vehicle: ${driver.vehicleId}` : 'No vehicle assigned'}
                      </Typography>
                    </Box>
                  </Box>
                </TableCell>
                <TableCell>
                  {driver.currentLocation ? (
                    <Box>
                      <Typography variant="body2" sx={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{driver.currentLocation.address || 'Unknown'}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        Updated {new Date(driver.currentLocation.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </Typography>
                    </Box>
                  ) : (
                    <Typography variant="body2" color="text.secondary">No location data</Typography>
                  )}
                </TableCell>
                <TableCell>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Typography variant="body2">{driver.phone}</Typography>
                  </Box>
                </TableCell>
                <TableCell>
                  <Box sx={{ display: 'flex', gap: 0.5 }}>
                    <Tooltip title="View details">
                      <IconButton size="small" onClick={(e) => { e.stopPropagation(); onViewDriver(driver); }} aria-label="View driver details">
                        <Visibility fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    {driver.status === 'available' && (
                      <Tooltip title="Assign trip">
                        <IconButton size="small" onClick={(e) => { e.stopPropagation(); onAssignTrip(driver); }} aria-label="Assign trip to driver">
                          <DirectionsCar fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}
                  </Box>
                </TableCell>
              </TableRow>
            ))}
            {paginatedDrivers.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} sx={{ textAlign: 'center', py: 4, color: 'text.secondary' }}>
                  No drivers found matching your search.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
          <TableFooter>
            <TableRow>
              <TablePagination
                component="td"
                count={filteredDrivers.length}
                page={page}
                onPageChange={(_, newPage) => setPage(newPage)}
                rowsPerPage={rowsPerPage}
                onRowsPerPageChange={(e) => { setRowsPerPage(parseInt(e.target.value, 10)); setPage(0); }}
                rowsPerPageOptions={[5, 10, 25]}
                labelRowsPerPage="Per page"
                labelDisplayedRows={(paginationInfo) => `${paginationInfo.from}–${paginationInfo.to} of ${paginationInfo.count}`}
                sx={{ '& .MuiTablePagination-toolbar': { justifyContent: 'flex-end' }, '& .MuiSelect-root': { minWidth: 50 } }}
              />
            </TableRow>
          </TableFooter>
        </Table>
      </TableContainer>
    </Box>
  );
};