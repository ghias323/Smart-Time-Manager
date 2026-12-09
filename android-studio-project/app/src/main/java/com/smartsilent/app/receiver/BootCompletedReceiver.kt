package com.smartsilent.app.receiver

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import com.smartsilent.app.data.preferences.SettingsDataStore
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

class BootCompletedReceiver : BroadcastReceiver() {

    override fun onReceive(context: Context, intent: Intent) {
        val action = intent.action ?: return
        val supportedActions = setOf(
            Intent.ACTION_BOOT_COMPLETED,
            Intent.ACTION_LOCKED_BOOT_COMPLETED,
            Intent.ACTION_MY_PACKAGE_REPLACED,
            Intent.ACTION_TIME_CHANGED,
            Intent.ACTION_TIMEZONE_CHANGED
        )
        if (action !in supportedActions) return

        val pendingResult = goAsync()
        val appContext = context.applicationContext

        CoroutineScope(Dispatchers.IO).launch {
            try {
                val prefs = SettingsDataStore(appContext).getSnapshot()
                if (prefs.autoRestartRecovery) {
                    SilentModeAlarmReceiver.evaluateAndApply(appContext)
                }
            } finally {
                pendingResult.finish()
            }
        }
    }
}
