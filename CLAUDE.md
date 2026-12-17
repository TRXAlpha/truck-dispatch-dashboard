# Trucking Dispatcher Dashboard

A Material Design 3 trucking dispatcher dashboard for fleet management with driver tracking, trip management, calendar view, and zero maintenance cost.

## Project Overview

The web dashboard (`src/`) uses Supabase when `VITE_SUPABASE_*` is set, otherwise mock/localStorage. No SMS notifications.

The repo also contains a prototype Android driver app (`android/`) and a local Supabase schema (`supabase/`); see `ANDROID_SUPABASE.md`. The web dashboard talks to the same Supabase project when `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` are set; otherwise it falls back to mock/localStorage.

## Technology Stack

- **React** + **TypeScript** + **Vite**
- **MUI v9** (Material Design 3) with light/dark theme support
- **Leaflet** + **OpenStreetMap** for maps
- **FullCalendar** for scheduling
- **LocalStorage** for all web data persistence
- **Vite dev server** on port 3000
- **Production build** → static `dist/` for free hosting

## Demo Credentials

- **Login**: APEX-2024 / 0729718100
- **Access**: http://localhost:3000 or http://10.231.8.61:3000

## Key Features

- Security code authentication (3 demo codes: APEX-2024, TRUCK-7890, HAUL-4455)
- GPS tracking simulation with live map
- Trip management (CRUD operations)
- Calendar view with driver schedules
- Dark mode toggle (instant switch via DarkModeContext)
- Stats cards with percentage chips
- Driver details and assignment
- Material Design 3 theming

## Project Structure

```
src/
├── components/     # UI components (StatsCards, DriverTable, LiveMap, TripCalendar, etc.)
├── hooks/         # Custom hooks (useTrips, useDarkMode, useAuth)
├── pages/         # Page components (Dashboard, Calendar, Login)
├── data/          # mockData.ts - all mock data and functions
├── types/         # TypeScript type definitions
├── theme/         # MUI theme configuration
└── App.tsx        # App wrapper with DarkModeProvider + TripsProvider
```

## Build & Development

```bash
# Install dependencies
npm install

# Development server (port 3000)
npm run dev

# Build for production (static dist/ for free hosting)
npm run build
```

## Current State

**Active Issues (from earlier work state):**
- Calendar consistently showing all driver trips (scheduled/in-progress/completed/cancelled)
- Driver detail dialog displaying assigned trips after creation
- Trip calendar integrating with live trips state (not just static mock data)
- Date/time handling: timezone consistency between events and calendar UI
- Driver data sync: using context drivers instead of static imports
- Accessibility: keyboard navigation, ARIA labels on event components
- Cross-page data consistency: Calendar (useTrips context) vs Dashboard (local state)

**Build Status:** ✅ Clean build passes

## Notes for Claude Code

- All data is mock/localStorage - no API calls to external services
- Security codes work: APEX-2024 / 0729718100 (and TRUCK-7890, HAUL-4455)
- Dark mode toggles instantaneously from Header and Settings
- Map renders without errors on Dashboard
- Do not mark packages as `external` in `vite.config.ts` - the static build has no import map, so externals break the whole app
- Production build generates static files in `dist/` suitable for free hosting

## For Model Context — Folder Hierarchy & Startup

### How to Start the Server & Keep It Running
```bash
# From the project root
npm install    # install dependencies (once)
npm run dev    # starts Vite dev server at http://localhost:3000
# The server auto-reloads on file changes; keep this running in foreground
# To stop: Ctrl+C in the terminal

# Alternative: if the dev server ever stalls, kill the process and rerun npm run dev
```

### Complete Folder Hierarchy & Contents

```
src/
├── App.tsx              # App wrapper; composes DarkModeProvider + AuthProvider + TripsProvider + Routes
│  - Sets up routing with ProtectedRoute (login required)
│  - Manages dark mode via DarkModeProvider
│  - Protected routes redirect unauthenticated to /login

├── components/          # UI components (reused across pages)
│   ├── DriverDetailDialog.tsx   # Driver performance stats + active trip + recent trips
│   ├── DriverTable.tsx          # Sortable/filterable driver list with status chips
│   ├── Header.tsx               # Top bar; dark mode toggle + user profile menu
│   ├── LiveMap.tsx              # Leaflet map; driver markers + trip routes + traffic overlay
│   ├── StatsCards.tsx           # 6 metric cards (drivers, trips, revenue, etc.)
│   ├── Sidebar.tsx              # Navigation drawer with company code display
│   ├── TripCalendar.tsx         # FullCalendar month/week view; color-coded events
│   ├── TripDetailDialog.tsx     # Full trip details with timeline, payout, route info
│   ├── TripForm.tsx             # Create/edit trip dialog; Haversine distance + payout calc
│   └── LoginPage.tsx            # Security code auth entry point

├── hooks/              # Custom React hooks (business logic, not UI)
│   ├── useAuth.tsx        # Login/logout via security code; localStorage persistence
│   ├── useDarkMode.tsx    # Light/dark theme toggle; persists in localStorage
│   └── useTrips.tsx       # Global trips/drivers state; syncs to localStorage keys:
│                           #   - trucktrack_trips
│                           #   - trucktrack_drivers
│                           # Falls back to MOCK_TRIPS / MOCK_DRIVERS from mockData.ts

├── pages/              # Page components (route targets)
│   ├── Dashboard.tsx      # Main dashboard; stats cards + live map + driver table + calendar
│   ├── LiveMap.tsx        # Full-screen map view; driver list sidebar + legend
│   ├── Drivers.tsx        # Driver management; search/filter/assign trips
│   ├── TripsPage.tsx      # Trip CRUD; sortable table + status filters + create/edit/cancel
│   ├── Calendar.tsx       # Calendar page; FullCalendar + driver filter + trip summaries
│   └── Settings.tsx       # Appearance (dark mode), notifications, about section

├── data/               # Static data (mock data — no backend)
│   └── mockData.ts        # MOCK_COMPANY, MOCK_DRIVERS (6 drivers), MOCK_TRIPS (7 trips)
│                       #   + helper functions: getDriverById, getTripsByDriver, getActiveTrips, etc.
│                       #   + STATUS_LABELS, STATUS_COLORS, TRIP_STATUS_LABELS constants
│                       #   + baseLocations object (warehouse/client GPS coords)
│                       #   + formatDateTime utility function

├── types/              # TypeScript type definitions (single source of truth)
│   └── index.ts           # Company, Driver, Trip, Location, DriverStatus, TripStatus, PayoutType interfaces
│                       # + CalendarEvent interface + DashboardStats + MapMarker + SecurityCodeData

├── theme/              # MUI v9 theme configuration
│   └── index.ts           # lightTheme / darkTheme using createTheme()
│       # Palette: primary (#1565C0 / #64B5F6), secondary (#00695C / #4DB6AC)
│       # Status colors: scheduled/in_progress/completed/cancelled
│       # Typography: Inter font, h1-h6, body1/2, caption, button styles
│       # Component overrides: MuiCard, MuiButton, MuiDialog, MuiTable, MuiChip, etc.

└── App.tsx              # (listed at root for visibility; see above)
```

### Key Dependencies (from package.json)

| Package | Purpose |
|---------|---------|
| react / react-dom | UI framework (v19.3.1) |
| @mui/material / @mui/icons-material | Material Design 3 UI (v9.6.0) |
| @fullcalendar/react | Calendar scheduling (v6.1.22) |
| leaflet / react-leaflet | Maps (v1.9.4 / v5.0.0) |
| react-router-dom | Routing (v7.18.7) |
| vite / @vitejs/plugin-react | Dev server + build (v8.4.0 / v6.3.1) |
| oxlint | Linting (v1.94.0) |
| typescript | Type checking (v5.9) |

### Build Commands

```bash
npm run dev     # Vite dev server at http://localhost:3000
npm run build   # tsc + vite build → static dist/ folder
npm run lint    # oxlint code quality checks
npm run typecheck  # tsc --noEmit
```

### Deployment

```bash
npm run build   # generates dist/ with index.html + assets/*
# Then upload dist/ contents to:
# - Vercel: `vercel --prod` or connect GitHub repo (vercel.json rewrites routes to index.html)
# - Netlify: drag dist/ to app.netlify.com or connect GitHub repo (public/_redirects handles routes)
# - GitHub Pages: configure build to "npm run build", publish folder "dist"
#   (needs a 404.html copy of index.html for client-side routes)
# No API keys required — OpenStreetMap tiles are free
```

### Critical Files to Know

| File | Why It Matters |
|------|----------------|
| `src/App.tsx` | App wrapper; all routes go through here; providers composition |
| `src/hooks/useTrips.tsx` | Central state (trips + drivers); localStorage sync; all components use this via `useTrips()` |
| `src/hooks/useAuth.tsx` | AuthProvider; login(code)/logout; company state |
| `src/hooks/useDarkMode.tsx` | DarkModeContext; theme toggle; localStorage persistence |
| `src/data/mockData.ts` | ALL mock data: 6 drivers, 7 trips, status colors, labels, helper functions |
| `src/types/index.ts` | TypeScript interfaces (Company, Driver, Trip, Status types) — changes here ripple outward |
| `src/components/LiveMap.tsx` | Leaflet map; driver markers + routes + traffic overlay; key map component |
| `src/components/TripCalendar.tsx` | FullCalendar integration; events from useTrips context; moment.utc() parsing |
| `src/components/TripForm.tsx` | Trip creation/editing; Haversine distance + auto-calculated duration/payout |
| `src/pages/Dashboard.tsx` | Main dashboard page; composes stats + map + driver table + calendar + dialogs |
| `src/pages/Settings.tsx` | Dark mode toggle + notifications + about; reads/writes darkMode to localStorage |

### Common Pitfalls & Tips

- **Never commit .env or credential files** — they may contain local secrets
- **All data is localStorage** — no API calls work unless you add a backend; the app is designed as offline-first
- **Security codes are hardcoded** in `src/hooks/useAuth.tsx` VALID_CODES object (APEX-2024, TRUCK-7890, HAUL-4455)
- **FullCalendar uses moment.utc()** for timezone-consistent date parsing (see mockData.ts line 184)
- **Driver data comes from context** (useTrips), NOT direct imports — this is the "driver data sync" fix noted in CLAUDE.md active issues
- **Dark mode is instant** — both Header and Settings share the same DarkModeContext; no reload needed
- **Map requires no API key** — OpenStreetMap tiles are completely free; TileLayer URL in LiveMap.tsx line 360-366
- **Calendar events use moment.utc().toDate()** — ensure any new event creation passes UTC ISO strings