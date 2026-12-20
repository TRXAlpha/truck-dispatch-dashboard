package com.truckdispatch.driver.data

import android.content.Context
import com.truckdispatch.driver.BuildConfig
import io.ktor.client.HttpClient
import io.ktor.client.call.body
import io.ktor.client.engine.okhttp.OkHttp
import io.ktor.client.plugins.contentnegotiation.ContentNegotiation
import io.ktor.client.request.get
import io.ktor.client.request.header
import io.ktor.client.request.patch
import io.ktor.client.request.post
import io.ktor.client.request.setBody
import io.ktor.client.statement.bodyAsText
import io.ktor.http.ContentType
import io.ktor.http.contentType
import io.ktor.serialization.kotlinx.json.json
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put

/**
 * Small client for the local Supabase database.
 *
 * Supabase is a Postgres database with a web API on top (PostgREST).
 * This talks to that API over HTTP. The URL and key come from the
 * local stack: run `supabase status` on the PC to see them.
 */
object SupabaseClient {

    private val json = Json {
        ignoreUnknownKeys = true
        explicitNulls = false
    }

    val http: HttpClient = HttpClient(OkHttp) {
        install(ContentNegotiation) {
            json(json)
        }
    }

    private val baseUrl: String = BuildConfig.SUPABASE_URL.trimEnd('/')
    private val anonKey: String = BuildConfig.SUPABASE_ANON_KEY

    /**
     * The company security code. The database rules show a company's rows
     * only when the request sends its code in the x-company-code header.
     */
    @Volatile
    var companyCode: String = ""

    fun isConfigured(): Boolean =
        anonKey.isNotBlank() && anonKey != "REPLACE_WITH_LOCAL_ANON_KEY" && baseUrl.isNotBlank()

    /** Find a company by its security code. Returns null if not found. */
    suspend fun findCompanyByCode(code: String): CompanyRow? {
        companyCode = code
        val rows: List<CompanyRow> = http.get("$baseUrl/rest/v1/companies") {
            header("apikey", anonKey)
            header("Authorization", "Bearer $anonKey")
            header("x-company-code", companyCode)
            url {
                parameters.append("select", "id,name,security_code")
                parameters.append("security_code", "eq.$code")
                parameters.append("limit", "1")
            }
        }.body()
        return rows.firstOrNull()
    }

    /**
     * Find a driver of this company by phone number.
     * Matches digits only so "0729 718 100" and "+40 729 718 100" still hit "0729718100".
     */
    suspend fun findDriver(companyId: String, phone: String): DriverRow? {
        val rows: List<DriverRow> = http.get("$baseUrl/rest/v1/drivers") {
            header("apikey", anonKey)
            header("Authorization", "Bearer $anonKey")
            header("x-company-code", companyCode)
            url {
                parameters.append("select", "id,company_id,name,phone,status,current_trip_id")
                parameters.append("company_id", "eq.$companyId")
            }
        }.body()
        return rows.firstOrNull { phonesMatch(it.phone, phone) }
    }

    /** All trips for this driver, newest first. */
    suspend fun tripsForDriver(driverId: String): List<TripRow> {
        val rows: List<TripRow> = http.get("$baseUrl/rest/v1/trips") {
            header("apikey", anonKey)
            header("Authorization", "Bearer $anonKey")
            header("x-company-code", companyCode)
            url {
                parameters.append("select", "*")
                parameters.append("driver_id", "eq.$driverId")
                parameters.append("order", "scheduled_start_time.desc")
            }
        }.body()
        return rows
    }

    /** Upload one GPS point. Throws on network error so caller can retry later. */
    suspend fun insertPing(ping: LocationPingBody) {
        val tripId = ping.tripId?.takeIf { UUID_RE.matches(it) }
        val body = ping.copy(tripId = tripId)
        val response = http.post("$baseUrl/rest/v1/location_pings") {
            header("apikey", anonKey)
            header("Authorization", "Bearer $anonKey")
            header("x-company-code", companyCode)
            header("Prefer", "return=minimal")
            contentType(ContentType.Application.Json)
            setBody(body)
        }
        if (response.status.value !in 200..299) {
            throw IllegalStateException("Ping failed: ${response.status} ${response.bodyAsText()}")
        }
    }

    /** Change a trip status (scheduled, in_progress, completed, cancelled). */
    suspend fun updateTripStatus(tripId: String, body: TripStatusBody) {
        val response = http.patch("$baseUrl/rest/v1/trips") {
            header("apikey", anonKey)
            header("Authorization", "Bearer $anonKey")
            header("x-company-code", companyCode)
            header("Prefer", "return=minimal")
            contentType(ContentType.Application.Json)
            url { parameters.append("id", "eq.$tripId") }
            setBody(body)
        }
        if (response.status.value !in 200..299) {
            throw IllegalStateException("Trip update failed: ${response.status} ${response.bodyAsText()}")
        }
    }

    /**
     * Change a driver status. Sends current_trip_id even when null so the
     * dispatcher map can clear the assignment after complete/cancel.
     */
    suspend fun updateDriverStatus(driverId: String, body: DriverStatusBody) {
        val payload = buildJsonObject {
            put("status", body.status)
            if (body.currentTripId == null) put("current_trip_id", JsonNull)
            else put("current_trip_id", body.currentTripId)
        }
        val response = http.patch("$baseUrl/rest/v1/drivers") {
            header("apikey", anonKey)
            header("Authorization", "Bearer $anonKey")
            header("x-company-code", companyCode)
            header("Prefer", "return=minimal")
            contentType(ContentType.Application.Json)
            url { parameters.append("id", "eq.$driverId") }
            setBody(payload)
        }
        if (response.status.value !in 200..299) {
            throw IllegalStateException("Driver update failed: ${response.status} ${response.bodyAsText()}")
        }
    }

    private val UUID_RE =
        Regex("^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$")

    fun digitsOnly(phone: String): String = phone.filter { it.isDigit() }

    /** True when the two numbers share the same last 9 digits (covers 0 / +40 prefixes). */
    fun phonesMatch(stored: String, typed: String): Boolean {
        val a = digitsOnly(stored)
        val b = digitsOnly(typed)
        if (a.isEmpty() || b.isEmpty()) return false
        if (a == b) return true
        val n = 9
        return a.length >= n && b.length >= n && a.takeLast(n) == b.takeLast(n)
    }
}

/** Saves and reads the login session and the offline ping queue. */
object SessionStore {
    private const val PREFS = "truck_dispatch_driver"
    private const val KEY_SESSION = "session"
    private const val KEY_QUEUE = "ping_queue"
    private const val KEY_TRACKING_TRIP = "tracking_trip_id"
    private const val KEY_TRACKING_ON = "tracking_on"

    private val json = Json { ignoreUnknownKeys = true; explicitNulls = false }

    fun saveSession(context: Context, session: Session) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .edit()
            .putString(KEY_SESSION, json.encodeToString(session))
            .apply()
    }

    fun loadSession(context: Context): Session? {
        val raw = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .getString(KEY_SESSION, null) ?: return null
        val session = runCatching { json.decodeFromString<Session>(raw) }.getOrNull()
            ?: return null
        // Sessions from v1.0 have no company code. The database hides all
        // rows without it, so the driver must sign in again.
        if (session.companyCode.isBlank()) return null
        SupabaseClient.companyCode = session.companyCode
        return session
    }

    fun clearSession(context: Context) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .edit()
            .remove(KEY_SESSION)
            .remove(KEY_TRACKING_TRIP)
            .apply()
    }

    fun setTrackingTrip(context: Context, tripId: String?) {
        val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        if (tripId == null) prefs.edit().remove(KEY_TRACKING_TRIP).apply()
        else prefs.edit().putString(KEY_TRACKING_TRIP, tripId).apply()
    }

    fun trackingTrip(context: Context): String? =
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .getString(KEY_TRACKING_TRIP, null)

    /** True while the driver wants location sent (trip or manual). */
    fun setTrackingOn(context: Context, on: Boolean) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .edit().putBoolean(KEY_TRACKING_ON, on).apply()
    }

    fun isTrackingOn(context: Context): Boolean =
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .getBoolean(KEY_TRACKING_ON, false)

    /** Pings saved while offline, so they can be sent later. */
    fun enqueuePing(context: Context, ping: LocationPingBody) {
        val queue = loadQueue(context).toMutableList()
        queue.add(ping)
        saveQueue(context, queue.takeLast(200))
    }

    fun loadQueue(context: Context): List<LocationPingBody> {
        val raw = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .getString(KEY_QUEUE, null) ?: return emptyList()
        return runCatching { json.decodeFromString<List<LocationPingBody>>(raw) }
            .getOrDefault(emptyList())
    }

    fun saveQueue(context: Context, queue: List<LocationPingBody>) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .edit()
            .putString(KEY_QUEUE, json.encodeToString(queue))
            .apply()
    }
}
