// ───────────────────────────────────────────────────────────────────────────
// Add these to android/app/src/main/java/com/reztra/kiosk/MainActivity.kt
// so TABLETS (shortest side >= 600dp, i.e. ~9"+) open and stay LANDSCAPE,
// and PHONES stay PORTRAIT. setRequestedOrientation at runtime overrides the manifest.
// ───────────────────────────────────────────────────────────────────────────

// 1) add these imports at the top (below `package com.reztra.kiosk`):
import android.content.pm.ActivityInfo
import android.content.res.Configuration
import android.os.Bundle

// 2) inside `class MainActivity : ReactActivity() { ... }`, add this method:
    override fun onCreate(savedInstanceState: Bundle?) {
        applyOrientation()
        super.onCreate(null)   // RN convention: pass null here
    }

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        applyOrientation()
    }

    private fun applyOrientation() {
        val sw = resources.configuration.smallestScreenWidthDp   // dp of the shortest side
        requestedOrientation = if (sw >= 600)
            ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE      // tablet -> landscape (both ways)
        else
            ActivityInfo.SCREEN_ORIENTATION_PORTRAIT             // phone -> portrait
    }

// ───────────────────────────────────────────────────────────────────────────
// 3) In android/app/src/main/AndroidManifest.xml, on the MainActivity <activity ...>:
//    - make sure it does NOT hard-set a fixed orientation. If you see
//        android:screenOrientation="portrait"
//      change it to:
//        android:screenOrientation="unspecified"
//    - keep (or add) configChanges so rotation doesn't restart the app:
//        android:configChanges="keyboard|keyboardHidden|orientation|screenLayout|screenSize|smallestScreenSize|uiMode"
// ───────────────────────────────────────────────────────────────────────────