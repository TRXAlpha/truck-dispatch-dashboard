# Android app + local Supabase — run guide

## What is here
- `android/` — driver app. Material 3 (Compose). Runs on Android 9 and up (SDK 28). Includes armeabi-v7a for old 32-bit ARM phones, plus arm64-v8a.
- `TruckDispatch-driver.apk` — built test file. Same as `android/app/build/outputs/apk/debug/app-debug.apk`.
- `supabase/` — local database files. Tables: companies, drivers, trips, location_pings. Seed data: code `APEX-2024`, phone `0729718100`.

## Start the local database
1. Start Docker Desktop on this PC. Wait until it is open.
2. In the project folder run:
   - `npx supabase start`
   - `npx supabase status` — copy the API URL and the anon key.

Note: the database is not running yet. Docker was off when this was made. The files are ready, the server is not started.

## Build the app with the right database address
The app connects to the local database over the network. For a real phone, use this PC's Tailnet address (now `100.100.174.99`). The phone must be on the same Tailnet.

```bash
cd android
# set JAVA_HOME to JDK 21 first if needed
./gradlew assembleDebug -PSUPABASE_URL=http://100.100.174.99:54321 -PSUPABASE_ANON_KEY=<key from supabase status>
```

Default with no flags: `http://10.0.2.2:54321` and a placeholder key. That default is for an emulator only, not a real phone.

If the Tailnet IP changes: edit `android/app/src/main/res/xml/network_security_config.xml`, replace the old IP, then build again.

## Test on a phone
1. Copy the new APK to the phone and install it.
2. Open the app. Sign in: code `APEX-2024`, phone `0729718100`.
3. Allow location permission.
4. Start a trip, then check the Tracking tab. Set Battery to Unrestricted for this app, or the phone may stop tracking in the background.

## Web dashboard (same database)
1. Copy `.env.example` to `.env` and set:
   - `VITE_SUPABASE_URL` — from `supabase status` (e.g. `http://127.0.0.1:54321`)
   - `VITE_SUPABASE_ANON_KEY` — the `anon` key from `supabase status`
2. `npm run dev` — login with company code `APEX-2024`.
3. Drivers, trips, and map refresh read/write `public.drivers` / `public.trips` / `public.location_pings`.
4. If env vars are missing, the web app stays in mock/localStorage mode (offline demo).

## Warnings
- The database rules allow open access. This is for local prototype use only. Do not put this database on the public internet.
- The app was built and checked as a file. It was not tested on a real phone yet.
