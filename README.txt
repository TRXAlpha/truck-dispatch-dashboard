TruckTrack Dispatcher Dashboard - Complete Feature Reference and Deployment Guide

================================================================================
OVERVIEW
================================================================================

A Material Design 3 trucking dispatcher dashboard for fleet management with driver
tracking, trip management, calendar view, and zero maintenance cost. 100% free to run
and maintain — uses only open-source tools and free-tier services.

All data is stored locally in the browser (localStorage). No backend API, no Supabase,
no SMS notifications required.

================================================================================
QUICK START
================================================================================

Prerequisites:
- Node.js 18+ and npm

Installation:

  $ cd truck-dispatch-dashboard
  $ npm install

Development server:

  $ npm run dev

  The app opens at http://localhost:3000

Production build:

  $ npm run build

  Static files generated in dist/ for free hosting on Vercel, Netlify, GitHub Pages, etc.

Demo Login:
- Security codes: APEX-2024 (Apex Logistics), TRUCK-7890 (Metro Freight Co), HAUL-4455 (Haul Masters Inc)
- All codes grant access to the full dashboard
- Phone field is optional/demo only

================================================================================
FEATURES
================================================================================

================================================================================
1. SECURITY AUTHENTICATION
================================================================================

- Company security code login (3 demo codes provided)
- Codes: APEX-2024, TRUCK-7890, HAUL-4455
- Persistent login via localStorage
- Auto-redirect to /login when unauthenticated
- Dashboard protected by AuthProvider context

================================================================================
2. MAIN DASHBOARD (/)
================================================================================

Stats Cards (6 cards, grid layout):
- Total Drivers: count of registered drivers
- Active Trips: trips with status 'in_progress'
- Available Drivers: drivers with status 'available'
- Completed Today: trips completed today (actualEndTime matches today's date)
- Distance Today: total km driven by all in-progress trips today
- Revenue Today: sum of payouts (per_km × distance OR contract amounts) for in-progress trips

Layout:
- Top row: Stats cards (5 per row on desktop, 2 per row on mobile)
- Live Map (80% width): Leaflet map with driver markers, polylines for routes
- Driver Table (20% on desktop, full width on mobile): Sortable/filterable list
- Trip Calendar: FullCalendar weekly/monthly view
- Driver Detail Dialog: Shows active trip + recent trips + performance stats
- Trip Form: Create new trips or edit existing ones
- Trip Detail Dialog: Full trip details with timeline, payout, route info

Live Map features:
- OpenStreetMap tiles (completely free, no API key needed)
- Driver markers with color coding (blue car icon)
- Trip route polylines (dashed lines with color by status)
- Pickup/delivery location markers (different icons)
- Current location marker (orange circle)
- Traffic layer toggle (OpenTopoMap overlay)
- Click markers to view driver details
- Center on fleet button (averages active driver positions)
- Refresh positions button
- No driver marker shown if driver has no currentLocation

================================================================================
3. LIVE MAP (/live-map)
================================================================================

Full-screen map view with:
- Same Leaflet map as dashboard but full width
- Driver list sidebar showing all active drivers (non-offline)
- Driver avatars with status chips (available/on_trip/break/offline)
- Click a driver to view details or assign a trip
- Trip legend showing color coding
- Traffic layer toggle
- Center on fleet, zoom controls, refresh
- Deep-link support: /live-map?trip=trip-001 focuses that trip
- Trip focus controller pans map and opens pickup popup

================================================================================
4. DRIVERS PAGE (/drivers)
================================================================================

Driver management:
- Searchable/filterable driver table
- Filter by status: All, Available, On Trip, On Break, Offline
- Status chips with color coding
- Driver rows show: name, status chip, vehicle ID, phone, current location
- Actions: View details, Assign trip (if available)
- Driver detail dialog: Contact info, license/vehicle, current location, performance stats
- Recent trips list with payout info
- Assign trip functionality: opens Trip Form pre-filled with driver
- Create trip from driver page

Driver detail dialog features:
- Contact info (phone, email)
- License number and expiry date
- Vehicle assignment
- Current location (address + coordinates)
- Performance metrics: completed trips, total distance, total earnings, avg per trip
- Active trip details (if currently on a trip)
- Recent trips list (last 10) with status, distance, payout
- Assign trip button (only when driver is available)

================================================================================
5. TRIPS PAGE (/trips)
================================================================================

Trip management (CRUD):
- Sortable/filterable trip table
- Filter by status: All, Scheduled, In Progress, Completed, Cancelled
- Search by trip ID, driver name, pickup/delivery location
- Status counts displayed at top
- Each row shows: ID, driver, status, pickup → delivery, distance, scheduled time, payout, actions

Actions per trip (scheduled trips only):
- View details: opens Trip Detail Dialog
- Edit trip: opens Trip Form with pre-filled data
- Cancel trip: confirms deletion, removes from localStorage
- Display on map: navigates to Live Map focused on that trip

Trip creation/edition (Trip Form):
- Assign driver (autocomplete from available drivers)
- Pickup location (autocomplete from predefined locations: warehouseNYC, warehouseNJ, warehouseLI, clientA-through-clientG)
- Delivery location (same list)
- Payout type: Per Kilometer OR Contract (Flat Rate)
  - Per KM: rate per km + auto-calculated estimated payout
  - Contract: flat amount
- Scheduled start/end datetime-local inputs
- Estimated duration (auto-calculated from distance × 1.5 + 15 min, editable)
- Notes field for special instructions
- Estimated payout display at top of form
- Distance auto-calculated using Haversine formula
- Validation: driver required, locations required, end time after start time, rate > 0 for per_km, amount > 0 for contract

================================================================================
6. CALENDAR PAGE (/calendar)
================================================================================

FullCalendar integration:
- Month view by default (initialView="dayGridMonth")
- Toggle between week/month views via chips
- Header toolbar: prev/next/today, title, view selector (dayGridMonth/timeGridWeek/timeGridDay)
- Color-coded events by trip status:
  - Scheduled: #1565C0 (deep blue)
  - In Progress: #00695C (green)
  - Completed: #2E7D32 (green dark)
  - Cancelled: #C62828 (red)
- Events are clickable — opens Trip Detail Dialog
- Events show driver initials avatar, status chip, time text
- Driver filter: chip selector to show only one driver's trips
- Trip summary sidebar showing counts: today, this week, active now, completed
- Clicking a driver chip filters calendar to that driver's trips only
- Events use moment.utc() for timezone-consistent parsing of UTC ISO dates
- All trips from useTrips context (reactive — adding/editing trips updates calendar immediately)

================================================================================
7. SETTINGS PAGE (/settings)
================================================================================

Appearance:
- Dark mode / Light mode toggle (instant switch via DarkModeContext)
- Switch component in Header and Settings both control the same state
- System preference not auto-detected — manual toggle only
- Theme persists in localStorage

Account info (read-only):
- Company name displayed (from authenticated security code)
- Security code displayed (cannot be changed in UI — demo codes only)
- Email field (demo text only)

Notifications:
- Push notifications toggle (on/off) — no actual FCM integration
- Auto-refresh interval (seconds): how often driver positions update
  - Default: 30 seconds
  - Range: any positive number
- Refresh button on Live Map header manually fetches new positions

About:
- App version: v1.0.0
- Tech stack disclosure: React, TypeScript, Material Design 3, Leaflet Maps
- All data stored locally in browser for privacy
- © 2024 TruckTrack. Free for commercial use.

================================================================================
8. TRIP FORM (modal, used across pages)
================================================================================

Shared component used by Dashboard, Drivers, and Live Map pages:
- Open: "New Trip" button or "Edit Trip" action
- Close: Cancel button or Escape key
- Fields:
  - Driver: autocomplete from available drivers (filtered by status)
  - Pickup location: autocomplete from 9 predefined locations
  - Delivery location: autocomplete from same 9 locations
  - Payout type: toggle between Per KM and Contract
    - Per KM reveals: rate per km input field
    - Contract reveals: contract amount input field
  - Scheduled start: datetime-local input
  - Scheduled end: datetime-local input (must be after start)
  - Estimated duration: number input (minutes, auto-calculated from distance)
  - Notes: multiline text area
- Bottom section shows estimated payout based on selections
- Distance auto-calculated via Haversine formula between pickup/delivery coordinates
- Duration auto-calculated: round(distance × 1.5) + 15 minutes
- Validation: driver required, start/end locations required, end > start, rate > 0, amount > 0
- Submit: creates new trip or updates existing (editingTrip state)
- Form resets on close

================================================================================
9. TRIP DETAIL DIALOG (shared component)
================================================================================

Shared by: Dashboard, Drivers, Live Map, Calendar, Trips pages:
- Shows complete trip information in a structured format
- Sections: Route banner, Driver info, Schedule, Payout, Timeline, Notes
- Route banner: status chip + distance + pickup/delivery addresses
- Driver info: avatar + name + phone + vehicle ID
- Schedule: start time, end time, estimated duration, actual start/end if completed
- Payout: per_km calculation (distance × rate) OR contract amount
- Timeline: created, scheduled start, actual start, scheduled end, actual end, duration
- Notes: if present, displayed at bottom
- Buttons: Close, Display on Map, View Driver Details
- Date formatting: formatDateTime() produces dd/mm/yy hh:mm:ss in local time
- formatDateTime returns '—' for missing/invalid dates (never shows "Invalid Date")

================================================================================
10. STATS CARDS COMPONENT
================================================================================

Reusable Grid of 6 statistic cards:
- Each card: title, value, icon, color, optional subtitle + trend chip
- Cards arranged in grid: 5 per row on desktop, 2 per row on mobile
- Colors matched to feature: drivers (blue), trips (green), available (green), completed (orange), distance (purple), revenue (green dark)
- Trend chip shows percentage vs previous period (some values hardcoded/demo)

================================================================================
11. DRIVER TABLE COMPONENT
================================================================================

Sortable/filterable driver listing:
- Search by: name, phone, status, current location address
- Sort by: status (custom order: on_trip > available > break > offline), name
- Pagination: 5/10/25 rows per page
- Status chips with color coding and role="status" aria-label
- Each row: avatar + name + vehicle ID + status chip + phone + actions
- Actions: View details (always), Assign trip (only when available)
- No driver CRUD — drivers are managed through mockData only

================================================================================
12. LIVE MAP COMPONENT (Leaflet-based)
================================================================================

React-Leaflet map integration:
- Map container with fixed height (500px)
- OpenStreetMap tile layer (free, no API key)
- Optional OpenTopoMap traffic overlay
- Driver markers: blue car icon (selected = highlighted)
- Current location marker: orange circle
- Pickup markers: teal square icons for each trip's start
- Delivery markers: red square icons for each trip's end
- Route polylines: dashed lines connecting pickup→delivery
- Focused trip highlights: different colors/dash patterns
- Click markers → open popup with details + "View Details" button
- Popup content: driver name, vehicle, status, addresses, distance
- Map controls: zoom in/out, center on fleet, refresh, traffic toggle
- Attribution: © OpenStreetMap contributors | TruckTrack Fleet Dashboard
- No driver marker rendered if driver.currentLocation is missing
- Map centers on average of active drivers when "Center Fleet" clicked
- ~6-7 drivers rendered at once (NYC area focused)

================================================================================
13. ARCHITECTURE & DATA FLOW
================================================================================

Context providers (from App.tsx wrapper):
- DarkModeProvider: toggles light/dark mode, persists to localStorage
- AuthProvider: handles security code login, persists company to localStorage
- TripsProvider: manages all trips + drivers state, syncs to localStorage

Data flow:
1. All trips/drivers stored in TripsProvider state
2. Synced to localStorage keys: trucktrack_trips, trucktrack_drivers
3. Falls back to MOCK_TRIPS / MOCK_DRIVERS from mockData.ts when no localStorage data
4. Components read from useTrips() hook (context)
5. Adding/editing/deleting trips updates context state + localStorage
6. UI re-renders automatically — no manual state management needed
7. Demo codes authenticate as specific companies (Apex Logistics = comp-001)

Key hooks:
- useAuth(): login(code), logout(), company, isAuthenticated
- useDarkMode(): darkMode, toggleDarkMode(), setDarkMode()
- useTrips(): trips, drivers, addTrip(), updateTrip(), deleteTrip(), getTripsByDriver()

Component hierarchy:
App
├── DarkModeProvider
│   └── AuthProvider
│       └── TripsProvider
│           └── AppRoutes (BrowserRouter + Routes)
│               ├── Login (protected by Auth)
│               ├── Layout (Header + Sidebar + main content)
│               │   ├── Dashboard
│               │   ├── Live Map
│               │   ├── Drivers
│               │   ├── Trips
│               │   ├── Calendar
│               │   └── Settings
│               └── (Outlet for page routing)

================================================================================
14. TECHNICAL SPECIFICATIONS
================================================================================

Tech Stack:
- React 19.3.1 + TypeScript 5.5.4
- MUI v5 (Material Design 3) with light/dark themes
- Leaflet 1.9.4 + react-leaflet 5.0.0 for maps
- FullCalendar 6.1.22 with daygrid, timegrid, interaction plugins
- react-router-dom 7.18.7 for routing
- Vite 8.4.0 as dev server + build tool
- oxlint for linting
- All dependencies in package.json

Build:
- npm run dev → Vite dev server on port 3000
- npm run build → tsc + vite build, outputs static dist/
- Build is clean (no errors, only non-critical deprecation warnings)
- Production build: 11K+ modules, ~5.6MB total assets
- dist/ contains: index.html, assets/*.js, assets/*.css
- FullCalendar chunk separated out (calendar-BFjGalcw.js ≈ 258KB gzipped)

Deploy:
- Static dist/ folder can be uploaded to any free static host:
  - Vercel: drag dist/ or connect GitHub repo
  - Netlify: drag dist/ or connect GitHub repo
  - GitHub Pages: set build command to "npm run build", publish folder "dist"
  - Cloudflare Pages: connect repo, set build/output settings
- No backend required — all data in localStorage
- No API keys required — OpenStreetMap tiles are free
- Vite config may have deprecation warnings (esbuild options) — these are non-critical

Environment variables (.env.example):
- VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY: optional backend
- VITE_MAPBOX_TOKEN: optional premium maps
- VITE_GOOGLE_MAPS_API_KEY: optional traffic routing
- VITE_TWILIO_*: optional SMS notifications
- VITE_FIREBASE_*: optional push notifications
- VITE_APP_NAME, VITE_APP_VERSION, VITE_COMPANY_NAME: app metadata
- All features work without any API keys

================================================================================
15. KNOWN LIMITATIONS / AREAS NOT IMPLEMENTED
================================================================================

- No backend/API — all data localStorage only (no persistence across devices)
- No real GPS tracking — driver positions are static mock data
- No actual SMS/push notifications — notification toggles are UI-only
- No driver CRUD — drivers only from mockData.ts (6 hardcoded drivers)
- No user accounts beyond security code authentication
- No multi-company support — only one company (Apex Logistics / comp-001) in mock data
- Notification "auto-refresh" has no real refresh mechanism beyond manual Refresh button
- Date formatting assumes UTC ISO dates displayed in local timezone
- Trip duration auto-calculation is heuristic (distance × 1.5 + 15 min)
- No role-based access (all logged-in users see same dashboard)
- Settings notifications are purely cosmetic (no FCM/MQTT integration)
- Vite config deprecation warnings (esbuild → rolldown) are non-critical

================================================================================
16. DEPLOYMENT CHECKLIST
================================================================================

Before deploying:

[ ] Run: npm install (install dependencies)
[ ] Run: npm run build (verify clean build)
[ ] Verify dist/ folder contains static assets
[ ] Upload dist/ contents to your chosen host

Free hosting options:

Vercel:
  $ vercel login
  $ vercel --prod

Netlify:
  - Drag-and-drop dist/ folder to app.netlify.com
  - Or connect GitHub repo, set:
    Build command: npm run build
    Publish directory: dist

GitHub Pages:
  - Add to package.json: "homepage": "https://username.github.io/repo-name"
  - Add scripts: "predeploy": "npm run build", "deploy": "gh-pages -d dist"
  - Run: npm run deploy

Cloudflare Pages:
  - Connect GitHub repo
  - Framework preset: Vite
  - Build output: dist

Important: The app requires no API keys, no Supabase, no Firebase for basic operation.
All maps use OpenStreetMap tiles (completely free).
All data persists in the user's browser localStorage.

================================================================================
USAGE SCENARIOS
================================================================================

Scenario 1: New Dispatcher Onboarding
  1. Open http://localhost:3000 or http://10.231.8.61:3000
  2. Enter security code: APEX-2024
  3. Dashboard loads with sample data
  4. View stats, map, driver table, calendar
  5. Open Settings → toggle dark mode
  6. Try: Drivers page → assign a trip to James Mitchell

Scenario 2: Creating a New Trip
  1. Go to Dashboard or Trips page
  2. Click "Create Trip" / "New Trip"
  3. Select driver (available drivers only)
  4. Pick pickup + delivery locations from the 9 options
  5. Choose payout type: Per KM or Contract
  6. If per KM: enter rate per km (e.g., 2.50)
  7. If contract: enter flat amount (e.g., 95.00)
  8. Set scheduled start/end times
  9. Add notes if needed
  10. Click "Create Trip"
  11. Trip appears in table, calendar, and map

Scenario 3: Tracking an In-Progress Trip
  1. On Live Map, see driver marker move (simulated)
  2. Click driver marker → popup with trip details
  3. Click "View Details" → Driver Detail Dialog
  4. See active trip, pickup/delivery locations, distance, ETA
  5. Click "Center Map" to re-center on fleet

Scenario 4: Viewing Trip History
  1. Go to Calendar page
  2. See all trips color-coded by status
  3. Click any event → Trip Detail Dialog
  4. View timeline, payout, notes, actual start/end times
  5. Filter by driver using driver chips

Scenario 5: Managing Drivers
  1. Go to Drivers page
  2. Filter by status (Available, On Trip, etc.)
  3. Search by name or phone
  4. Click a driver row → Driver Detail Dialog
  5. View performance stats, license, vehicle, recent trips
  6. Assign trip (if available) → opens Trip Form

================================================================================
TROUBLESHOOTING
================================================================================

- "Cannot read properties of undefined" errors: ensure you're logged in (enter security code)
- Map not rendering: check console for Leaflet CSS missing — the build includes it
- Calendar showing no events: verify trips are in localStorage or mock data is loaded
- Stats showing 0 for everything: check that trips have status fields populated
- Dark mode not switching: ensure you're using the Header toggle or Settings switch, not CSS media queries
- Build warnings about esbuild/optimizeDeps: these are non-critical, app runs fine
- FullCalendar events not loading: verify trips array has data — events use moment.utc(trip.scheduledStartTime)

================================================================================
CREDITS
================================================================================

Built with:
- React, TypeScript, Vite
- MUI v5 (Material Design 3)
- FullCalendar 6
- Leaflet.js + OpenStreetMap
- react-leaflet

Demo data based on Apex Logistics (APEX-2024).
All map tiles: OpenStreetMap (CC-BY-SA).
Icons: MUI material icons.

================================================================================
END OF README.txt
================================================================================