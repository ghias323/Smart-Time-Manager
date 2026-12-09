package com.smartsilent.app.system

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat
import com.smartsilent.app.MainActivity

class NotificationHelper(private val context: Context) {

    companion object {
        const val CHANNEL_STATUS = "smart_silent_status"
        const val CHANNEL_ALERTS = "smart_silent_alerts"

        private const val NOTIF_ID_ACTIVATED = 1001
        private const val NOTIF_ID_DEACTIVATED = 1002
        private const val NOTIF_ID_UPCOMING = 1003
        private const val NOTIF_ID_PERMISSION = 1004
        private const val NOTIF_ID_FAILURE = 1005
    }

    private val manager: NotificationManager =
        context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

    fun ensureChannels() {
        val statusChannel = NotificationChannel(
            CHANNEL_STATUS,
            "Schedule Transitions",
            NotificationManager.IMPORTANCE_LOW
        ).apply {
            description = "Notifies when scheduled Silent Mode activates, ends, or approaches"
        }

        val alertsChannel = NotificationChannel(
            CHANNEL_ALERTS,
            "Permission & Execution Alerts",
            NotificationManager.IMPORTANCE_HIGH
        ).apply {
            description = "Alerts if a schedule is skipped due to missing DND access or execution failure"
        }

        manager.createNotificationChannel(statusChannel)
        manager.createNotificationChannel(alertsChannel)
    }

    private fun hasPostPermission(): Boolean {
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            ContextCompat.checkSelfPermission(
                context,
                android.Manifest.permission.POST_NOTIFICATIONS
            ) == PackageManager.PERMISSION_GRANTED
        } else {
            true
        }
    }

    private fun launchIntent(): PendingIntent {
        val intent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        return PendingIntent.getActivity(
            context,
            0,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
    }

    fun notifyActivated(title: String, message: String) {
        post(CHANNEL_STATUS, NOTIF_ID_ACTIVATED, title, message)
    }

    fun notifyDeactivated(title: String, message: String) {
        post(CHANNEL_STATUS, NOTIF_ID_DEACTIVATED, title, message)
    }

    fun notifyUpcoming(title: String, message: String) {
        post(CHANNEL_STATUS, NOTIF_ID_UPCOMING, title, message)
    }

    fun notifyPermissionSkipped(scheduleTitle: String) {
        post(
            CHANNEL_ALERTS,
            NOTIF_ID_PERMISSION,
            "Schedule skipped: $scheduleTitle",
            "Grant Do Not Disturb Policy Access in Settings so Smart Silent Mode can silence your device."
        )
    }

    fun notifyExecutionFailure(reason: String) {
        post(
            CHANNEL_ALERTS,
            NOTIF_ID_FAILURE,
            "Schedule execution failed",
            reason
        )
    }

    private fun post(channelId: String, id: Int, title: String, body: String) {
        if (!hasPostPermission()) return
        ensureChannels()
        val notification = NotificationCompat.Builder(context, channelId)
            .setSmallIcon(android.R.drawable.ic_lock_silent_mode)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(NotificationCompat.BigTextStyle().bigText(body))
            .setContentIntent(launchIntent())
            .setAutoCancel(true)
            .build()
        manager.notify(id, notification)
    }
}
