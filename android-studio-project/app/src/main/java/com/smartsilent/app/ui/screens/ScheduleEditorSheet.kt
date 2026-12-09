package com.smartsilent.app.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TimePicker
import androidx.compose.material3.rememberTimePickerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.smartsilent.app.data.model.RepeatType
import com.smartsilent.app.data.model.SilentScheduleEntity
import java.time.LocalDate
import java.util.Locale

@OptIn(ExperimentalMaterial3Api::class, ExperimentalLayoutApi::class)
@Composable
fun ScheduleEditorSheet(
    initialSchedule: SilentScheduleEntity?,
    use24HourFormat: Boolean,
    onDismiss: () -> Unit,
    onSave: (SilentScheduleEntity) -> Unit
) {
    var title by remember { mutableStateOf(initialSchedule?.title ?: "Meeting") }
    var startMinutes by remember { mutableIntStateOf(initialSchedule?.startMinutes ?: 9 * 60) }
    var endMinutes by remember { mutableIntStateOf(initialSchedule?.endMinutes ?: 10 * 60) }
    var repeatType by remember { mutableStateOf(initialSchedule?.repeatType ?: RepeatType.CUSTOM) }
    var selectedDays by remember { mutableStateOf(initialSchedule?.daysOfWeek ?: listOf(1, 2, 3, 4, 5)) }
    var weeklyDay by remember { mutableIntStateOf(initialSchedule?.weeklyDay ?: 1) }
    var specificDateIso by remember {
        mutableStateOf(
            initialSchedule?.specificDateIso?.ifBlank { LocalDate.now().toString() }
                ?: LocalDate.now().toString()
        )
    }
    var isEnabled by remember { mutableStateOf(initialSchedule?.isEnabled ?: true) }

    var showStartPicker by remember { mutableStateOf(false) }
    var showEndPicker by remember { mutableStateOf(false) }

    ModalBottomSheet(onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp, vertical = 12.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            Text(text = if (initialSchedule == null) "Add New Schedule" else "Edit Schedule")

            OutlinedTextField(
                value = title,
                onValueChange = { title = it },
                label = { Text("Schedule Title") },
                singleLine = true,
                modifier = Modifier.fillMaxWidth()
            )

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                OutlinedButton(
                    onClick = { showStartPicker = true },
                    modifier = Modifier.weight(1f)
                ) {
                    Text("Start: ${formatTime(startMinutes, use24HourFormat)}")
                }
                OutlinedButton(
                    onClick = { showEndPicker = true },
                    modifier = Modifier.weight(1f)
                ) {
                    Text("End: ${formatTime(endMinutes, use24HourFormat)}")
                }
            }

            Text("Repeat Options")
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                FilterChip(
                    selected = repeatType == RepeatType.ONCE,
                    onClick = { repeatType = RepeatType.ONCE },
                    label = { Text("Does not repeat") }
                )
                FilterChip(
                    selected = repeatType == RepeatType.DAILY,
                    onClick = { repeatType = RepeatType.DAILY },
                    label = { Text("Every day") }
                )
                FilterChip(
                    selected = repeatType == RepeatType.WEEKLY,
                    onClick = { repeatType = RepeatType.WEEKLY },
                    label = { Text("Every week") }
                )
                FilterChip(
                    selected = repeatType == RepeatType.CUSTOM,
                    onClick = { repeatType = RepeatType.CUSTOM },
                    label = { Text("Custom days") }
                )
            }

            when (repeatType) {
                RepeatType.ONCE -> {
                    OutlinedTextField(
                        value = specificDateIso,
                        onValueChange = { specificDateIso = it },
                        label = { Text("Specific Date (YYYY-MM-DD)") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                }
                RepeatType.WEEKLY -> {
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        (1..7).forEach { iso ->
                            FilterChip(
                                selected = weeklyDay == iso,
                                onClick = { weeklyDay = iso },
                                label = { Text(dayShort(iso)) }
                            )
                        }
                    }
                }
                RepeatType.CUSTOM -> {
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        (1..7).forEach { iso ->
                            val selected = iso in selectedDays
                            FilterChip(
                                selected = selected,
                                onClick = {
                                    selectedDays = if (selected) {
                                        (selectedDays - iso).ifEmpty { listOf(iso) }
                                    } else {
                                        (selectedDays + iso).sorted()
                                    }
                                },
                                label = { Text(dayShort(iso)) }
                            )
                        }
                    }
                }
                RepeatType.DAILY -> Unit
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text("Enable Schedule")
                Switch(checked = isEnabled, onCheckedChange = { isEnabled = it })
            }

            Button(
                onClick = {
                    val entity = SilentScheduleEntity(
                        id = initialSchedule?.id ?: 0L,
                        title = title.trim().ifBlank { "Silent Period" },
                        startMinutes = startMinutes,
                        endMinutes = endMinutes,
                        repeatType = repeatType,
                        daysOfWeek = selectedDays,
                        weeklyDay = weeklyDay,
                        specificDateIso = specificDateIso.trim(),
                        isEnabled = isEnabled,
                        createdAt = initialSchedule?.createdAt ?: System.currentTimeMillis()
                    )
                    onSave(entity)
                },
                enabled = startMinutes != endMinutes,
                modifier = Modifier.fillMaxWidth()
            ) {
                Text("Save Schedule")
            }

            Spacer(modifier = Modifier.height(16.dp))
        }
    }

    if (showStartPicker) {
        TimePickerModal(
            initialMinutes = startMinutes,
            is24Hour = use24HourFormat,
            onDismiss = { showStartPicker = false },
            onConfirm = {
                startMinutes = it
                showStartPicker = false
            }
        )
    }

    if (showEndPicker) {
        TimePickerModal(
            initialMinutes = endMinutes,
            is24Hour = use24HourFormat,
            onDismiss = { showEndPicker = false },
            onConfirm = {
                endMinutes = it
                showEndPicker = false
            }
        )
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun TimePickerModal(
    initialMinutes: Int,
    is24Hour: Boolean,
    onDismiss: () -> Unit,
    onConfirm: (Int) -> Unit
) {
    val state = rememberTimePickerState(
        initialHour = initialMinutes / 60,
        initialMinute = initialMinutes % 60,
        is24Hour = is24Hour
    )
    AlertDialog(
        onDismissRequest = onDismiss,
        confirmButton = {
            TextButton(onClick = { onConfirm(state.hour * 60 + state.minute) }) {
                Text("OK")
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) {
                Text("Cancel")
            }
        },
        text = {
            TimePicker(state = state)
        }
    )
}

private fun formatTime(minutes: Int, use24Hour: Boolean): String {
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

private fun dayShort(iso: Int): String = when (iso) {
    1 -> "Mon"
    2 -> "Tue"
    3 -> "Wed"
    4 -> "Thu"
    5 -> "Fri"
    6 -> "Sat"
    else -> "Sun"
}
