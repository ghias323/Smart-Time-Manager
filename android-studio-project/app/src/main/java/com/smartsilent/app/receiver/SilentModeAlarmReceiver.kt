package com.smartsilent.app.receiver

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import com.smartsilent.app.data.local.AppDatabase
import com.smartsilent.app.data.preferences.SettingsDataStore
import com.smartsilent.app.domain.ScheduleConflictResolver
import com.smartsilent.app.system.AlarmScheduler
import com.smartsilent.app.system.AudioModeController
import com.smartsilent.app.system.NotificationHelper
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import java.time.LocalDateTime

class SilentModeAlarmReceiver : BroadcastReceiver() {

    override fun onReceive(context: Context, intent: Intent) {
        val pendingResult = goAsync()
        val appContext = context.applicationContext

        CoroutineScope(Dispatchers.IO).launch {
            try {
                val notificationHelper = NotificationHelper(appContext)
                val prefsStore = SettingsDataStore(appContext)
                val prefs = prefsStore.getSnapshot()

                if (intent.action == AlarmScheduler.ACTION_UPCOMING_REMINDER) {
                    val title = intent.getStringExtra(AlarmScheduler.EXTRA_SCHEDULE_TITLE) ?: "Scheduled Silent Mode"
                    if (prefs.notificationsEnabled && prefs.notifyUpcoming) {
                        notificationHelper.notifyUpcoming(
                            "Upcoming Silent Mode in 15m",
                            "$title will silence your phone shortly."
                        )
                    }
                    return@launch
                }

                evaluateAndApply(appContext)
            } finally {
                pendingResult.finish()
            }
        }
    }

    companion object {
        suspend fun evaluateAndApply(context: Context) {
            val db = AppDatabase.getInstance(context)
            val prefsStore = SettingsDataStore(context)
            val audioController = AudioModeController(context)
            val notificationHelper = NotificationHelper(context)
            val alarmScheduler = AlarmScheduler(context)

            val schedules = db.scheduleDao().getAllSchedulesSnapshot()
            val prefs = prefsStore.getSnapshot()
            val now = LocalDateTime.now()

            val activeSchedules = ScheduleConflictResolver.getActiveSchedules(
                schedules = schedules,
                dateTime = now,
                allSchedulesEnabled = prefs.allSchedulesEnabled
            )

            if (activeSchedules.isNotEmpty()) {
                if (!audioController.hasDndPolicyAccess()) {
                    if (prefs.notificationsEnabled && prefs.notifyPermissionSkipped) {
                        notificationHelper.notifyPermissionSkipped(activeSchedules.first().title)
                    }
                } else {
                    if (!prefs.isAppManagingSilent) {
                        // Capture previous mode ONLY when transitioning 0 -> >0 active schedules
                        val prevRinger = audioController.getCurrentRingerMode()
                        val prevFilter = audioController.getCurrentInterruptionFilter()
                        prefsStore.saveSilentSessionState(
                            isAppManagingSilent = true,
                            previousRingerMode = prevRinger,
                            previousInterruptionFilter = prevFilter
                        )
                    }

                    val result = audioController.enableSilentMode()
                    if (result.isSuccess && !prefs.isAppManagingSilent) {
                        if (prefs.notificationsEnabled && prefs.notifyActivated) {
                            val primary = activeSchedules.first().title
                            val label = if (activeSchedules.size > 1) {
                                "$primary (+${activeSchedules.size - 1} overlapping)"
                            } else {
                                primary
                            }
                            notificationHelper.notifyActivated(
                                "Silent Mode activated",
                                "Active schedule: $label"
                            )
                        }
                    } else if (result.isFailure) {
                        if (prefs.notificationsEnabled && prefs.notifyExecutionFailure) {
                            notificationHelper.notifyExecutionFailure(
                                result.exceptionOrNull()?.message ?: "Could not switch to Silent Mode"
                            )
                        }
                    }
                }
            } else if (prefs.isAppManagingSilent) {
                // Only restore when ALL active schedules have ended
                val targetRinger = if (prefs.restorePreviousSoundMode) {
                    prefs.savedPreviousRingerMode
                } else {
                    audioController.soundModeToRingerInt(prefs.defaultSoundMode)
                }
                val targetFilter = if (prefs.restorePreviousSoundMode) {
                    prefs.savedPreviousInterruptionFilter
                } else {
                    -1
                }

                val result = audioController.restoreSoundMode(targetRinger, targetFilter)
                prefsStore.clearSilentSessionState()

                if (result.isSuccess) {
                    if (prefs.notificationsEnabled && prefs.notifyDeactivated) {
                        notificationHelper.notifyDeactivated(
                            "Silent Mode ended",
                            if (prefs.restorePreviousSoundMode) "Previous sound settings restored."
                            else "Default sound mode (${prefs.defaultSoundMode.label}) applied."
                        )
                    }
                } else if (prefs.notificationsEnabled && prefs.notifyExecutionFailure) {
                    notificationHelper.notifyExecutionFailure(
                        result.exceptionOrNull()?.message ?: "Could not restore previous sound settings"
                    )
                }
            }

            alarmScheduler.rescheduleNext(
                schedules = schedules,
                allSchedulesEnabled = prefs.allSchedulesEnabled,
                upcomingReminderEnabled = prefs.notificationsEnabled && prefs.notifyUpcoming
            )
        }
    }
}
