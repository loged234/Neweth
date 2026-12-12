# Android app (Google Play)

This folder holds the settings for the Android wrapper that opens the calendar full screen.

## Before building
1. Create a signing key (keep the file and password safe; do not commit it):
   keytool -genkeypair -v -keystore android.keystore -alias ethcalendar -keyalg RSA -keysize 2048 -validity 10000
2. Get its SHA-256 fingerprint:
   keytool -list -v -keystore android.keystore -alias ethcalendar
3. Replace `REPLACE_WITH_SHA256_FROM_PLAY_CONSOLE` in `public/.well-known/assetlinks.json` with that fingerprint, then push to `main`.

## Build
   npx @bubblewrap/cli build
This creates `app-release-bundle.aab` (upload this to Google Play Console).
