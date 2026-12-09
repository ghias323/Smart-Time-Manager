package com.smartsilent.app.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.ContentCopy
import androidx.compose.material.icons.outlined.Delete
import androidx.compose.material.icons.outlined.Edit
import androidx.compose.material.icons.outlined.NotificationsOff
import androidx.compose.material.icons.outlined.NotificationsActive
import androidx.compose.material.icons.outlined.Vibration
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedCard
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.smartsilent.app.data.model.RepeatType
import com.smartsilent.app.data.model.SilentScheduleEntity
import com.smartsilent.app.data.model.SoundModePreference
import com.smartsilent.app.ui.viewmodel.DashboardUiState
import java.util.Locale

@Composable
fun DashboardScreen(
    state: DashboardUiState,
    onAddNew: () -> Unit,
    onEdit: (SilentScheduleEntity) -> Unit,
    onDuplicate: (SilentScheduleEntity) -> Unit,
    onDelete: (SilentScheduleEntity) -> Unit,
    onToggleSchedule: (SilentScheduleEntity) -> Unit,
    onToggleMaster: (Boolean) -> Unit,
    onOpenPermissions: () -> Unit
) {
    val activeIds = state.activeSchedules.map { it.id }.toSet()
    val enabledCount = state.schedules.count { it.isEnabled }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .padding(horizontal = 16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item { Spacer(modifier = Modifier.height(4.dp)) }

        if (!state.permissions.dndPolicyGranted) {
            item {
                OutlinedCard(modifier = Modifier.fillMaxWidth()) {
                    Column(modifier = Modifier.padding(16.dp)) {
                        Text(
                            text = "Do Not Disturb Access Required",
                            style = MaterialTheme.typography.titleMedium,
                            color = MaterialTheme.colorScheme.error,
                            fontWeight = FontWeight.SemiBold
                        )
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(
                            text = "Android requires Do Not Disturb Policy Access to switch sound modes automatically.",
                            style = MaterialTheme.typography.bodyMedium
                        )
                        Spacer(modifier = Modifier.height(8.dp))
                        TextButton(onClick = onOpenPermissions) {
                            Text("Grant Permission in Settings")
                        }
                    }
                }
            }
        }

        item {
            Card(
                modifier = Modifier.fillMaxWidth(),
                colors = CardDefaults.cardColors(
                    containerColor = MaterialTheme.colorScheme.surfaceVariant
                )
            ) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column {
                            Text(
                                text = "Current Sound Status",
                                style = MaterialTheme.typography.labelMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                            Text(
                                text = state.currentSoundMode.label,
                                style = MaterialTheme.typography.headlineSmall,
                                fontWeight = FontWeight.Bold
                            )
                        }
                        Icon(
                            imageVector = when (state.currentSoundMode) {
                                SoundModePreference.SILENT -> Icons.Outlined.NotificationsOff
                                SoundModePreference.VIBRATE -> Icons.Outlined.Vibration
                                SoundModePreference.NORMAL -> Icons.Outlined.NotificationsActive
                            },
                            contentDescription = state.currentSoundMode.label
                        )
                    }

                    Spacer(modifier = Modifier.height(12.dp))

                    Text(
                        text = if (state.activeSchedules.isEmpty()) {
                            "Active schedule: None"
                        } else {
                            "Active now: ${state.activeSchedules.joinToString(", ") { it.title }}"
                        },
                        style = MaterialTheme.typography.bodyMedium,
                        fontWeight = FontWeight.Medium
                    )

                    val nextText = state.nextStartSchedule?.let { next ->
                        "Next: ${next.title} (${formatMinutes(next.startMinutes, state.preferences.use24HourFormat)})"
                    } ?: "Next: No upcoming schedules"
                    Text(
                        text = nextText,
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )

                    Spacer(modifier = Modifier.height(12.dp))

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = "All Schedules ($enabledCount/${state.schedules.size} active)",
                            style = MaterialTheme.typography.bodyMedium
                        )
                        Switch(
                            checked = state.preferences.allSchedulesEnabled,
                            onCheckedChange = onToggleMaster
                        )
                    }
                }
            }
        }

        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = "Saved Schedules",
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.SemiBold
                )
                Button(onClick = onAddNew) {
                    Icon(Icons.Outlined.Add, contentDescription = null)
                    Text("Add New Schedule", modifier = Modifier.padding(start = 6.dp))
                }
            }
        }

        items(state.schedules, key = { it.id }) { schedule ->
            val isActiveNow = schedule.id in activeIds
            OutlinedCard(modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = if (isActiveNow) "${schedule.title} · Active" else schedule.title,
                                style = MaterialTheme.typography.titleMedium,
                                fontWeight = FontWeight.SemiBold,
                                color = if (isActiveNow) MaterialTheme.colorScheme.primary
                                else MaterialTheme.colorScheme.onSurface
                            )
                            Text(
                                text = "${formatMinutes(schedule.startMinutes, state.preferences.use24HourFormat)} – ${formatMinutes(schedule.endMinutes, state.preferences.use24HourFormat)}",
                                style = MaterialTheme.typography.bodyMedium
                            )
                            Text(
                                text = formatRepeatLabel(schedule),
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                        Switch(
                            checked = schedule.isEnabled,
                            onCheckedChange = { onToggleSchedule(schedule) }
                        )
                    }

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.End
                    ) {
                        IconButton(onClick = { onEdit(schedule) }) {
                            Icon(Icons.Outlined.Edit, contentDescription = "Edit")
                        }
                        IconButton(onClick = { onDuplicate(schedule) }) {
                            Icon(Icons.Outlined.ContentCopy, contentDescription = "Duplicate")
                        }
                        IconButton(onClick = { onDelete(schedule) }) {
                            Icon(Icons.Outlined.Delete, contentDescription = "Delete")
                        }
                    }
                }
            }
        }

        item { Spacer(modifier = Modifier.height(16.dp)) }
    }
}

private fun formatMinutes(minutes: Int, use24Hour: Boolean): String {
    val h = (minutes / 60) % 24
    val m = minutes % 60
    return if (use24Hour) {
        String.format(Locale.US, "%02d:%02d", h, m)
    } else {
        val period = if (h >= 12) "PM" else "AM"
        val h12 = if (h % 12 == 0) 12 else h % 12
        String.format(Locale.US, "%02d:%02d %s", h12, m, period)
    }
}

private fun formatRepeatLabel(schedule: SilentScheduleEntity): String {
    return when (schedule.repeatType) {
        RepeatType.DAILY -> "Every Day"
        RepeatType.ONCE -> if (schedule.specificDateIso.isNotBlank()) "Once (${schedule.specificDateIso})" else "Does not repeat"
        RepeatType.WEEKLY -> "Every ${dayName(schedule.weeklyDay)}"
        RepeatType.CUSTOM -> {
            val sorted = schedule.daysOfWeek.sorted()
            when (sorted) {
                listOf(1, 2, 3, 4, 5) -> "Monday–Friday"
                listOf(1, 2, 3, 4, 5, 6) -> "Monday–Saturday"
                listOf(1, 2, 3, 4, 5, 6, 7) -> "Every Day"
                else -> sorted.joinToString(", ") { dayShort(it) }
            }
        }
    }
}

private fun dayName(iso: Int): String = when (iso) {
    1 -> "Monday"
    2 -> "Tuesday"
    3 -> "Wednesday"
    4 -> "Thursday"
    5 -> "Friday"
    6 -> "Saturday"
    else -> "Sunday"
}

private fun dayShort(iso: Int): String = dayName(iso).take(3)
