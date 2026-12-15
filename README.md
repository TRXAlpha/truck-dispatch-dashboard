# TruckTrack Dispatcher Dashboard

A real-time fleet management dashboard for trucking companies built with React, TypeScript, Material Design 3, and Leaflet Maps. **100% free to run and maintain** - uses only open-source tools and free-tier services.

## ✨ Features

### 🎯 Core Dashboard
- **Real-time driver tracking** - Live map with driver positions updating every minute
- **Driver management** - View all drivers, statuses, locations, and contact info
- **Trip management** - Create, edit, and track trips with distance/payout calculations
- **Calendar view** - Weekly/monthly schedule of all driver assignments
- **Security code authentication** - Simple company-code based login

### 🗺️ Live Map
- OpenStreetMap tiles (completely free, no API key needed)
- Driver markers with real-time position updates
- Pickup/delivery location markers
- Route visualization with polylines
- Traffic layer toggle
- Click any driver for detailed view

### 👥 Driver Management
- Filter by status (Available, On Trip, On Break, Offline)
- Search by name, phone, or location
- View driver details: license, vehicle, location history, performance stats
- Assign trips directly from driver list

### 📦 Trip Management
- Create trips with pickup/delivery locations
- Payout calculation: Per-km rate or flat contract
- Distance auto-calculation using Haversine formula
- Status tracking: Scheduled → In Progress → Completed
- Trip notes and special instructions

### 📅 Calendar
- Weekly/monthly views
- Color-coded by trip status
- Click events for trip details
- Driver summary sidebar

### 🎨 Material Design 3
- Professional, modern UI with MUI v9
- Light/Dark mode with system preference detection
- Responsive design for desktop and tablet
- Consistent theming across all pages

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ and npm
- Git

### Installation

```bash
# Clone and enter project
cd truck-dispatch-dashboard

# Install dependencies
npm install

# Start development server
npm run dev
```

The app will open at `http://localhost:3000`

### Demo Login
Use any of these security codes:
- **APEX-2024** (Apex Logistics)
- **TRUCK-7890** (Metro Freight Co)
- **HAUL-4455** (Haul Masters Inc)

## 🏗️ Project Structure

```
src/
├── components/           # Reusable UI components
│   ├── Header.tsx       # Top navigation bar
│   ├── Sidebar.tsx      # Navigation drawer
│   ├── StatsCards.tsx   # Dashboard metric cards
│   ├── DriverTable.tsx  # Sortable/filterable driver list
│   ├── LiveMap.tsx      # Leaflet map with markers
│   ├── TripCalendar.tsx # FullCalendar schedule view
│   ├── TripForm.tsx     # Create/edit trip dialog
│   ├── DriverDetailDialog.tsx
│   └── LoginPage.tsx    # Security code login
├── pages/               # Page components
│   ├── Dashboard.tsx    # Main dashboard
│   ├── LiveMap.tsx      # Full-screen map view
│   ├── Drivers.tsx      # Driver management
│   ├── Trips.tsx        # Trip management
│   ├── Calendar.tsx     # Schedule calendar
│   └── Settings.tsx     # User preferences
├── hooks/
│   └── useAuth.ts       # Authentication context
├── theme/
│   └── index.ts         # MUI theme (light/dark)
├── types/
│   └── index.ts         # TypeScript interfaces
├── data/
│   └── mockData.ts      # Sample data for demo
├── App.tsx              # Main app with routing
├── main.tsx             # Entry point
└── index.css            # Global styles
```

## 🔧 Configuration

### Environment Variables
Copy `.env.example` to `.env` and configure:

```bash
cp .env.example .env
```

| Variable | Required | Description |
|----------|----------|-------------|
| `VITE_SUPABASE_URL` | No | Supabase project URL for backend |
| `VITE_SUPABASE_ANON_KEY` | No | Supabase anonymous key |
| `VITE_MAPBOX_TOKEN` | No | Mapbox token for premium maps |
| `VITE_GOOGLE_MAPS_API_KEY` | No | Google Maps for traffic routing |
| `VITE_TWILIO_*` | No | SMS notifications |
| `VITE_FIREBASE_*` | No | Push notifications |

**All features work without any API keys** - the app uses OpenStreetMap and local storage by default.

## 💰 Zero-Cost Architecture

| Service | Free Tier | Used For |
|---------|-----------|----------|
| **OpenStreetMap** | Unlimited | Map tiles |
| **Leaflet.js** | Open source | Map rendering |
| **React/MUI** | Open source | UI framework |
| **FullCalendar** | Open source | Calendar |
| **Supabase** | 500MB DB, 2GB bandwidth | Backend (optional) |
| **Firebase FCM** | Unlimited | Push notifications (optional) |
| **Vercel/Netlify** | Unlimited | Hosting |

## 📱 Pages Overview

### Dashboard (`/`)
- Stats cards: Total drivers, active trips, available drivers, completed today
- Live map (80%) + Driver table (20%) split view
- Calendar at bottom

### Live Map (`/live-map`)
- Full-screen map with all drivers
- Driver list sidebar
- Map legend

### Drivers (`/drivers`)
- Searchable, filterable driver table
- Status chips for quick filtering
- Detail dialog with performance metrics

### Trips (`/trips`)
- Sortable trip table with all details
- Status filtering
- Create/edit/cancel trips

### Calendar (`/calendar`)
- FullCalendar weekly/monthly view
- Color-coded events
- Driver summary sidebar

### Settings (`/settings`)
- Dark/light mode toggle
- Notification preferences
- Auto-refresh interval
- Security code management

## 🔐 Security Model

- **Company security code** - Shared secret for company access
- **Driver authentication** - Separate mobile app (future)
- **Role-based access** - Dispatcher vs CEO views (planned)
- **Local storage** - No sensitive data sent to external servers by default

## 🛠️ Development

```bash
# Development server with hot reload
npm run dev

# Type checking
npm run typecheck

# Linting
npm run lint

# Production build
npm run build

# Preview production build
npm run preview
```

## 📦 Deployment

### Vercel (Recommended)
```bash
npm i -g vercel
vercel deploy
```

### Netlify
```bash
npm run build
# Upload dist/ folder to Netlify
```

### Static Hosting (Any)
The `dist/` folder contains static files that work on any HTTP server.

## 🔮 Future Enhancements

- [ ] **Mobile driver app** (React Native + Expo)
- [ ] **Push notifications** (Firebase FCM)
- [ ] **SMS notifications** (Twilio)
- [ ] **Real-time backend** (Supabase Realtime)
- [ ] **Traffic-aware routing** (Google Maps API)
- [ ] **Geofencing alerts** (arrival/departure)
- [ ] **Driver performance analytics**
- [ ] **Fuel/expense tracking**
- [ ] **Multi-company support**
- [ ] **Role-based permissions** (Dispatcher, Manager, CEO)
- [ ] **Export reports** (CSV, PDF)
- [ ] **Offline support** (PWA)

## 📄 License

MIT License - Free for commercial use.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## 📞 Support

For questions or issues, please open a GitHub issue.

---

**Built with ❤️ for the trucking industry** - Keeping fleets moving efficiently.