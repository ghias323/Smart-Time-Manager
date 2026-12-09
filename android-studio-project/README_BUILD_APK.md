# Smart Scheduled Silent Mode — Android Studio & APK Build Guide

## 1. Prerequisites
- **Android Studio Ladybug (2024.2.1) or newer**
- **JDK 17** (bundled with Android Studio)
- **Android SDK Platform 35** (Android 15) & Android SDK Build-Tools 35.0.0
- An Android device (Android 8.0 / API 26+) or Android Emulator

## 2. Opening & Running in Android Studio
1. Extract the downloaded `SmartScheduledSilentMode-Android.zip` archive.
2. Open **Android Studio** -> **Open** -> select the `SmartScheduledSilentMode` folder containing `settings.gradle.kts`.
3. Wait for Gradle Sync to finish downloading Jetpack Compose, Room, and DataStore dependencies.
4. Run unit tests for overlapping & overnight schedule logic:
   ```bash
   ./gradlew testDebugUnitTest
   ```
5. Click **Run** (`Shift + F10`) to install the debug build on your connected Android device or emulator.

## 3. Building an Installable APK (Debug & Signed Release)

### Option A: Debug APK (Quick Testing)
```bash
./gradlew assembleDebug
```
Output location:
`app/build/outputs/apk/debug/app-debug.apk`

### Option B: Signed Release APK (Production Install)
1. In Android Studio, click **Build -> Generate Signed Bundle / APK...**
2. Select **APK** -> **Next**.
3. Click **Create new...** to create a `.jks` keystore file (store password, key alias, key password).
4. Choose **release** build variant and click **Create**.
5. Or via Gradle CLI after configuring `signingConfigs`:
   ```bash
   ./gradlew assembleRelease
   ```
Output location:
`app/build/outputs/apk/release/app-release.apk`

## 4. Installing the APK on a Mobile Phone
1. Enable **Developer Options** and **USB Debugging** on your Android phone, or transfer `app-release.apk` directly to the phone.
2. Install via ADB:
   ```bash
   adb install -r app/build/outputs/apk/release/app-release.apk
   ```
3. On first launch, open **Settings & Permissions** inside the app and grant:
   - **Do Not Disturb Policy Access** (required by Android to toggle Silent Mode)
   - **Exact Alarms** (Android 12+)
   - **Notifications** (Android 13+)
   - **Battery Optimization Unrestricted** (recommended on Samsung, Xiaomi, OnePlus, and Oppo devices)
