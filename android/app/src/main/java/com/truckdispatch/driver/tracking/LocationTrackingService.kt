package com.truckdispatch.driver.tracking

import android.Manifest
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.content.pm.ServiceInfo
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.os.Build
import android.os.Bundle
import android.os.IBinder
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat
import com.truckdispatch.driver.MainActivity
import com.truckdispatch.driver.data.LocationPingBody
import com.truckdispatch.driver.data.SessionStore
import com.truckdispatch.driver.data.SupabaseClient
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone

/**
 * Sends the phone GPS position to Supabase while a trip runs.
 *
 * Uses the built-in Android location API (no Google services needed,
 * so it works on cheap old phones). Runs as a foreground service:
 * Android shows a notification and keeps it alive in the background.
 * GPS gives a fix every 2 seconds. A ping goes out when the phone moved
 * at least 10 metres since the last ping, or 10 seconds passed, but never
 * more often than every 2 seconds. Failed pings stay in a small on-phone
 * queue and are sent after the next ping that gets through.
 *
 * GPS fixes win over network (cell / Wi-Fi) fixes: a network fix is
 * used only when no GPS fix came in the last 30 seconds.
 */
class LocationTrackingService : Service(), LocationListener {

    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private lateinit var locationManager: LocationManager
    private var lastSentAtMs = 0L
    private var lastLat = 0.0
    private var lastLng = 0.0
    private var lastGpsFixAtMs = 0L
    private val queueLock = Mutex()

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        locationManager = getSystemService(LOCATION_SERVICE) as LocationManager
        createChannel()
        // Android 14+ throws if a location service starts without the
        // location permission, or from the background. Stop, do not crash.
        val started = hasLocationPermission() && runCatching { startForegroundWithType() }.isSuccess
        if (!started) {
            SessionStore.setTrackingOn(this, false)
            stopSelf()
            return
        }
        // Register each provider on its own. A provider that is off now
        // (for example GPS switched off) starts to send fixes once the
        // driver switches it on. One failing provider must not block the other.
        runCatching {
            locationManager.requestLocationUpdates(
                LocationManager.GPS_PROVIDER, MIN_PING_MS, 0f, this
            )
        }
        runCatching {
            locationManager.requestLocationUpdates(
                // 0 m: a parked phone indoors (no GPS fix) must still report.
                LocationManager.NETWORK_PROVIDER, 10_000L, 0f, this
            )
        }
        // Send queued pings from earlier (offline period) if any.
        scope.launch { flushQueue() }
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        // intent == null: Android restarted the service after it killed the
        // app. Keep going only if tracking was still on at that time.
        if (intent == null && !SessionStore.isTrackingOn(this)) {
            stopSelf()
            return START_NOT_STICKY
        }
        return START_STICKY
    }

    override fun onDestroy() {
        runCatching { locationManager.removeUpdates(this) }
        scope.cancel()
        super.onDestroy()
    }

    override fun onLocationChanged(location: Location) {
        val now = System.currentTimeMillis()
        if (location.provider == LocationManager.GPS_PROVIDER) {
            lastGpsFixAtMs = now
        } else if (now - lastGpsFixAtMs < 30_000L) {
            return // A fresh GPS fix is better than a network fix.
        }
        if (now - lastSentAtMs < MIN_PING_MS) return
        val movedFar = distanceMeters(location.latitude, location.longitude, lastLat, lastLng) >= 10.0
        val waitedLong = now - lastSentAtMs >= 10_000L
        if (lastSentAtMs == 0L || waitedLong || movedFar) {
            lastSentAtMs = now
            lastLat = location.latitude
            lastLng = location.longitude
            sendPing(location)
        }
    }

    // Android 12+ and earlier both call one of these; both do the same work.
    override fun onLocationChanged(locations: MutableList<Location>) {
        locations.lastOrNull()?.let { onLocationChanged(it) }
    }

    override fun onStatusChanged(provider: String?, status: Int, extras: Bundle?) {}
    override fun onProviderEnabled(provider: String) {}
    override fun onProviderDisabled(provider: String) {}

    private fun sendPing(location: Location) {
        scope.launch {
            val session = SessionStore.loadSession(this@LocationTrackingService) ?: return@launch
            val ping = LocationPingBody(
                companyId = session.companyId,
                driverId = session.driverId,
                tripId = SessionStore.trackingTrip(this@LocationTrackingService),
                latitude = location.latitude,
                longitude = location.longitude,
                accuracy = if (location.hasAccuracy()) location.accuracy.toDouble() else null,
                speed = if (location.hasSpeed()) location.speed.toDouble() else null,
                bearing = if (location.hasBearing()) location.bearing.toDouble() else null,
                recordedAt = utcNowIso(),
            )
            runCatching { SupabaseClient.insertPing(ping) }
                .onSuccess { flushQueue() } // Network is back: send old pings.
                .onFailure {
                    queueLock.withLock {
                        SessionStore.enqueuePing(this@LocationTrackingService, ping)
                    }
                }
        }
    }

    /** Sends queued pings, oldest first. Stops at the first failure. */
    private suspend fun flushQueue() = queueLock.withLock {
        val queue = SessionStore.loadQueue(this)
        if (queue.isEmpty()) return@withLock
        var sent = 0
        for (ping in queue) {
            if (runCatching { SupabaseClient.insertPing(ping) }.isFailure) break
            sent++
        }
        SessionStore.saveQueue(this, queue.drop(sent))
    }

    private fun hasLocationPermission(): Boolean = hasPermission(this)

    private fun startForegroundWithType() {
        val notification = buildNotification()
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            startForeground(
                NOTIFICATION_ID, notification,
                ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION,
            )
        } else {
            startForeground(NOTIFICATION_ID, notification)
        }
    }

    private fun buildNotification(): Notification {
        val openIntent = PendingIntent.getActivity(
            this, 0,
            Intent(this, MainActivity::class.java),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_menu_mylocation)
            .setContentTitle("Trip tracking on")
            .setContentText("Sending your location to the dispatcher")
            .setOngoing(true)
            .setContentIntent(openIntent)
            .build()
    }

    private fun createChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val manager = getSystemService(NotificationManager::class.java)
            manager.createNotificationChannel(
                NotificationChannel(
                    CHANNEL_ID, "Trip tracking", NotificationManager.IMPORTANCE_LOW
                ).apply {
                    description = "Shows while your location is being sent"
                }
            )
        }
    }

    private fun distanceMeters(lat1: Double, lng1: Double, lat2: Double, lng2: Double): Float {
        if (lat2 == 0.0 && lng2 == 0.0) return Float.MAX_VALUE // No earlier ping.
        val results = FloatArray(1)
        Location.distanceBetween(lat1, lng1, lat2, lng2, results)
        return results[0]
    }

    private fun utcNowIso(): String {
        val format = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US)
        format.timeZone = TimeZone.getTimeZone("UTC")
        return format.format(Date())
    }

    companion object {
        private const val MIN_PING_MS = 2_000L
        private const val CHANNEL_ID = "trip_tracking"
        private const val NOTIFICATION_ID = 1001

        /** True if the phone allows precise or approximate location. */
        fun hasPermission(context: Context): Boolean =
            ContextCompat.checkSelfPermission(
                context, Manifest.permission.ACCESS_FINE_LOCATION
            ) == PackageManager.PERMISSION_GRANTED ||
                ContextCompat.checkSelfPermission(
                    context, Manifest.permission.ACCESS_COARSE_LOCATION
                ) == PackageManager.PERMISSION_GRANTED

        /**
         * Starts tracking. Returns false (and starts nothing) when location
         * permission is off: a location service without it crashes on
         * Android 14+.
         */
        fun start(context: Context): Boolean {
            if (!hasPermission(context)) return false
            SessionStore.setTrackingOn(context, true)
            return runCatching {
                ContextCompat.startForegroundService(
                    context, Intent(context, LocationTrackingService::class.java)
                )
            }.isSuccess
        }

        fun stop(context: Context) {
            SessionStore.setTrackingOn(context, false)
            context.stopService(Intent(context, LocationTrackingService::class.java))
        }
    }
}
