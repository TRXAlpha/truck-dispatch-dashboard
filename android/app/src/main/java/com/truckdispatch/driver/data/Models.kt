package com.truckdispatch.driver.data

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

/** One company row. Login checks the security code against this. */
@Serializable
data class CompanyRow(
    val id: String,
    val name: String,
    @SerialName("security_code") val securityCode: String,
)

/** One driver row. Login checks code + phone against this. */
@Serializable
data class DriverRow(
    val id: String,
    @SerialName("company_id") val companyId: String,
    val name: String,
    val phone: String,
    val status: String = "available",
    @SerialName("current_trip_id") val currentTripId: String? = null,
)

/** One trip row. Field names match the web Trip type in src/types. */
@Serializable
data class TripRow(
    val id: String,
    @SerialName("company_id") val companyId: String,
    @SerialName("driver_id") val driverId: String,
    val status: String,
    @SerialName("start_label") val startLabel: String? = null,
    @SerialName("end_label") val endLabel: String? = null,
    @SerialName("start_lat") val startLat: Double? = null,
    @SerialName("start_lng") val startLng: Double? = null,
    @SerialName("end_lat") val endLat: Double? = null,
    @SerialName("end_lng") val endLng: Double? = null,
    @SerialName("distance_km") val distanceKm: Double = 0.0,
    @SerialName("scheduled_start_time") val scheduledStartTime: String? = null,
    @SerialName("scheduled_end_time") val scheduledEndTime: String? = null,
    @SerialName("actual_start_time") val actualStartTime: String? = null,
    @SerialName("actual_end_time") val actualEndTime: String? = null,
    val notes: String? = null,
)

/** Body sent when the phone uploads one GPS point. */
@Serializable
data class LocationPingBody(
    @SerialName("company_id") val companyId: String,
    @SerialName("driver_id") val driverId: String,
    @SerialName("trip_id") val tripId: String? = null,
    val latitude: Double,
    val longitude: Double,
    val accuracy: Double? = null,
    val speed: Double? = null,
    val bearing: Double? = null,
    @SerialName("recorded_at") val recordedAt: String,
)

/** Body for changing a trip status. Only present fields are sent. */
@Serializable
data class TripStatusBody(
    val status: String,
    @SerialName("actual_start_time") val actualStartTime: String? = null,
    @SerialName("actual_end_time") val actualEndTime: String? = null,
)

/** Body for changing a driver status. */
@Serializable
data class DriverStatusBody(
    val status: String,
    @SerialName("current_trip_id") val currentTripId: String? = null,
)

/** Saved login on the phone (SharedPreferences JSON). */
@Serializable
data class Session(
    val companyId: String,
    val companyName: String,
    val driverId: String,
    val driverName: String,
    val phone: String,
    /** Security code sent as x-company-code on every request. */
    val companyCode: String = "",
)
