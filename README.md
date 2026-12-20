# TruckTrack

A free fleet dispatch system for small trucking companies. It has two parts:

- **Dispatcher dashboard** (web, `src/`): drivers, trips, calendar and a live map.
- **Driver app** (Android, `android/`): shows the driver's trips and sends GPS positions during a trip.

Both parts share one [Supabase](https://supabase.com) database. Without Supabase, the dashboard runs on demo data in the browser.

> **Status: demo.** The login is a shared company code. Do not use it for real driver data. See [Security](#security).

## How it works

1. The dispatcher signs in to the dashboard with the company code.
2. The dispatcher adds a driver (name and phone) and sends the driver the app.
3. The driver signs in to the app with the company code and their own phone number.
4. The dispatcher assigns a trip. It shows in the driver's app within about 10 seconds.
5. The driver taps **Start trip**. The app sends GPS positions to the database.
6. The dashboard shows the driver's position on the live map, 2 to 5 seconds behind real time.
7. The driver taps **Complete**. Tracking stops.

The app never opens a navigation app by itself. The driver taps **Open in Waze** to get directions.

## Quick start (demo data, no setup)

Needs Node.js 20.19+ or 22.12+.

```bash
npm install
npm run dev
```

Open http://localhost:3000 and sign in with `APEX-2024`, `TRUCK-7890` or `HAUL-4455`.

In this mode all data stays in the browser (localStorage). The driver app cannot connect.

## Connect Supabase (shared data, live tracking)

1. Create a free Supabase project.
2. Create the tables: run `supabase/migrations/20261215000000_truck_dispatch.sql` in the Supabase SQL Editor.
3. **Replace the open access rules.** That script gives anyone with the public key full access to every table. Use rules that check the `x-company-code` request header (see [Security](#security)).
4. Copy `.env.example` to `.env` and set:

   | Variable | Value |
   |---|---|
   | `VITE_SUPABASE_URL` | Project URL, for example `https://xxxx.supabase.co` |
   | `VITE_SUPABASE_PUBLISHABLE_KEY` | Publishable key (`sb_publishable_...`). Older projects: use `VITE_SUPABASE_ANON_KEY`. |
   | `VITE_DRIVER_APP_URL` | Optional. Where drivers download the app. Default: this repo's latest GitHub release. |

5. Run `npm run dev` and sign in with your company code.

Never put the `service_role` key in `.env`. Every `VITE_` variable is visible in the browser.

## Driver app (Android)

- Runs on Android 9 or newer, also on old 32-bit phones.
- Uses the phone's own GPS. It does not need Google Play services.

### Install

Download the APK from [Releases](../../releases/latest) and open it on the phone. Android may ask to allow installs from the browser.

Then:

1. Sign in with the company code and the phone number the dispatcher saved.
2. Allow location. On Android 13 and newer, also allow notifications.
3. Set the app's battery mode to **Unrestricted**. Otherwise some phones stop tracking when the screen is off.

### Build

The Supabase URL and key are built into the APK. Set them at build time:

```bash
cd android
./gradlew assembleDebug \
  -PSUPABASE_URL=https://xxxx.supabase.co \
  -PSUPABASE_ANON_KEY=sb_publishable_xxxx
```

The APK is at `android/app/build/outputs/apk/debug/app-debug.apk`. Needs JDK 17 and the Android SDK (platform 35). For a local database, see [ANDROID_SUPABASE.md](ANDROID_SUPABASE.md).

Do not commit APK files. Upload them to a GitHub release.

### Tracking

| Item | Value |
|---|---|
| GPS fix | every 2 s |
| Ping while moving | after 10 m, at most every 2 s |
| Ping while parked | every 10 s |
| No GPS (indoors) | Wi-Fi/cell position, 20 to 100 m less accurate |
| Offline | pings wait on the phone (up to 200), then send |
| Background | foreground service with a notification; survives a locked screen |

One driver on a trip adds about 1,800 rows per hour to `location_pings`. Nothing deletes old rows yet.

## Dashboard

| Page | What it does |
|---|---|
| Dashboard (`/`) | Stats, live map, driver list, calendar |
| Live Map (`/live-map`) | All drivers, trip routes, pickup and delivery points |
| Drivers (`/drivers`) | Add, edit, remove drivers; send the app; assign trips |
| Trips (`/trips`) | Create, edit, cancel trips; road distance and payout |
| Calendar (`/calendar`) | Trips by day and week, filter by driver |
| Settings (`/settings`) | Dark mode, preferences |

Data refresh: GPS positions every 2 s, trips and drivers every 10 s. A hidden browser tab stops polling.

### Drivers

- **Add**: the phone needs 9 or more digits. A phone that another driver uses is refused. `0729 718 100` and `+40 729 718 100` count as the same number.
- **Send the app**: a ready message with the app link, company code and phone. Copy it, or send it by WhatsApp or SMS.
- **Remove**: refused while the driver has a scheduled or active trip. Removing a driver also deletes their finished trips and GPS history.

## Deploy

The dashboard is a static site (`npm run build` makes `dist/`).

- **Vercel**: import the GitHub repo, set the `VITE_SUPABASE_*` variables, deploy. `vercel.json` sends all routes to `index.html`.
- **Netlify**: same; `public/_redirects` does the routing.

## Free services

The app uses public free servers. They are fine for a demo. Under heavy use they can slow down or block requests.

| Service | Used for | Note |
|---|---|---|
| OpenStreetMap tiles | Map | Fair-use policy |
| OSRM demo server (`router.project-osrm.org`) | Road distance and route lines | Demo server, not for production |
| Photon (`photon.komoot.io`) | Place names for GPS points | Rate-limited; the map does not wait for it |
| Supabase free plan | Database | Pauses after a period with no activity |
| Vercel Hobby | Hosting | Non-commercial use |

## Security

This is a demo. Known gaps:

- **Company code = password.** Anyone with the code sees the company's data. Codes in this repo are public.
- **Phone number = driver password.** Anyone who knows a driver's phone and the code can sign in as that driver.
- **Database access.** The included migration allows full anonymous access. On a hosted project, use row rules like `company_id = request_company_id()`, where `request_company_id()` reads the `x-company-code` header. Both apps send this header.
- **Supabase Realtime** does not work with header-based rules, so the apps poll.

Before real use: give each dispatcher and driver a real account (for example Supabase Auth), and write row rules on the logged-in user.

## Development

```bash
npm run dev        # dev server on port 3000
npm run typecheck  # TypeScript
npm run lint       # oxlint
npm run build      # production build to dist/
```

```
src/
├── pages/        Dashboard, LiveMap, Drivers, TripsPage, Calendar, Settings, Login
├── components/   LiveMap, TripForm, TripCalendar, DriverFormDialog, DriverInviteDialog, ...
├── hooks/        useAuth (login), useTrips (all data + polling), useDarkMode
├── lib/          supabase client and API, phone rules, place names, road distance
├── data/         mockData.ts (demo mode)
└── types/        shared TypeScript types
android/          driver app (Kotlin, Jetpack Compose)
supabase/         database schema and seed
scripts/          local database helpers and checks
```

## License

No license file yet. Until one is added, default copyright applies.
