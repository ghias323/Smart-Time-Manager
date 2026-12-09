package com.smartsilent.app.system

import android.app.AlarmManager
import android.app.NotificationManager
import android.content.Context
import android.content.pm.PackageManager
import android.media.AudioManager
import android.os.Build
import android.os.PowerManager
import androidx.core.content.ContextCompat
import com.smartsilent.app.data.model.SoundModePreference

data class DevicePermissionSnapshot(
    val dndPolicyGranted: Boolean,
    val exactAlarmGranted: Boolean,
    val notificationsGranted: Boolean,
    val batteryOptimizationIgnored: Boolean
)

class AudioModeController(private val context: Context) {

    private val audioManager: AudioManager =
        context.getSystemService(Context.AUDIO_SERVICE) as AudioManager

    private val notificationManager: NotificationManager =
        context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

    fun getPermissionSnapshot(): DevicePermissionSnapshot {
        val dndGranted = notificationManager.isNotificationPolicyAccessGranted

        val exactAlarmGranted = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
            alarmManager.canScheduleExactAlarms()
        } else {
            true
        }

        val notificationsGranted = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            ContextCompat.checkSelfPermission(
                context,
                android.Manifest.permission.POST_NOTIFICATIONS
            ) == PackageManager.PERMISSION_GRANTED
        } else {
            true
        }

        val powerManager = context.getSystemService(Context.POWER_SERVICE) as PowerManager
        val batteryIgnored = powerManager.isIgnoringBatteryOptimizations(context.packageName)

        return DevicePermissionSnapshot(
            dndPolicyGranted = dndGranted,
            exactAlarmGranted = exactAlarmGranted,
            notificationsGranted = notificationsGranted,
            batteryOptimizationIgnored = batteryIgnored
        )
    }

    fun hasDndPolicyAccess(): Boolean = notificationManager.isNotificationPolicyAccessGranted

    fun getCurrentSoundMode(): SoundModePreference {
        return when (audioManager.ringerMode) {
            AudioManager.RINGER_MODE_SILENT -> SoundModePreference.SILENT
            AudioManager.RINGER_MODE_VIBRATE -> SoundModePreference.VIBRATE
            else -> SoundModePreference.NORMAL
        }
    }

    fun getCurrentRingerMode(): Int = audioManager.ringerMode

    fun getCurrentInterruptionFilter(): Int = notificationManager.currentInterruptionFilter

    /**
     * Switches device to Silent Mode. Requires NotificationManager.isNotificationPolicyAccessGranted == true.
     * Returns Result.failure(SecurityException) if DND access is missing.
     */
    fun enableSilentMode(): Result<Unit> {
        if (!hasDndPolicyAccess()) {
            return Result.failure(SecurityException("Do Not Disturb Policy Access is not granted"))
        }
        return runCatching {
            audioManager.ringerMode = AudioManager.RINGER_MODE_SILENT
            notificationManager.setInterruptionFilter(NotificationManager.INTERRUPTION_FILTER_NONE)
        }
    }

    /**
     * Restores either the captured previous ringer mode/DND filter or the user's default mode.
     */
    fun restoreSoundMode(
        targetRingerMode: Int,
        targetInterruptionFilter: Int
    ): Result<Unit> {
        if (!hasDndPolicyAccess()) {
            return Result.failure(SecurityException("Do Not Disturb Policy Access is not granted"))
        }
        return runCatching {
            val safeFilter = if (targetInterruptionFilter > 0) {
                targetInterruptionFilter
            } else {
                NotificationManager.INTERRUPTION_FILTER_ALL
            }
            notificationManager.setInterruptionFilter(safeFilter)
            audioManager.ringerMode = targetRingerMode
        }
    }

    fun soundModeToRingerInt(mode: SoundModePreference): Int = when (mode) {
        SoundModePreference.NORMAL -> AudioManager.RINGER_MODE_NORMAL
        SoundModePreference.VIBRATE -> AudioManager.RINGER_MODE_VIBRATE
        SoundModePreference.SILENT -> AudioManager.RINGER_MODE_SILENT
    }
}
