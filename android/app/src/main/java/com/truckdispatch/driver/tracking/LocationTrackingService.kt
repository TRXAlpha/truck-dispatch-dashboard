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
 * A ping goes out at most every 15 seconds, or sooner if the phone
 * moved at least 25 metres. Failed pings stay in a small on-phone
 * queue and are sent when the network comes back.
 */
class LocationTrackingService : Service(), LocationListener {

    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private lateinit var locationManager: LocationManager
    private var lastSentAtMs = 0L
    private var lastLat = 0.0
    private var lastLng = 0.0

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        locationManager = getSystemService(LOCATION_SERVICE) as LocationManager
        createChannel()
        startForegroundWithType()
        if (hasLocationPermission()) {
            runCatching {
                if (locationManager.isProviderEnabled(LocationManager.GPS_PROVIDER)) {
                    locationManager.requestLocationUpdates(
                        LocationManager.GPS_PROVIDER, 5_000L, 10f, this
                    )
                }
                if (locationManager.isProviderEnabled(LocationManager.NETWORK_PROVIDER)) {
                    locationManager.requestLocationUpdates(
                        LocationManager.NETWORK_PROVIDER, 10_000L, 15f, this
                    )
                }
            }
        }
        // Send queued pings from earlier (offline period) if any.
        scope.launch { flushQueue() }
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        return START_STICKY
    }

    override fun onDestroy() {
        runCatching { locationManager.removeUpdates(this) }
        scope.cancel()
        super.onDestroy()
    }

    override fun onLocationChanged(location: Location) {
        val now = System.currentTimeMillis()
        val movedFar = distanceMeters(location.latitude, location.longitude, lastLat, lastLng) >= 25.0
        val waitedLong = now - lastSentAtMs >= 15_000L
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
                .onFailure {
                    SessionStore.enqueuePing(this@LocationTrackingService, ping)
                }
        }
    }

    private suspend fun flushQueue() {
        val queue = SessionStore.loadQueue(this)
        if (queue.isEmpty()) return
        val remaining = mutableListOf<LocationPingBody>()
        for (ping in queue) {
            runCatching { SupabaseClient.insertPing(ping) }
                .onFailure { remaining.add(ping) }
        }
        SessionStore.saveQueue(this, remaining)
    }

    private fun hasLocationPermission(): Boolean {
        val fine = ContextCompat.checkSelfPermission(
            this, Manifest.permission.ACCESS_FINE_LOCATION
        ) == PackageManager.PERMISSION_GRANTED
        val coarse = ContextCompat.checkSelfPermission(
            this, Manifest.permission.ACCESS_COARSE_LOCATION
        ) == PackageManager.PERMISSION_GRANTED
        return fine || coarse
    }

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
        if (lat1 == 0.0 && lng1 == 0.0) return Float.MAX_VALUE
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
        private const val CHANNEL_ID = "trip_tracking"
        private const val NOTIFICATION_ID = 1001

        fun start(context: Context) {
            ContextCompat.startForegroundService(
                context, Intent(context, LocationTrackingService::class.java)
            )
        }

        fun stop(context: Context) {
            context.stopService(Intent(context, LocationTrackingService::class.java))
        }
    }
}
