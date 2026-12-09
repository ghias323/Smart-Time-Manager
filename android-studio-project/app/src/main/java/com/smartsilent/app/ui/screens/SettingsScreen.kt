package com.smartsilent.app.ui.screens

import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedCard
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.smartsilent.app.data.model.SoundModePreference
import com.smartsilent.app.ui.viewmodel.DashboardUiState
import com.smartsilent.app.ui.viewmodel.MainViewModel

@Composable
fun SettingsScreen(
    state: DashboardUiState,
    viewModel: MainViewModel,
    onRequestPostNotifications: () -> Unit
) {
    val context = LocalContext.current
    val prefs = state.preferences
    val perms = state.permissions

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        Text(
            text = "Permissions & System Access",
            style = MaterialTheme.typography.titleMedium,
            fontWeight = FontWeight.SemiBold
        )

        OutlinedCard(modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                PermissionRow(
                    title = "Do Not Disturb Policy Access",
                    description = "Required by Android to switch between Normal, Vibrate, and Silent modes.",
                    granted = perms.dndPolicyGranted,
                    onAction = {
                        context.startActivity(Intent(Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS))
                    }
                )
                HorizontalDivider()
                PermissionRow(
                    title = "Exact Alarms",
                    description = "Ensures Silent Mode triggers at the exact scheduled minute even in Doze mode.",
                    granted = perms.exactAlarmGranted,
                    onAction = {
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                            context.startActivity(
                                Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM).apply {
                                    data = Uri.parse("package:${context.packageName}")
                                }
                            )
                        }
                    }
                )
                HorizontalDivider()
                PermissionRow(
                    title = "Notifications",
                    description = "Shows reminders and permission alerts.",
                    granted = perms.notificationsGranted,
                    onAction = onRequestPostNotifications
                )
                HorizontalDivider()
                PermissionRow(
                    title = "Battery Optimization Unrestricted",
                    description = "Prevents manufacturers (Samsung, Xiaomi, OnePlus) from stopping alarms in background.",
                    granted = perms.batteryOptimizationIgnored,
                    onAction = {
                        context.startActivity(
                            Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS).apply {
                                data = Uri.parse("package:${context.packageName}")
                            }
                        )
                    }
                )
            }
        }

        Text(
            text = "Sound & Scheduling Behavior",
            style = MaterialTheme.typography.titleMedium,
            fontWeight = FontWeight.SemiBold
        )

        OutlinedCard(modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                ToggleRow(
                    title = "Enable All Schedules",
                    subtitle = "Master switch for all saved silent periods",
                    checked = prefs.allSchedulesEnabled,
                    onCheckedChange = viewModel::setAllSchedulesEnabled
                )
                HorizontalDivider()
                ToggleRow(
                    title = "Restore Previous Sound Mode",
                    subtitle = "Return to Normal or Vibrate after all active schedules finish",
                    checked = prefs.restorePreviousSoundMode,
                    onCheckedChange = viewModel::setRestorePreviousSoundMode
                )
                HorizontalDivider()
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("Default Sound Mode")
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        listOf(SoundModePreference.NORMAL, SoundModePreference.VIBRATE).forEach { mode ->
                            if (prefs.defaultSoundMode == mode) {
                                Button(onClick = { viewModel.setDefaultSoundMode(mode) }) {
                                    Text(mode.label)
                                }
                            } else {
                                OutlinedButton(onClick = { viewModel.setDefaultSoundMode(mode) }) {
                                    Text(mode.label)
                                }
                            }
                        }
                    }
                }
                HorizontalDivider()
                ToggleRow(
                    title = "Automatic Restart Recovery",
                    subtitle = "Restore schedules and sound state automatically after phone reboot",
                    checked = prefs.autoRestartRecovery,
                    onCheckedChange = viewModel::setAutoRestartRecovery
                )
                HorizontalDivider()
                ToggleRow(
                    title = "Use 24-Hour Time Format",
                    subtitle = "Display times in 24-hour clock",
                    checked = prefs.use24HourFormat,
                    onCheckedChange = viewModel::setUse24HourFormat
                )
                HorizontalDivider()
                ToggleRow(
                    title = "Dark Theme",
                    subtitle = "Use dark appearance",
                    checked = prefs.darkThemeEnabled,
                    onCheckedChange = viewModel::setDarkThemeEnabled
                )
            }
        }

        Text(
            text = "Notification Preferences",
            style = MaterialTheme.typography.titleMedium,
            fontWeight = FontWeight.SemiBold
        )

        OutlinedCard(modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                ToggleRow(
                    title = "Enable Notifications",
                    subtitle = "Master switch for status and alert notifications",
                    checked = prefs.notificationsEnabled,
                    onCheckedChange = viewModel::setNotificationsEnabled
                )
                ToggleRow(
                    title = "Silent Mode Activated",
                    subtitle = "Notify when a schedule starts",
                    checked = prefs.notifyActivated,
                    onCheckedChange = { viewModel.updateNotificationFlag(activated = it) }
                )
                ToggleRow(
                    title = "Silent Mode Deactivated",
                    subtitle = "Notify when previous sound mode is restored",
                    checked = prefs.notifyDeactivated,
                    onCheckedChange = { viewModel.updateNotificationFlag(deactivated = it) }
                )
                ToggleRow(
                    title = "Upcoming Scheduled Period",
                    subtitle = "15-minute reminder before silent mode starts",
                    checked = prefs.notifyUpcoming,
                    onCheckedChange = { viewModel.updateNotificationFlag(upcoming = it) }
                )
                ToggleRow(
                    title = "Permission Skipped & Failures",
                    subtitle = "Alert if DND access is missing or execution fails",
                    checked = prefs.notifyPermissionSkipped && prefs.notifyExecutionFailure,
                    onCheckedChange = {
                        viewModel.updateNotificationFlag(permissionSkipped = it, executionFailure = it)
                    }
                )
            }
        }

        Spacer(modifier = Modifier.height(16.dp))
    }
}

@Composable
private fun PermissionRow(
    title: String,
    description: String,
    granted: Boolean,
    onAction: () -> Unit
) {
    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(
                text = title,
                style = MaterialTheme.typography.titleSmall,
                fontWeight = FontWeight.SemiBold
            )
            Text(
                text = if (granted) "Granted" else "Action Needed",
                style = MaterialTheme.typography.labelMedium,
                color = if (granted) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.error
            )
        }
        Text(
            text = description,
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )
        if (!granted) {
            OutlinedButton(onClick = onAction) {
                Text("Open System Settings")
            }
        }
    }
}

@Composable
private fun ToggleRow(
    title: String,
    subtitle: String,
    checked: Boolean,
    onCheckedChange: (Boolean) -> Unit
) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Column(modifier = Modifier.weight(1f).padding(end = 12.dp)) {
            Text(text = title, style = MaterialTheme.typography.bodyLarge)
            Text(
                text = subtitle,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }
        Switch(checked = checked, onCheckedChange = onCheckedChange)
    }
}
