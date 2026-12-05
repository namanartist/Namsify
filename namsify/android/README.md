# Namsify Android

This is an Android WebView wrapper of https://music.namanlahariya.in/app (Android 8+), not a separate native streaming engine. It starts at the listening route, uses the website's required login, retains its own encrypted device profile, and opens other HTTPS sites in the system browser. The web app must remain available. Native background media service, offline audio, cross-browser profile migration and Android App Links are not included.

Build locally using JDK 17, Gradle 8.9, Android SDK platform 35 and build-tools 35.0.0:
`gradle -p namsify/android assembleDebug`

The Android Actions workflow builds a test APK on pull requests. Debug builds are for testing only. For a public release create and securely back up a dedicated signing keystore, then configure repository Actions secrets NAMSIFY_KEYSTORE_B64, NAMSIFY_STORE_PASSWORD, NAMSIFY_KEY_ALIAS and NAMSIFY_KEY_PASSWORD. Never commit or share the private key or passwords. Once merged, manually run Namsify Android APK on main with publish enabled. The workflow verifies the release APK signature and publishes Namsify.apk and its SHA-256 checksum to the versioned GitHub release. Keep the signing key for future updates; increment versionCode/versionName and the release tag for later versions.

The website /android.html checks official GitHub releases for a matching APK and checksum; it does not offer an unpublished binary. A network error or unpublished release shows a fallback.

Before publishing, test installation, login/profile restoration, provider playback, external links, back navigation, safe-area layout, file selection in DJ Studio, and audio behavior when the device locks or the app goes to background on actual Android devices. The CI compilation/lint check alone is not a physical-device test.
