import JSZip from 'jszip';

import readmeBuildApk from '../../android-studio-project/README_BUILD_APK.md?raw';
import settingsGradle from '../../android-studio-project/settings.gradle.kts?raw';
import rootBuildGradle from '../../android-studio-project/build.gradle.kts?raw';
import gradleProperties from '../../android-studio-project/gradle.properties?raw';
import libsVersionsToml from '../../android-studio-project/gradle/libs.versions.toml?raw';
import gradleWrapperProps from '../../android-studio-project/gradle/wrapper/gradle-wrapper.properties?raw';
import githubBuildApkYml from '../../android-studio-project/.github/workflows/build-apk.yml?raw';
import appBuildGradle from '../../android-studio-project/app/build.gradle.kts?raw';
import proguardRules from '../../android-studio-project/app/proguard-rules.pro?raw';
import androidManifest from '../../android-studio-project/app/src/main/AndroidManifest.xml?raw';
import stringsXml from '../../android-studio-project/app/src/main/res/values/strings.xml?raw';
import themesXml from '../../android-studio-project/app/src/main/res/values/themes.xml?raw';
import silentScheduleEntity from '../../android-studio-project/app/src/main/java/com/smartsilent/app/data/model/SilentScheduleEntity.kt?raw';
import convertersKt from '../../android-studio-project/app/src/main/java/com/smartsilent/app/data/local/Converters.kt?raw';
import scheduleDaoKt from '../../android-studio-project/app/src/main/java/com/smartsilent/app/data/local/ScheduleDao.kt?raw';
import appDatabaseKt from '../../android-studio-project/app/src/main/java/com/smartsilent/app/data/local/AppDatabase.kt?raw';
import settingsDataStoreKt from '../../android-studio-project/app/src/main/java/com/smartsilent/app/data/preferences/SettingsDataStore.kt?raw';
import scheduleConflictResolverKt from '../../android-studio-project/app/src/main/java/com/smartsilent/app/domain/ScheduleConflictResolver.kt?raw';
import audioModeControllerKt from '../../android-studio-project/app/src/main/java/com/smartsilent/app/system/AudioModeController.kt?raw';
import notificationHelperKt from '../../android-studio-project/app/src/main/java/com/smartsilent/app/system/NotificationHelper.kt?raw';
import alarmSchedulerKt from '../../android-studio-project/app/src/main/java/com/smartsilent/app/system/AlarmScheduler.kt?raw';
import silentModeAlarmReceiverKt from '../../android-studio-project/app/src/main/java/com/smartsilent/app/receiver/SilentModeAlarmReceiver.kt?raw';
import bootCompletedReceiverKt from '../../android-studio-project/app/src/main/java/com/smartsilent/app/receiver/BootCompletedReceiver.kt?raw';
import themeKt from '../../android-studio-project/app/src/main/java/com/smartsilent/app/ui/theme/Theme.kt?raw';
import mainViewModelKt from '../../android-studio-project/app/src/main/java/com/smartsilent/app/ui/viewmodel/MainViewModel.kt?raw';
import dashboardScreenKt from '../../android-studio-project/app/src/main/java/com/smartsilent/app/ui/screens/DashboardScreen.kt?raw';
import scheduleEditorSheetKt from '../../android-studio-project/app/src/main/java/com/smartsilent/app/ui/screens/ScheduleEditorSheet.kt?raw';
import settingsScreenKt from '../../android-studio-project/app/src/main/java/com/smartsilent/app/ui/screens/SettingsScreen.kt?raw';
import mainActivityKt from '../../android-studio-project/app/src/main/java/com/smartsilent/app/MainActivity.kt?raw';
import conflictResolverTestKt from '../../android-studio-project/app/src/test/java/com/smartsilent/app/ScheduleConflictResolverTest.kt?raw';

export type AndroidFileCategory =
  | 'Guide & Gradle'
  | 'Manifest & Resources'
  | 'Room & DataStore'
  | 'Scheduling & Audio Engine'
  | 'Jetpack Compose UI'
  | 'Unit Tests';

export interface AndroidProjectFile {
  path: string;
  category: AndroidFileCategory;
  description: string;
  content: string;
}

export const ANDROID_PROJECT_FILES: AndroidProjectFile[] = [
  {
    path: 'README_BUILD_APK.md',
    category: 'Guide & Gradle',
    description: 'Step-by-step instructions for Gradle sync, building a signed APK, and ADB install',
    content: readmeBuildApk,
  },
  {
    path: 'app/src/main/AndroidManifest.xml',
    category: 'Manifest & Resources',
    description: 'Declares DND policy, exact alarms, boot recovery, and notification permissions & receivers',
    content: androidManifest,
  },
  {
    path: 'app/src/main/java/com/smartsilent/app/domain/ScheduleConflictResolver.kt',
    category: 'Scheduling & Audio Engine',
    description: 'Overlapping schedule merge & overnight wrap-around evaluator',
    content: scheduleConflictResolverKt,
  },
  {
    path: 'app/src/main/java/com/smartsilent/app/system/AudioModeController.kt',
    category: 'Scheduling & Audio Engine',
    description: 'AudioManager & NotificationManager DND controller with safe previous mode capture/restore',
    content: audioModeControllerKt,
  },
  {
    path: 'app/src/main/java/com/smartsilent/app/system/AlarmScheduler.kt',
    category: 'Scheduling & Audio Engine',
    description: 'Exact AlarmManager scheduler targeting the next schedule start/end boundary',
    content: alarmSchedulerKt,
  },
  {
    path: 'app/src/main/java/com/smartsilent/app/system/NotificationHelper.kt',
    category: 'Scheduling & Audio Engine',
    description: 'Notification channels and status alerts for activations, restores, and permission skips',
    content: notificationHelperKt,
  },
  {
    path: 'app/src/main/java/com/smartsilent/app/receiver/SilentModeAlarmReceiver.kt',
    category: 'Scheduling & Audio Engine',
    description: 'BroadcastReceiver evaluating Room schedules on alarm trigger and managing sound transitions',
    content: silentModeAlarmReceiverKt,
  },
  {
    path: 'app/src/main/java/com/smartsilent/app/receiver/BootCompletedReceiver.kt',
    category: 'Scheduling & Audio Engine',
    description: 'Restores schedules and re-evaluates active silent windows after device reboot or time change',
    content: bootCompletedReceiverKt,
  },
  {
    path: 'app/src/main/java/com/smartsilent/app/data/model/SilentScheduleEntity.kt',
    category: 'Room & DataStore',
    description: 'Room @Entity model with RepeatType and SoundModePreference enums',
    content: silentScheduleEntity,
  },
  {
    path: 'app/src/main/java/com/smartsilent/app/data/local/ScheduleDao.kt',
    category: 'Room & DataStore',
    description: 'Room DAO for reactive Flow observation and BroadcastReceiver snapshots',
    content: scheduleDaoKt,
  },
  {
    path: 'app/src/main/java/com/smartsilent/app/data/local/AppDatabase.kt',
    category: 'Room & DataStore',
    description: 'Room database singleton with pre-seeded default schedules',
    content: appDatabaseKt,
  },
  {
    path: 'app/src/main/java/com/smartsilent/app/data/local/Converters.kt',
    category: 'Room & DataStore',
    description: 'Room TypeConverters for weekday lists and RepeatType',
    content: convertersKt,
  },
  {
    path: 'app/src/main/java/com/smartsilent/app/data/preferences/SettingsDataStore.kt',
    category: 'Room & DataStore',
    description: 'Jetpack DataStore Preferences persisting user options and previous sound mode state',
    content: settingsDataStoreKt,
  },
  {
    path: 'app/src/main/java/com/smartsilent/app/MainActivity.kt',
    category: 'Jetpack Compose UI',
    description: 'Single-activity Compose host with lifecycle permission refresh',
    content: mainActivityKt,
  },
  {
    path: 'app/src/main/java/com/smartsilent/app/ui/viewmodel/MainViewModel.kt',
    category: 'Jetpack Compose UI',
    description: 'ViewModel combining Room schedules, DataStore preferences, and system state',
    content: mainViewModelKt,
  },
  {
    path: 'app/src/main/java/com/smartsilent/app/ui/screens/DashboardScreen.kt',
    category: 'Jetpack Compose UI',
    description: 'Material 3 Dashboard showing sound status, active/overlapping schedules, and list actions',
    content: dashboardScreenKt,
  },
  {
    path: 'app/src/main/java/com/smartsilent/app/ui/screens/ScheduleEditorSheet.kt',
    category: 'Jetpack Compose UI',
    description: 'Modal sheet with Material 3 TimePickers and Repeat Options',
    content: scheduleEditorSheetKt,
  },
  {
    path: 'app/src/main/java/com/smartsilent/app/ui/screens/SettingsScreen.kt',
    category: 'Jetpack Compose UI',
    description: 'Permissions, notification settings, restore preferences, and OEM battery guidance',
    content: settingsScreenKt,
  },
  {
    path: 'app/src/main/java/com/smartsilent/app/ui/theme/Theme.kt',
    category: 'Jetpack Compose UI',
    description: 'Material 3 Light and Dark color schemes',
    content: themeKt,
  },
  {
    path: 'app/src/test/java/com/smartsilent/app/ScheduleConflictResolverTest.kt',
    category: 'Unit Tests',
    description: 'JUnit4 unit tests verifying overlap handling, overnight schedules, and master disable',
    content: conflictResolverTestKt,
  },
  {
    path: 'app/build.gradle.kts',
    category: 'Guide & Gradle',
    description: 'App module Gradle build script (SDK 35, Compose, Room, KSP, DataStore)',
    content: appBuildGradle,
  },
  {
    path: 'gradle/libs.versions.toml',
    category: 'Guide & Gradle',
    description: 'Gradle Version Catalog for all AndroidX, Kotlin, and Compose dependencies',
    content: libsVersionsToml,
  },
  {
    path: 'gradle/wrapper/gradle-wrapper.properties',
    category: 'Guide & Gradle',
    description: 'Gradle 8.9 wrapper distribution configuration',
    content: gradleWrapperProps,
  },
  {
    path: '.github/workflows/build-apk.yml',
    category: 'Guide & Gradle',
    description: 'GitHub Actions workflow to compile and download app-debug.apk in the cloud',
    content: githubBuildApkYml,
  },
  {
    path: 'build.gradle.kts',
    category: 'Guide & Gradle',
    description: 'Root Gradle plugins declaration',
    content: rootBuildGradle,
  },
  {
    path: 'settings.gradle.kts',
    category: 'Guide & Gradle',
    description: 'Root Gradle repository & module settings',
    content: settingsGradle,
  },
  {
    path: 'gradle.properties',
    category: 'Guide & Gradle',
    description: 'JVM & AndroidX Gradle properties',
    content: gradleProperties,
  },
  {
    path: 'app/proguard-rules.pro',
    category: 'Guide & Gradle',
    description: 'R8 / ProGuard keep rules for data models',
    content: proguardRules,
  },
  {
    path: 'app/src/main/res/values/strings.xml',
    category: 'Manifest & Resources',
    description: 'Application string resources',
    content: stringsXml,
  },
  {
    path: 'app/src/main/res/values/themes.xml',
    category: 'Manifest & Resources',
    description: 'Base Android window theme',
    content: themesXml,
  },
];

export async function downloadAndroidProjectZip(): Promise<void> {
  const zip = new JSZip();
  const root = zip.folder('SmartScheduledSilentMode');
  if (!root) return;

  for (const file of ANDROID_PROJECT_FILES) {
    root.file(file.path, file.content);
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'SmartScheduledSilentMode-Android.zip';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
