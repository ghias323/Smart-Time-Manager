package com.smartsilent.app.system

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import com.smartsilent.app.data.model.SilentScheduleEntity
import com.smartsilent.app.domain.ScheduleConflictResolver
import com.smartsilent.app.receiver.SilentModeAlarmReceiver
import java.time.LocalDateTime

class AlarmScheduler(private val context: Context) {

    companion object {
        const val ACTION_EVALUATE_SCHEDULES = "com.smartsilent.app.ACTION_EVALUATE_SCHEDULES"
        const val ACTION_UPCOMING_REMINDER = "com.smartsilent.app.ACTION_UPCOMING_REMINDER"
        const val EXTRA_SCHEDULE_TITLE = "extra_schedule_title"
        private const val REQ_BOUNDARY = 4001
        private const val REQ_UPCOMING = 4002
        private const val UPCOMING_LEAD_MILLIS = 15L * 60L * 1000L
    }

    private val alarmManager: AlarmManager =
        context.getSystemService(Context.ALARM_SERVICE) as AlarmManager

    fun rescheduleNext(
        schedules: List<SilentScheduleEntity>,
        allSchedulesEnabled: Boolean,
        upcomingReminderEnabled: Boolean
    ) {
        cancelAll()
        if (!allSchedulesEnabled) return

        val now = LocalDateTime.now()
        val next = ScheduleConflictResolver.findNextBoundary(schedules, now) ?: return

        val evalIntent = Intent(context, SilentModeAlarmReceiver::class.java).apply {
            action = ACTION_EVALUATE_SCHEDULES
        }
        val evalPending = PendingIntent.getBroadcast(
            context,
            REQ_BOUNDARY,
            evalIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        scheduleExactOrInexact(next.nextBoundaryMillis, evalPending)

        if (upcomingReminderEnabled && next.nextStartMillis != null && next.nextStartSchedule != null) {
            val reminderAt = next.nextStartMillis - UPCOMING_LEAD_MILLIS
            if (reminderAt > System.currentTimeMillis()) {
                val reminderIntent = Intent(context, SilentModeAlarmReceiver::class.java).apply {
                    action = ACTION_UPCOMING_REMINDER
                    putExtra(EXTRA_SCHEDULE_TITLE, next.nextStartSchedule.title)
                }
                val reminderPending = PendingIntent.getBroadcast(
                    context,
                    REQ_UPCOMING,
                    reminderIntent,
                    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
                )
                scheduleExactOrInexact(reminderAt, reminderPending)
            }
        }
    }

    fun cancelAll() {
        val evalPending = PendingIntent.getBroadcast(
            context,
            REQ_BOUNDARY,
            Intent(context, SilentModeAlarmReceiver::class.java).apply {
                action = ACTION_EVALUATE_SCHEDULES
            },
            PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE
        )
        evalPending?.let { alarmManager.cancel(it) }

        val reminderPending = PendingIntent.getBroadcast(
            context,
            REQ_UPCOMING,
            Intent(context, SilentModeAlarmReceiver::class.java).apply {
                action = ACTION_UPCOMING_REMINDER
            },
            PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE
        )
        reminderPending?.let { alarmManager.cancel(it) }
    }

    private fun scheduleExactOrInexact(triggerAtMillis: Long, pendingIntent: PendingIntent) {
        val canExact = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            alarmManager.canScheduleExactAlarms()
        } else {
            true
        }

        if (canExact) {
            alarmManager.setExactAndAllowWhileIdle(
                AlarmManager.RTC_WAKEUP,
                triggerAtMillis,
                pendingIntent
            )
        } else {
            alarmManager.setAndAllowWhileIdle(
                AlarmManager.RTC_WAKEUP,
                triggerAtMillis,
                pendingIntent
            )
        }
    }
}
