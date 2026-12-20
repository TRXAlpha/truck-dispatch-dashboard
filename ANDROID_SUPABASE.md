# Android app + local database — run guide

## What is here
- `android/` — driver app. Material 3 (Compose). Runs on Android 9 and up (SDK 28).
- `supabase/` — schema. Tables: companies, drivers, trips, location_pings. Seed: code `APEX-2024`, phone `0729718100`.
- Web dashboard and Android app share this database when env / build flags are set.

## Start the local database

### Option A — Supabase CLI (needs Docker)
1. Start Docker.
2. `npx supabase start`
3. `npx supabase status` — copy API URL and anon key.

### Option B — Postgres + PostgREST (no Docker)
Used on machines without Docker. Clients still call `/rest/v1/...`.

```bash
# after Postgres is running and the migration is applied to database truckdispatch:
postgrest /tmp/postgrest.conf   # listen on 54322
node scripts/supabase-rest-proxy.mjs   # listen on 54321, strips /rest/v1
```

Local prototype anon JWT (role `anon`, secret `truck-dispatch-prototype-jwt-secret-32b`):

```
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJyb2xlIjoiYW5vbiIsImlzcyI6InRydWNrLWRpc3BhdGNoLWxvY2FsIn0.qwmLz-7QZkoOLqYtLk3aEW67RlWzNBVgBj5OTkuugD8
```

First-run check:

```bash
node scripts/verify-web-android-link.mjs
```

## Build the Android app
For a real phone, use this PC's LAN or Tailnet address. Debug builds allow HTTP to any host.

```bash
cd android
./gradlew assembleDebug -PSUPABASE_URL=http://<PC-LAN-OR-TAILNET-IP>:54321 -PSUPABASE_ANON_KEY=<anon key>
```

Default with no flags: `http://10.0.2.2:54321` (emulator) and a placeholder key.

## How the link works
1. Dispatcher signs in on the web with `APEX-2024`.
2. Dispatcher adds a driver (phone) and assigns a trip. Both rows go to Postgres.
3. Driver signs in on Android with the same code + phone (spaces / `+40` still match).
4. Android polls trips every 8 seconds. Web polls GPS positions every 2 seconds, and drivers and trips every 10 seconds.
5. Start trip on the phone → trip `in_progress`, driver `on_trip`, GPS pings land in `location_pings`.
6. Web map reads `latest_location_by_driver` and fits to those pings.

## Test on a phone
1. Install the debug APK.
2. Sign in: `APEX-2024` / `0729718100`.
3. Allow location.
4. Start a trip. On the web, wait ~10 s — status and map should update.

## Web dashboard
1. Copy `.env.example` to `.env` with `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (or `VITE_SUPABASE_ANON_KEY`).
2. `npm run dev` — login `APEX-2024`.
3. If env vars are missing, the web app stays in mock/localStorage mode.

## Warnings
- The migration's database rules allow open access. Local prototype only. On a hosted project, use rules that check the `x-company-code` header (see README, Security).
