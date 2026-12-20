package com.truckdispatch.driver

import android.Manifest
import android.content.ActivityNotFoundException
import android.content.Intent
import android.content.pm.PackageManager
import android.location.Location
import android.location.LocationManager
import android.net.Uri
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.List
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.DirectionsCar
import androidx.compose.material.icons.filled.Info
import androidx.compose.material.icons.filled.LocalShipping
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material.icons.filled.Navigation
import androidx.compose.material.icons.automirrored.filled.ExitToApp
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Phone
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Schedule
import androidx.compose.material.icons.filled.Business
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import kotlinx.coroutines.delay
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import com.truckdispatch.driver.data.DriverStatusBody
import com.truckdispatch.driver.data.Session
import com.truckdispatch.driver.data.SessionStore
import com.truckdispatch.driver.data.SupabaseClient
import com.truckdispatch.driver.data.TripRow
import com.truckdispatch.driver.data.TripStatusBody
import com.truckdispatch.driver.tracking.LocationTrackingService
import kotlinx.coroutines.launch
import java.net.URLEncoder
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone

private val Navy = Color(0xFF0B4F8C)
private val NavyDark = Color(0xFF082F54)
private val Amber = Color(0xFFB25F00)

private val LightScheme = lightColorScheme(
    primary = Navy,
    onPrimary = Color.White,
    primaryContainer = Color(0xFFD7E9FF),
    onPrimaryContainer = NavyDark,
    secondary = Amber,
    onSecondary = Color.White,
    secondaryContainer = Color(0xFFFFDFB4),
    onSecondaryContainer = Color(0xFF4A2A00),
    surface = Color(0xFFF5F8FC),
    surfaceVariant = Color(0xFFE3EAF2),
    onSurface = Color(0xFF101A24),
    onSurfaceVariant = Color(0xFF54626F),
    error = Color(0xFFB3261E),
    errorContainer = Color(0xFFF9DEDC),
    onErrorContainer = Color(0xFF410E0B),
)

private val DarkScheme = darkColorScheme(
    primary = Color(0xFF9CC8FF),
    onPrimary = Color(0xFF00325B),
    primaryContainer = Color(0xFF123E66),
    onPrimaryContainer = Color(0xFFD7E9FF),
    secondary = Color(0xFFFFBE78),
    onSecondary = Color(0xFF4A2A00),
    secondaryContainer = Color(0xFF6B4210),
    onSecondaryContainer = Color(0xFFFFDFB4),
    surface = Color(0xFF0E151D),
    surfaceVariant = Color(0xFF27333F),
    onSurface = Color(0xFFE4EBF1),
    onSurfaceVariant = Color(0xFFACBAC6),
    error = Color(0xFFFFB4AB),
    errorContainer = Color(0xFF8C1D18),
    onErrorContainer = Color(0xFFFFDAD6),
)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            val dark = isSystemInDarkTheme()
            MaterialTheme(colorScheme = if (dark) DarkScheme else LightScheme) {
                Surface(modifier = Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.surface) {
                    DriverApp()
                }
            }
        }
    }
}

private enum class Tab(val label: String) {
    TRIPS("Trips"), TRACKING("Tracking"), PROFILE("Profile")
}

@Composable
private fun DriverApp() {
    val context = LocalContext.current
    var session by remember { mutableStateOf(SessionStore.loadSession(context)) }
    var tab by remember { mutableStateOf(Tab.TRIPS) }

    if (session == null) {
        LoginScreen(onLoggedIn = { session = SessionStore.loadSession(context) })
        return
    }

    val current = session!!
    Scaffold(
        bottomBar = {
            NavigationBar(containerColor = MaterialTheme.colorScheme.surface) {
                NavigationBarItem(
                    selected = tab == Tab.TRIPS,
                    onClick = { tab = Tab.TRIPS },
                    icon = { Icon(Icons.AutoMirrored.Filled.List, contentDescription = "Trips") },
                    label = { Text("Trips") },
                )
                NavigationBarItem(
                    selected = tab == Tab.TRACKING,
                    onClick = { tab = Tab.TRACKING },
                    icon = { Icon(Icons.Filled.LocationOn, contentDescription = "Tracking") },
                    label = { Text("Tracking") },
                )
                NavigationBarItem(
                    selected = tab == Tab.PROFILE,
                    onClick = { tab = Tab.PROFILE },
                    icon = { Icon(Icons.Filled.Person, contentDescription = "Profile") },
                    label = { Text("Profile") },
                )
            }
        }
    ) { padding ->
        when (tab) {
            Tab.TRIPS -> TripsScreen(current, padding)
            Tab.TRACKING -> TrackingScreen(current, padding)
            Tab.PROFILE -> ProfileScreen(
                session = current,
                padding = padding,
                onSignOut = {
                    LocationTrackingService.stop(context)
                    SessionStore.clearSession(context)
                    session = null
                },
            )
        }
    }
}

@Composable
private fun BrandHeader(driverName: String, companyName: String) {
    Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.fillMaxWidth()) {
        Box(
            modifier = Modifier
                .size(48.dp)
                .clip(CircleShape)
                .background(MaterialTheme.colorScheme.primaryContainer),
            contentAlignment = Alignment.Center,
        ) {
            Icon(
                Icons.Filled.LocalShipping,
                contentDescription = null,
                tint = MaterialTheme.colorScheme.onPrimaryContainer,
                modifier = Modifier.size(26.dp),
            )
        }
        Spacer(Modifier.width(12.dp))
        Column(modifier = Modifier.weight(1f)) {
            Text(
                "Hello, ${driverName.substringBefore(" ")}",
                fontSize = 20.sp,
                fontWeight = FontWeight.Bold,
                color = MaterialTheme.colorScheme.onSurface,
            )
            Text(
                companyName,
                fontSize = 13.sp,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
        Box(
            modifier = Modifier
                .clip(RoundedCornerShape(50))
                .background(MaterialTheme.colorScheme.primaryContainer)
                .padding(horizontal = 12.dp, vertical = 6.dp),
        ) {
            Text(
                "Driver",
                fontSize = 12.sp,
                fontWeight = FontWeight.SemiBold,
                color = MaterialTheme.colorScheme.onPrimaryContainer,
            )
        }
    }
}

@Composable
private fun LoginScreen(onLoggedIn: () -> Unit) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var code by remember { mutableStateOf("") }
    var phone by remember { mutableStateOf("") }
    var busy by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(horizontal = 24.dp),
        verticalArrangement = Arrangement.Center,
    ) {
        Box(
            modifier = Modifier
                .size(76.dp)
                .clip(RoundedCornerShape(24.dp))
                .background(MaterialTheme.colorScheme.primary),
            contentAlignment = Alignment.Center,
        ) {
            Icon(
                Icons.Filled.LocalShipping,
                contentDescription = null,
                tint = MaterialTheme.colorScheme.onPrimary,
                modifier = Modifier.size(42.dp),
            )
        }
        Spacer(Modifier.height(20.dp))
        Text("Truck Dispatch", fontSize = 34.sp, fontWeight = FontWeight.Bold)
        Text(
            "Your trips, your route, your location - all in one place.",
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            fontSize = 15.sp,
        )
        Spacer(Modifier.height(28.dp))

        Card(
            shape = RoundedCornerShape(24.dp),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.55f)),
            elevation = CardDefaults.cardElevation(defaultElevation = 0.dp),
            modifier = Modifier.fillMaxWidth(),
        ) {
            Column(modifier = Modifier.padding(20.dp)) {
                OutlinedTextField(
                    value = code,
                    onValueChange = { code = it },
                    label = { Text("Company security code") },
                    placeholder = { Text("APEX-2024") },
                    singleLine = true,
                    shape = RoundedCornerShape(16.dp),
                    modifier = Modifier.fillMaxWidth(),
                )
                Spacer(Modifier.height(14.dp))
                OutlinedTextField(
                    value = phone,
                    onValueChange = { phone = it },
                    label = { Text("Phone number") },
                    placeholder = { Text("0729718100") },
                    singleLine = true,
                    shape = RoundedCornerShape(16.dp),
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
                    modifier = Modifier.fillMaxWidth(),
                )
                if (error != null) {
                    Spacer(Modifier.height(12.dp))
                    Text(error!!, color = MaterialTheme.colorScheme.error, fontSize = 14.sp)
                }
                Spacer(Modifier.height(20.dp))
                Button(
                    onClick = {
                        busy = true
                        error = null
                        scope.launch {
                            try {
                                if (!SupabaseClient.isConfigured()) {
                                    error = "Database key is not set in this app build. See ANDROID_SUPABASE.md."
                                    return@launch
                                }
                                val company = SupabaseClient.findCompanyByCode(code.trim().uppercase())
                                if (company == null) {
                                    error = "Wrong security code."
                                    return@launch
                                }
                                val driver = SupabaseClient.findDriver(company.id, phone.trim())
                                if (driver == null) {
                                    error = "No driver with this phone number in this company."
                                    return@launch
                                }
                                SessionStore.saveSession(
                                    context,
                                    Session(company.id, company.name, driver.id, driver.name, driver.phone, company.securityCode),
                                )
                                onLoggedIn()
                            } catch (e: Exception) {
                                error = "Cannot reach the server. Check the server is on and the phone is on the same network."
                            } finally {
                                busy = false
                            }
                        }
                    },
                    enabled = !busy && code.isNotBlank() && phone.isNotBlank(),
                    shape = RoundedCornerShape(16.dp),
                    modifier = Modifier.fillMaxWidth().height(54.dp),
                ) {
                    if (busy) CircularProgressIndicator(modifier = Modifier.size(22.dp), color = MaterialTheme.colorScheme.onPrimary)
                    else Text("Sign in", fontSize = 16.sp, fontWeight = FontWeight.SemiBold)
                }
            }
        }

        Spacer(Modifier.height(16.dp))
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(16.dp))
                .background(MaterialTheme.colorScheme.secondaryContainer)
                .padding(14.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Icon(Icons.Filled.Info, contentDescription = null, tint = MaterialTheme.colorScheme.onSecondaryContainer, modifier = Modifier.size(20.dp))
            Spacer(Modifier.width(10.dp))
            Text(
                "Demo login:  code APEX-2024  •  phone 0729718100",
                color = MaterialTheme.colorScheme.onSecondaryContainer,
                fontSize = 13.sp,
                fontWeight = FontWeight.Medium,
            )
        }
        Spacer(Modifier.height(24.dp))
        Text(
            "Truck Dispatch driver app",
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            fontSize = 12.sp,
            modifier = Modifier.align(Alignment.CenterHorizontally),
        )
    }
}

@Composable
private fun TripsScreen(session: Session, padding: PaddingValues) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var trips by remember { mutableStateOf<List<TripRow>>(emptyList()) }
    var loading by remember { mutableStateOf(true) }
    var error by remember { mutableStateOf<String?>(null) }
    var notice by remember { mutableStateOf<String?>(null) }

    fun reload(showSpinner: Boolean = true) {
        if (showSpinner) loading = true
        scope.launch {
            runCatching { SupabaseClient.tripsForDriver(session.driverId) }
                .onSuccess { loaded ->
                    trips = loaded
                    error = null
                    // A trip can already be in progress: started on another
                    // phone, or by the dispatcher. Attach pings to it and make
                    // sure tracking runs, so the dashboard links the position.
                    val active = loaded.firstOrNull { it.status == "in_progress" }
                    if (active != null && SessionStore.trackingTrip(context) != active.id) {
                        SessionStore.setTrackingTrip(context, active.id)
                        if (!SessionStore.isTrackingOn(context)) LocationTrackingService.start(context)
                    }
                }
                .onFailure { error = "Cannot load trips. Check the network, then try again." }
            loading = false
        }
    }

    LaunchedEffect(session.driverId) {
        reload()
        while (true) {
            delay(8_000)
            reload(showSpinner = false)
        }
    }

    val scheduledCount = trips.count { it.status == "scheduled" }
    val activeCount = trips.count { it.status == "in_progress" }

    LazyColumn(
        modifier = Modifier.fillMaxSize().padding(padding),
        contentPadding = PaddingValues(20.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        item { BrandHeader(session.driverName, session.companyName) }
        item {
            Column {
                Text("My trips", fontSize = 28.sp, fontWeight = FontWeight.Bold)
                Text(
                    "Trips assigned to you by the dispatcher. This list refreshes automatically.",
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    fontSize = 14.sp,
                )
                TextButton(onClick = { reload() }) { Text("Refresh trips") }
            }
        }
        notice?.let { text ->
            item {
                Card(
                    shape = RoundedCornerShape(16.dp),
                    colors = CardDefaults.cardColors(
                        containerColor = if (text.contains("OFF")) MaterialTheme.colorScheme.errorContainer
                        else MaterialTheme.colorScheme.secondaryContainer,
                    ),
                    elevation = CardDefaults.cardElevation(defaultElevation = 0.dp),
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Row(modifier = Modifier.padding(start = 16.dp), verticalAlignment = Alignment.CenterVertically) {
                        Text(text, fontSize = 14.sp, modifier = Modifier.weight(1f))
                        TextButton(onClick = { notice = null }) { Text("OK") }
                    }
                }
            }
        }
        if (!loading && error == null && trips.isNotEmpty()) {
            item {
                Row(horizontalArrangement = Arrangement.spacedBy(12.dp), modifier = Modifier.fillMaxWidth()) {
                    SummaryCard(
                        title = "Scheduled",
                        value = scheduledCount.toString(),
                        modifier = Modifier.weight(1f),
                        container = MaterialTheme.colorScheme.primaryContainer,
                        onContainer = MaterialTheme.colorScheme.onPrimaryContainer,
                    )
                    SummaryCard(
                        title = "On the road",
                        value = activeCount.toString(),
                        modifier = Modifier.weight(1f),
                        container = MaterialTheme.colorScheme.secondaryContainer,
                        onContainer = MaterialTheme.colorScheme.onSecondaryContainer,
                    )
                }
            }
        }
        when {
            loading -> item {
                Box(modifier = Modifier.fillMaxWidth().padding(vertical = 40.dp), contentAlignment = Alignment.Center) {
                    CircularProgressIndicator()
                }
            }
            error != null -> item {
                Card(
                    shape = RoundedCornerShape(20.dp),
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.errorContainer),
                    elevation = CardDefaults.cardElevation(defaultElevation = 0.dp),
                ) {
                    Column(modifier = Modifier.padding(18.dp)) {
                        Text(error!!, color = MaterialTheme.colorScheme.onErrorContainer)
                        Spacer(Modifier.height(12.dp))
                        Button(onClick = { reload() }, shape = RoundedCornerShape(12.dp)) { Text("Try again") }
                    }
                }
            }
            trips.isEmpty() -> item {
                Card(
                    shape = RoundedCornerShape(20.dp),
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.55f)),
                    elevation = CardDefaults.cardElevation(defaultElevation = 0.dp),
                ) {
                    Column(modifier = Modifier.padding(20.dp)) {
                        Text("No trips yet", fontWeight = FontWeight.Bold, fontSize = 17.sp)
                        Spacer(Modifier.height(6.dp))
                        Text(
                            "Ask the dispatcher to assign a trip. It will show up here.",
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                }
            }
            else -> items(trips, key = { it.id }) { trip ->
                TripCard(
                    trip = trip,
                    onAction = { action ->
                        scope.launch {
                            val now = utcNow()
                            runCatching {
                                when (action) {
                                    "start" -> {
                                        SupabaseClient.updateTripStatus(
                                            trip.id,
                                            TripStatusBody("in_progress", actualStartTime = now),
                                        )
                                        SupabaseClient.updateDriverStatus(
                                            session.driverId,
                                            DriverStatusBody("on_trip", trip.id),
                                        )
                                        SessionStore.setTrackingTrip(context, trip.id)
                                        // Waze does not open by itself. The driver taps
                                        // "Open in Waze" when they want directions.
                                        notice = if (LocationTrackingService.start(context)) {
                                            "Trip started. Your location is being sent."
                                        } else {
                                            "Trip started, but location is OFF. Open the Tracking tab and allow location."
                                        }
                                    }
                                    "waze" -> openInWaze(context, trip)
                                    "complete" -> {
                                        SupabaseClient.updateTripStatus(
                                            trip.id,
                                            TripStatusBody("completed", actualEndTime = now),
                                        )
                                        SupabaseClient.updateDriverStatus(
                                            session.driverId,
                                            DriverStatusBody("available", null),
                                        )
                                        SessionStore.setTrackingTrip(context, null)
                                        LocationTrackingService.stop(context)
                                    }
                                    "cancel" -> {
                                        SupabaseClient.updateTripStatus(
                                            trip.id,
                                            TripStatusBody("cancelled", actualEndTime = now),
                                        )
                                        SupabaseClient.updateDriverStatus(
                                            session.driverId,
                                            DriverStatusBody("available", null),
                                        )
                                        SessionStore.setTrackingTrip(context, null)
                                        LocationTrackingService.stop(context)
                                    }
                                }
                            }.onSuccess { reload() }
                                .onFailure { error = "Could not save. Check the network and try again." }
                        }
                    },
                )
            }
        }
    }
}

@Composable
private fun SummaryCard(title: String, value: String, modifier: Modifier, container: Color, onContainer: Color) {
    Card(
        shape = RoundedCornerShape(20.dp),
        colors = CardDefaults.cardColors(containerColor = container),
        elevation = CardDefaults.cardElevation(defaultElevation = 0.dp),
        modifier = modifier,
    ) {
        Column(modifier = Modifier.padding(16.dp)) {
            Text(title, color = onContainer, fontSize = 13.sp, fontWeight = FontWeight.Medium)
            Text(value, color = onContainer, fontSize = 28.sp, fontWeight = FontWeight.Bold)
        }
    }
}

@Composable
private fun StatusPill(status: String) {
    val (bg, fg, dot) = when (status) {
        "in_progress" -> Triple(
            MaterialTheme.colorScheme.secondaryContainer,
            MaterialTheme.colorScheme.onSecondaryContainer,
            MaterialTheme.colorScheme.secondary,
        )
        "completed" -> Triple(
            MaterialTheme.colorScheme.primaryContainer,
            MaterialTheme.colorScheme.onPrimaryContainer,
            MaterialTheme.colorScheme.primary,
        )
        "cancelled" -> Triple(
            MaterialTheme.colorScheme.errorContainer,
            MaterialTheme.colorScheme.onErrorContainer,
            MaterialTheme.colorScheme.error,
        )
        else -> Triple(
            MaterialTheme.colorScheme.surfaceVariant,
            MaterialTheme.colorScheme.onSurfaceVariant,
            MaterialTheme.colorScheme.onSurfaceVariant,
        )
    }
    Row(
        modifier = Modifier
            .clip(RoundedCornerShape(50))
            .background(bg)
            .padding(horizontal = 12.dp, vertical = 6.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(modifier = Modifier.size(8.dp).clip(CircleShape).background(dot))
        Spacer(Modifier.width(8.dp))
        Text(statusLabel(status), color = fg, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
    }
}

@Composable
private fun MetaChip(icon: ImageVector, text: String) {
    Row(
        modifier = Modifier
            .clip(RoundedCornerShape(50))
            .background(MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.7f))
            .padding(horizontal = 12.dp, vertical = 7.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Icon(icon, contentDescription = null, tint = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.size(16.dp))
        Spacer(Modifier.width(6.dp))
        Text(text, color = MaterialTheme.colorScheme.onSurfaceVariant, fontSize = 13.sp, fontWeight = FontWeight.Medium)
    }
}

@Composable
private fun TripCard(trip: TripRow, onAction: (String) -> Unit) {
    Card(
        shape = RoundedCornerShape(24.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.45f)),
        elevation = CardDefaults.cardElevation(defaultElevation = 0.dp),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Column(modifier = Modifier.padding(20.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.fillMaxWidth()) {
                StatusPill(trip.status)
                Spacer(Modifier.weight(1f))
                Icon(
                    if (trip.status == "completed") Icons.Filled.CheckCircle else Icons.Filled.DirectionsCar,
                    contentDescription = null,
                    tint = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.size(22.dp),
                )
            }
            Spacer(Modifier.height(18.dp))

            // Route: start dot, line, destination pin.
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(
                    modifier = Modifier.size(12.dp).clip(CircleShape)
                        .border(3.dp, MaterialTheme.colorScheme.primary, CircleShape)
                        .background(MaterialTheme.colorScheme.surface),
                )
                Spacer(Modifier.width(12.dp))
                Column {
                    Text("From", fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant, fontWeight = FontWeight.Medium)
                    Text(trip.startLabel ?: "—", fontSize = 16.sp, fontWeight = FontWeight.SemiBold)
                }
            }
            Box(
                modifier = Modifier
                    .padding(start = 5.dp)
                    .width(2.dp)
                    .height(18.dp)
                    .background(MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.45f)),
            )
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(
                    Icons.Filled.LocationOn,
                    contentDescription = null,
                    tint = MaterialTheme.colorScheme.secondary,
                    modifier = Modifier.size(18.dp),
                )
                Spacer(Modifier.width(8.dp))
                Column {
                    Text("To", fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant, fontWeight = FontWeight.Medium)
                    Text(trip.endLabel ?: "—", fontSize = 16.sp, fontWeight = FontWeight.SemiBold)
                }
            }

            Spacer(Modifier.height(16.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                MetaChip(Icons.Filled.DirectionsCar, "%.1f km".format(trip.distanceKm))
                trip.scheduledStartTime?.let { MetaChip(Icons.Filled.Schedule, prettyTime(it)) }
            }

            trip.notes?.let {
                Spacer(Modifier.height(12.dp))
                Text(it, color = MaterialTheme.colorScheme.onSurfaceVariant, fontSize = 14.sp)
            }

            if (trip.status == "scheduled" || trip.status == "in_progress") {
                Spacer(Modifier.height(20.dp))
                if (trip.status == "scheduled") {
                    Button(
                        onClick = { onAction("start") },
                        shape = RoundedCornerShape(16.dp),
                        modifier = Modifier.fillMaxWidth().height(54.dp),
                    ) {
                        Icon(Icons.Filled.PlayArrow, contentDescription = null)
                        Spacer(Modifier.width(8.dp))
                        Text("Start trip", fontSize = 16.sp, fontWeight = FontWeight.SemiBold)
                    }
                    Spacer(Modifier.height(6.dp))
                    Text(
                        "Saves the trip and starts location tracking. Tap Open in Waze when you want directions.",
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        fontSize = 12.sp,
                        modifier = Modifier.padding(horizontal = 4.dp),
                    )
                    Spacer(Modifier.height(10.dp))
                    OutlinedButton(
                        onClick = { onAction("waze") },
                        shape = RoundedCornerShape(16.dp),
                        modifier = Modifier.fillMaxWidth().height(50.dp),
                    ) {
                        Icon(Icons.Filled.Navigation, contentDescription = null)
                        Spacer(Modifier.width(8.dp))
                        Text("Open in Waze", fontWeight = FontWeight.SemiBold)
                    }
                    Spacer(Modifier.height(6.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                        FilledTonalButton(
                            onClick = { onAction("complete") },
                            shape = RoundedCornerShape(14.dp),
                            modifier = Modifier.weight(1f).height(46.dp),
                        ) { Text("Complete") }
                        OutlinedButton(
                            onClick = { onAction("cancel") },
                            shape = RoundedCornerShape(14.dp),
                            modifier = Modifier.weight(1f).height(46.dp),
                        ) { Text("Cancel") }
                    }
                } else {
                    Button(
                        onClick = { onAction("waze") },
                        shape = RoundedCornerShape(16.dp),
                        modifier = Modifier.fillMaxWidth().height(54.dp),
                    ) {
                        Icon(Icons.Filled.Navigation, contentDescription = null)
                        Spacer(Modifier.width(8.dp))
                        Text("Open in Waze", fontSize = 16.sp, fontWeight = FontWeight.SemiBold)
                    }
                    Spacer(Modifier.height(10.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                        FilledTonalButton(
                            onClick = { onAction("complete") },
                            shape = RoundedCornerShape(14.dp),
                            modifier = Modifier.weight(1f).height(48.dp),
                        ) { Text("Complete trip") }
                        OutlinedButton(
                            onClick = { onAction("cancel") },
                            shape = RoundedCornerShape(14.dp),
                            modifier = Modifier.weight(1f).height(48.dp),
                            colors = ButtonDefaults.outlinedButtonColors(contentColor = MaterialTheme.colorScheme.error),
                        ) { Text("Cancel") }
                    }
                }
            }
        }
    }
}

@Composable
private fun TrackingScreen(session: Session, padding: PaddingValues) {
    val context = LocalContext.current
    var hasPermission by remember { mutableStateOf(LocationTrackingService.hasPermission(context)) }
    var trackingTrip by remember {
        mutableStateOf(
            SessionStore.trackingTrip(context)
                ?: if (SessionStore.isTrackingOn(context)) "manual" else null
        )
    }
    var lastFix by remember { mutableStateOf<String?>(null) }
    var message by remember { mutableStateOf<String?>(null) }

    val permissionLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions()
    ) { result ->
        hasPermission = result.values.any { it }
        if (hasPermission && trackingTrip != null) {
            LocationTrackingService.start(context)
        }
    }

    fun refreshLastFix() {
        if (!hasPermission) return
        runCatching {
            val manager = context.getSystemService(LocationManager::class.java)
            val loc: Location? = listOf(
                LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER
            ).firstNotNullOfOrNull { provider ->
                runCatching {
                    if (manager.isProviderEnabled(provider)) manager.getLastKnownLocation(provider) else null
                }.getOrNull()
            }
            lastFix = loc?.let { "%.5f, %.5f".format(it.latitude, it.longitude) }
        }
    }

    LaunchedEffect(hasPermission) { refreshLastFix() }

    Column(
        modifier = Modifier.fillMaxSize().padding(padding).padding(20.dp),
    ) {
        Text("Location tracking", fontSize = 28.sp, fontWeight = FontWeight.Bold)
        Text(
            "The dispatcher sees your position while a trip runs.",
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            fontSize = 14.sp,
        )
        Spacer(Modifier.height(20.dp))

        Card(
            shape = RoundedCornerShape(24.dp),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.45f)),
            elevation = CardDefaults.cardElevation(defaultElevation = 0.dp),
            modifier = Modifier.fillMaxWidth(),
        ) {
            Column(modifier = Modifier.padding(22.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                Box(
                    modifier = Modifier
                        .size(84.dp)
                        .clip(CircleShape)
                        .background(MaterialTheme.colorScheme.primaryContainer),
                    contentAlignment = Alignment.Center,
                ) {
                    Icon(
                        Icons.Filled.LocationOn,
                        contentDescription = null,
                        tint = MaterialTheme.colorScheme.onPrimaryContainer,
                        modifier = Modifier.size(44.dp),
                    )
                }
                Spacer(Modifier.height(16.dp))
                if (!hasPermission) {
                    Text("Location permission is off", fontSize = 19.sp, fontWeight = FontWeight.Bold)
                    Spacer(Modifier.height(8.dp))
                    Text(
                        "This app needs your location permission to send your position to the dispatcher during a trip.",
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        fontSize = 14.sp,
                    )
                    Spacer(Modifier.height(18.dp))
                    Button(
                        onClick = {
                            permissionLauncher.launch(
                                arrayOf(
                                    Manifest.permission.ACCESS_FINE_LOCATION,
                                    Manifest.permission.ACCESS_COARSE_LOCATION,
                                )
                            )
                        },
                        shape = RoundedCornerShape(16.dp),
                        modifier = Modifier.fillMaxWidth().height(52.dp),
                    ) { Text("Allow location", fontSize = 16.sp, fontWeight = FontWeight.SemiBold) }
                } else {
                    val on = trackingTrip != null
                    Text(
                        if (on) "Tracking is on" else "Tracking is off",
                        fontSize = 19.sp,
                        fontWeight = FontWeight.Bold,
                    )
                    Spacer(Modifier.height(8.dp))
                    Text(
                        if (on) "Your position is sent to the dispatcher during the current trip."
                        else "Start a trip in the Trips tab, or turn tracking on here.",
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        fontSize = 14.sp,
                    )
                    Spacer(Modifier.height(16.dp))
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(16.dp))
                            .background(MaterialTheme.colorScheme.surface)
                            .padding(16.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text("Last known position", fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            Text(
                                lastFix ?: "none yet - go outside or wait for GPS",
                                fontFamily = FontFamily.Monospace,
                                fontSize = 15.sp,
                                fontWeight = FontWeight.SemiBold,
                            )
                        }
                        Icon(Icons.Filled.LocationOn, contentDescription = null, tint = MaterialTheme.colorScheme.secondary)
                    }
                    Spacer(Modifier.height(18.dp))
                    if (trackingTrip == null) {
                        Button(
                            onClick = {
                                SessionStore.setTrackingTrip(context, null)
                                if (LocationTrackingService.start(context)) {
                                    trackingTrip = "manual"
                                    message = "Tracking on. Your location will be sent while the app runs."
                                } else {
                                    message = "Location permission is off. Allow it first."
                                }
                            },
                            shape = RoundedCornerShape(16.dp),
                            modifier = Modifier.fillMaxWidth().height(52.dp),
                        ) { Text("Start sending location", fontWeight = FontWeight.SemiBold) }
                    } else {
                        OutlinedButton(
                            onClick = {
                                LocationTrackingService.stop(context)
                                SessionStore.setTrackingTrip(context, null)
                                trackingTrip = null
                                message = "Tracking stopped."
                            },
                            shape = RoundedCornerShape(16.dp),
                            modifier = Modifier.fillMaxWidth().height(52.dp),
                        ) { Text("Stop sending location", fontWeight = FontWeight.SemiBold) }
                    }
                    if (message != null) {
                        Spacer(Modifier.height(12.dp))
                        Text(message!!, fontSize = 14.sp)
                    }
                }
            }
        }

        Spacer(Modifier.height(16.dp))
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(18.dp))
                .background(MaterialTheme.colorScheme.secondaryContainer)
                .padding(16.dp),
            verticalAlignment = Alignment.Top,
        ) {
            Icon(Icons.Filled.Info, contentDescription = null, tint = MaterialTheme.colorScheme.onSecondaryContainer, modifier = Modifier.size(22.dp))
            Spacer(Modifier.width(12.dp))
            Text(
                "Tip: set Battery to Unrestricted for this app in Android settings, or the phone may stop tracking in the background.",
                color = MaterialTheme.colorScheme.onSecondaryContainer,
                fontSize = 14.sp,
            )
        }
    }
}

@Composable
private fun ProfileRow(icon: ImageVector, label: String, value: String) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(18.dp))
            .background(MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.45f))
            .padding(16.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(
            modifier = Modifier.size(44.dp).clip(CircleShape).background(MaterialTheme.colorScheme.primaryContainer),
            contentAlignment = Alignment.Center,
        ) {
            Icon(icon, contentDescription = null, tint = MaterialTheme.colorScheme.onPrimaryContainer, modifier = Modifier.size(22.dp))
        }
        Spacer(Modifier.width(14.dp))
        Column {
            Text(label, fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
            Text(value, fontSize = 16.sp, fontWeight = FontWeight.SemiBold)
        }
    }
}

@Composable
private fun ProfileScreen(session: Session, padding: PaddingValues, onSignOut: () -> Unit) {
    val initials = session.driverName.split(" ").mapNotNull { it.firstOrNull() }.take(2).joinToString("")
    Column(
        modifier = Modifier.fillMaxSize().padding(padding).padding(20.dp),
    ) {
        Text("Profile", fontSize = 28.sp, fontWeight = FontWeight.Bold)
        Spacer(Modifier.height(24.dp))
        Column(modifier = Modifier.fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally) {
            Box(
                modifier = Modifier.size(92.dp).clip(CircleShape).background(MaterialTheme.colorScheme.primary),
                contentAlignment = Alignment.Center,
            ) {
                Text(
                    initials.ifBlank { "?" },
                    color = MaterialTheme.colorScheme.onPrimary,
                    fontSize = 34.sp,
                    fontWeight = FontWeight.Bold,
                )
            }
            Spacer(Modifier.height(14.dp))
            Text(session.driverName, fontSize = 22.sp, fontWeight = FontWeight.Bold)
            Text(session.companyName, color = MaterialTheme.colorScheme.onSurfaceVariant, fontSize = 14.sp)
        }
        Spacer(Modifier.height(28.dp))
        ProfileRow(Icons.Filled.Business, "Company", session.companyName)
        Spacer(Modifier.height(12.dp))
        ProfileRow(Icons.Filled.Person, "Driver", session.driverName)
        Spacer(Modifier.height(12.dp))
        ProfileRow(Icons.Filled.Phone, "Phone", session.phone)
        Spacer(Modifier.height(12.dp))
        ProfileRow(
            Icons.Filled.Business,
            "Dispatcher database",
            com.truckdispatch.driver.BuildConfig.SUPABASE_URL,
        )
        Spacer(Modifier.height(28.dp))
        FilledTonalButton(
            onClick = onSignOut,
            shape = RoundedCornerShape(16.dp),
            colors = ButtonDefaults.filledTonalButtonColors(
                containerColor = MaterialTheme.colorScheme.errorContainer,
                contentColor = MaterialTheme.colorScheme.onErrorContainer,
            ),
            modifier = Modifier.fillMaxWidth().height(52.dp),
        ) {
            Icon(Icons.AutoMirrored.Filled.ExitToApp, contentDescription = null)
            Spacer(Modifier.width(8.dp))
            Text("Sign out", fontWeight = FontWeight.SemiBold)
        }
        Spacer(Modifier.height(16.dp))
        Text(
            "Truck Dispatch driver app - Android 9 and up",
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            fontSize = 12.sp,
            modifier = Modifier.align(Alignment.CenterHorizontally),
        )
    }
}

private fun statusLabel(status: String): String = when (status) {
    "scheduled" -> "Scheduled"
    "in_progress" -> "In progress"
    "completed" -> "Completed"
    "cancelled" -> "Cancelled"
    else -> status
}

private fun prettyTime(iso: String): String = runCatching {
    val parser = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSSXXX", Locale.US)
    val shown = SimpleDateFormat("EEE, MMM d, HH:mm", Locale.US)
    shown.format(parser.parse(iso)!!)
}.getOrDefault(iso)

/**
 * Open Waze with this trip's destination set.
 *
 * Order matters:
 * 1. waze:// direct app link - proven on the test phone. Opens the app
 *    without a browser and never shows a web error page.
 * 2. https://waze.com/ul - fallback through the browser.
 * 3. Play Store - if Waze is not installed at all.
 *
 * Driver only presses Go in Waze. Note: Waze cannot route a trip whose
 * start is in another country - real trips start where the driver is.
 */
private fun openInWaze(context: android.content.Context, trip: TripRow) {
    val appUrl: String
    val webUrl: String
    if (trip.endLat != null && trip.endLng != null) {
        appUrl = "waze://?ll=${trip.endLat},${trip.endLng}&navigate=yes"
        webUrl = "https://waze.com/ul?ll=${trip.endLat},${trip.endLng}&navigate=yes&zoom=17"
    } else if (!trip.endLabel.isNullOrBlank()) {
        val q = URLEncoder.encode(trip.endLabel, "UTF-8")
        appUrl = "waze://?q=$q&navigate=yes"
        webUrl = "https://waze.com/ul?q=$q&navigate=yes&zoom=17"
    } else return

    fun viewIntent(url: String, pkg: String?): Intent = Intent(Intent.ACTION_VIEW, Uri.parse(url)).apply {
        if (pkg != null) setPackage(pkg)
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    }

    try {
        context.startActivity(viewIntent(appUrl, "com.waze"))
        return
    } catch (e: ActivityNotFoundException) {
        // fall through
    }
    try {
        context.startActivity(viewIntent(webUrl, null))
        return
    } catch (e: ActivityNotFoundException) {
        // fall through
    }
    try {
        context.startActivity(viewIntent("market://details?id=com.waze", null))
    } catch (e: ActivityNotFoundException) {
        context.startActivity(viewIntent("https://play.google.com/store/apps/details?id=com.waze", null))
    }
}

private fun utcNow(): String {
    val format = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US)
    format.timeZone = TimeZone.getTimeZone("UTC")
    return format.format(Date())
}
