import React from 'react';
import { Grid, Card, CardContent, Box, Typography, Chip, Tooltip } from '@mui/material';
import {
  DirectionsCar, LocalShipping, Person, CheckCircle, Speed, AttachMoney, TrendingUp
} from '@mui/icons-material';
import { DashboardStats } from '../types';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  color: string;
  subtitle?: string;
  trend?: { value: number; label: string };
}

const StatCard: React.FC<StatCardProps> = ({ title, value, icon, color, subtitle, trend }) => (
  <Card sx={{ height: '100%', transition: 'transform 0.2s, box-shadow 0.2s', '&:hover': { transform: 'translateY(-2px)', boxShadow: 3 } }}>
    <CardContent sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
        <Box sx={{ mb: 1 }}>
          <Box sx={{ width: 48, height: 48, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: 'auto', backgroundColor: `${color}15`, color: color }}>
            {icon}
          </Box>
        </Box>
        <Typography variant="overline" color="text.secondary" sx={{ mb: 0 }}>{title}</Typography>
        <Typography variant="h4" sx={{ fontWeight: 700, color: 'text.primary' }}>{value}</Typography>
        {subtitle && <Typography variant="caption" color="text.secondary" sx={{ mb: 0.5 }}>{subtitle}</Typography>}
        {trend && (
          <Tooltip title={`${trend.value > 0 ? '+' : ''}${trend.value}% vs yesterday`}>
            <Chip
              icon={trend.value >= 0 ? <TrendingUp /> : <TrendingUp style={{ transform: 'rotate(180deg)' }} />}
              label={`${trend.value > 0 ? '+' : ''}${trend.value}%`}
              size="small"
              color={trend.value >= 0 ? 'success' : 'error'}
              variant="outlined"
              sx={{ fontSize: '0.7rem', height: 20 }}
            />
          </Tooltip>
        )}
      </Box>
    </CardContent>
  </Card>
);

interface StatsCardsProps {
  stats: DashboardStats;
}

export const StatsCards: React.FC<StatsCardsProps> = ({ stats }) => (
  <Grid container spacing={3} sx={{ mb: 4 }}>
    <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
      <StatCard
        title="Total Drivers"
        value={stats.totalDrivers}
        icon={<DirectionsCar />}
        color="#1565C0"
        subtitle="Registered in fleet"
        trend={{ value: 2, label: 'vs last month' }}
      />
    </Grid>
    <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
      <StatCard
        title="Active Trips"
        value={stats.activeTrips}
        icon={<LocalShipping />}
        color="#00695C"
        subtitle="Currently in progress"
        trend={{ value: stats.activeTrips > 0 ? 12 : 0, label: 'vs avg' }}
      />
    </Grid>
    <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
      <StatCard
        title="Available Drivers"
        value={stats.availableDrivers}
        icon={<Person />}
        color="#2E7D32"
        subtitle="Ready for assignment"
        trend={{ value: -5, label: 'vs morning' }}
      />
    </Grid>
    <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
      <StatCard
        title="Completed Today"
        value={stats.completedToday}
        icon={<CheckCircle />}
        color="#F57F17"
        subtitle="Deliveries finished"
        trend={{ value: 15, label: 'vs yesterday' }}
      />
    </Grid>
    <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
      <StatCard
        title="Distance Today"
        value={`${stats.totalDistanceToday.toFixed(1)} km`}
        icon={<Speed />}
        color="#6A1B9A"
        subtitle="Total fleet distance"
        trend={{ value: 8, label: 'vs yesterday' }}
      />
    </Grid>
    <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
      <StatCard
        title="Revenue Today"
        value={`$${stats.totalRevenueToday.toFixed(2)}`}
        icon={<AttachMoney />}
        color="#1B5E20"
        subtitle="Estimated earnings"
        trend={{ value: 12, label: 'vs yesterday' }}
      />
    </Grid>
  </Grid>
);