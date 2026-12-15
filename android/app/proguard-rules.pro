# Keep kotlinx.serialization generated helpers.
-keepattributes Signature
-keepattributes *Annotation*
-if @io.ktor.util.KtorExperimentalAPI class * { }
-keep class com.truckdispatch.driver.data.** { *; }
-dontwarn kotlinx.serialization.**
