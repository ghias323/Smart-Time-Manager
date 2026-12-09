package com.smartsilent.app.data.preferences

import android.content.Context
import android.media.AudioManager
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.intPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import com.smartsilent.app.data.model.SoundModePreference
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map

private val Context.settingsDataStore: DataStore<Preferences> by preferencesDataStore(
    name = "smart_silent_settings"
)

data class AppPreferencesState(
    val allSchedulesEnabled: Boolean = true,
    val restorePreviousSoundMode: Boolean = true,
    val defaultSoundMode: SoundModePreference = SoundModePreference.NORMAL,
    val autoRestartRecovery: Boolean = true,
    val use24HourFormat: Boolean = false,
    val darkThemeEnabled: Boolean = false,
    val notificationsEnabled: Boolean = true,
    val notifyActivated: Boolean = true,
    val notifyDeactivated: Boolean = true,
    val notifyUpcoming: Boolean = true,
    val notifyPermissionSkipped: Boolean = true,
    val notifyExecutionFailure: Boolean = true,
    val isAppManagingSilent: Boolean = false,
    val savedPreviousRingerMode: Int = AudioManager.RINGER_MODE_NORMAL,
    val savedPreviousInterruptionFilter: Int = -1
)

class SettingsDataStore(private val context: Context) {

    private object Keys {
        val ALL_SCHEDULES_ENABLED = booleanPreferencesKey("all_schedules_enabled")
        val RESTORE_PREVIOUS_MODE = booleanPreferencesKey("restore_previous_mode")
        val DEFAULT_SOUND_MODE = stringPreferencesKey("default_sound_mode")
        val AUTO_RESTART_RECOVERY = booleanPreferencesKey("auto_restart_recovery")
        val USE_24_HOUR_FORMAT = booleanPreferencesKey("use_24_hour_format")
        val DARK_THEME_ENABLED = booleanPreferencesKey("dark_theme_enabled")
        val NOTIFICATIONS_ENABLED = booleanPreferencesKey("notifications_enabled")
        val NOTIFY_ACTIVATED = booleanPreferencesKey("notify_activated")
        val NOTIFY_DEACTIVATED = booleanPreferencesKey("notify_deactivated")
        val NOTIFY_UPCOMING = booleanPreferencesKey("notify_upcoming")
        val NOTIFY_PERMISSION_SKIPPED = booleanPreferencesKey("notify_permission_skipped")
        val NOTIFY_EXECUTION_FAILURE = booleanPreferencesKey("notify_execution_failure")
        val IS_APP_MANAGING_SILENT = booleanPreferencesKey("is_app_managing_silent")
        val SAVED_PREVIOUS_RINGER_MODE = intPreferencesKey("saved_previous_ringer_mode")
        val SAVED_PREVIOUS_INTERRUPTION_FILTER = intPreferencesKey("saved_previous_interruption_filter")
    }

    val preferencesFlow: Flow<AppPreferencesState> = context.settingsDataStore.data.map { prefs ->
        AppPreferencesState(
            allSchedulesEnabled = prefs[Keys.ALL_SCHEDULES_ENABLED] ?: true,
            restorePreviousSoundMode = prefs[Keys.RESTORE_PREVIOUS_MODE] ?: true,
            defaultSoundMode = prefs[Keys.DEFAULT_SOUND_MODE]?.let { name ->
                SoundModePreference.entries.firstOrNull { it.name == name }
            } ?: SoundModePreference.NORMAL,
            autoRestartRecovery = prefs[Keys.AUTO_RESTART_RECOVERY] ?: true,
            use24HourFormat = prefs[Keys.USE_24_HOUR_FORMAT] ?: false,
            darkThemeEnabled = prefs[Keys.DARK_THEME_ENABLED] ?: false,
            notificationsEnabled = prefs[Keys.NOTIFICATIONS_ENABLED] ?: true,
            notifyActivated = prefs[Keys.NOTIFY_ACTIVATED] ?: true,
            notifyDeactivated = prefs[Keys.NOTIFY_DEACTIVATED] ?: true,
            notifyUpcoming = prefs[Keys.NOTIFY_UPCOMING] ?: true,
            notifyPermissionSkipped = prefs[Keys.NOTIFY_PERMISSION_SKIPPED] ?: true,
            notifyExecutionFailure = prefs[Keys.NOTIFY_EXECUTION_FAILURE] ?: true,
            isAppManagingSilent = prefs[Keys.IS_APP_MANAGING_SILENT] ?: false,
            savedPreviousRingerMode = prefs[Keys.SAVED_PREVIOUS_RINGER_MODE]
                ?: AudioManager.RINGER_MODE_NORMAL,
            savedPreviousInterruptionFilter = prefs[Keys.SAVED_PREVIOUS_INTERRUPTION_FILTER] ?: -1
        )
    }

    suspend fun getSnapshot(): AppPreferencesState = preferencesFlow.first()

    suspend fun setAllSchedulesEnabled(enabled: Boolean) {
        context.settingsDataStore.edit { it[Keys.ALL_SCHEDULES_ENABLED] = enabled }
    }

    suspend fun setRestorePreviousSoundMode(enabled: Boolean) {
        context.settingsDataStore.edit { it[Keys.RESTORE_PREVIOUS_MODE] = enabled }
    }

    suspend fun setDefaultSoundMode(mode: SoundModePreference) {
        context.settingsDataStore.edit { it[Keys.DEFAULT_SOUND_MODE] = mode.name }
    }

    suspend fun setAutoRestartRecovery(enabled: Boolean) {
        context.settingsDataStore.edit { it[Keys.AUTO_RESTART_RECOVERY] = enabled }
    }

    suspend fun setUse24HourFormat(enabled: Boolean) {
        context.settingsDataStore.edit { it[Keys.USE_24_HOUR_FORMAT] = enabled }
    }

    suspend fun setDarkThemeEnabled(enabled: Boolean) {
        context.settingsDataStore.edit { it[Keys.DARK_THEME_ENABLED] = enabled }
    }

    suspend fun setNotificationsEnabled(enabled: Boolean) {
        context.settingsDataStore.edit { it[Keys.NOTIFICATIONS_ENABLED] = enabled }
    }

    suspend fun updateNotificationFlags(
        activated: Boolean? = null,
        deactivated: Boolean? = null,
        upcoming: Boolean? = null,
        permissionSkipped: Boolean? = null,
        executionFailure: Boolean? = null
    ) {
        context.settingsDataStore.edit { prefs ->
            activated?.let { prefs[Keys.NOTIFY_ACTIVATED] = it }
            deactivated?.let { prefs[Keys.NOTIFY_DEACTIVATED] = it }
            upcoming?.let { prefs[Keys.NOTIFY_UPCOMING] = it }
            permissionSkipped?.let { prefs[Keys.NOTIFY_PERMISSION_SKIPPED] = it }
            executionFailure?.let { prefs[Keys.NOTIFY_EXECUTION_FAILURE] = it }
        }
    }

    suspend fun saveSilentSessionState(
        isAppManagingSilent: Boolean,
        previousRingerMode: Int,
        previousInterruptionFilter: Int
    ) {
        context.settingsDataStore.edit { prefs ->
            prefs[Keys.IS_APP_MANAGING_SILENT] = isAppManagingSilent
            prefs[Keys.SAVED_PREVIOUS_RINGER_MODE] = previousRingerMode
            prefs[Keys.SAVED_PREVIOUS_INTERRUPTION_FILTER] = previousInterruptionFilter
        }
    }

    suspend fun clearSilentSessionState() {
        context.settingsDataStore.edit { prefs ->
            prefs[Keys.IS_APP_MANAGING_SILENT] = false
        }
    }
}
