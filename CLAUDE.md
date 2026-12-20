# TruckTrack — dispatcher dashboard + driver app

Demo fleet system. Three parts:

- `src/` — web dispatcher dashboard. React 19 + TypeScript + Vite 8 + MUI v9.
- `android/` — Kotlin/Compose driver app. Sends GPS pings to Supabase.
- `supabase/` — schema migration for a local Supabase stack.

See `README.md` for setup and `ANDROID_SUPABASE.md` for the app/DB link.

## Data modes

- **Supabase mode:** `VITE_SUPABASE_URL` plus `VITE_SUPABASE_PUBLISHABLE_KEY`
  (or the older `VITE_SUPABASE_ANON_KEY`) are set. The web app reads and writes
  the hosted DB.
- **Mock mode:** no Supabase vars. Data comes from `src/data/mockData.ts` and
  persists in localStorage (`trucktrack_trips`, `trucktrack_drivers`).
- Both apps poll. Realtime does not work with the header-based RLS (see below).

## Sign-in

- Web: company security code only. Mock codes are `APEX-2024`, `TRUCK-7890`,
  `HAUL-4455` (`MOCK_CODES` in `src/hooks/useAuth.tsx`). In Supabase mode the
  code must exist in the `companies` table.
- Android: company code + driver phone. The phone match uses the last 9 digits
  (`src/lib/phone.ts`, `SupabaseClient.kt`). Demo driver phone: `0729718100`.

## Hosted DB security — read before you touch the schema

- The live DB uses header-based RLS. Every request must send
  `x-company-code`. `request_company_code()` reads the header and
  `request_company_id()` maps it to a company.
- Web: `setCompanyCode()` in `src/lib/supabase.ts` sets the header through a
  custom fetch. `useAuth` calls it on login, restore and logout.
- Android: `SupabaseClient.companyCode` adds the header to every call.
- **These live policies are NOT in the repo.** The repo migration still has
  open `prototype_all` policies. Do not run the repo migration against the
  hosted project: it opens the DB and duplicates seed trips.
- The company code is the only secret. Anyone with it can read and write
  that company's data. This is a demo, not production auth.

## Polling and tracking

- Web (`src/hooks/useTrips.tsx`): full reload every 10 s, locations every 2 s.
  Polls are `setTimeout` chains and pause while the tab is hidden.
- Place names (`src/lib/placeName.ts`) come from Photon in the background,
  with a 3 s timeout and a ~110 m cache. Never await them inside a poll.
- Road distance and routes come from the public OSRM demo server
  (`src/lib/roadDistance.ts`).
- Android (`LocationTrackingService.kt`): foreground service, GPS every 2 s,
  NETWORK every 10 s with no distance filter. A ping goes out on ≥10 m moved
  or ≥10 s elapsed. Failed pings queue offline and flush oldest first.
  An `in_progress` trip auto-attaches to pings.
- View `latest_location_by_driver` scans the whole ping table. It gets slower
  as pings grow. No cleanup job exists yet.

## Driver workflow (web)

- `src/pages/Drivers.tsx` with `DriverFormDialog` (add/edit/remove) and
  `DriverInviteDialog` (copy/WhatsApp/SMS invite).
- Remove is blocked only by `scheduled` or `in_progress` trips. Removing a
  driver cascades to finished trips and their pings.
- Invite link: `VITE_DRIVER_APP_URL`, else GitHub Releases `latest`.

## Commands

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # tsc + vite build -> dist/
npm run lint       # oxlint
npm run typecheck  # tsc --noEmit
cd android && ./gradlew assembleDebug \
  -PSUPABASE_URL=... -PSUPABASE_ANON_KEY=...
```

## Deploy

- Vercel project `truck-dispatch-dashboard`, connected to the GitHub repo.
  `vercel.json` rewrites routes to `index.html`. Env vars are set in Vercel.
- Netlify uses `public/_redirects`.

## Rules

- Never commit `.env`, keys or APK files (`*.apk` is gitignored). Ship APKs
  through GitHub Releases.
- Never use or ask for the Supabase `service_role` key.
- Do not mark packages as `external` in `vite.config.ts`. The static build has
  no import map, so externals break the app.
- Driver data comes from `useTrips()` context, not direct mock imports.
- Calendar events parse with `moment.utc()` (`src/components/TripCalendar.tsx`).
  Pass UTC ISO strings.

## Known gaps

- `demo/trucktrack-web-and-android-demo.mp4` (13 MB) is still in git.
- Source maps ship in the production build.
- OSRM, Photon and OSM tiles are free public services with fair-use limits.
- Trip form default addresses are New York mock places.
- No LICENSE file.
