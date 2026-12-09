package com.smartsilent.app.data.model

import androidx.room.Entity
import androidx.room.PrimaryKey

enum class RepeatType {
    ONCE,
    DAILY,
    WEEKLY,
    CUSTOM
}

enum class SoundModePreference(val label: String) {
    NORMAL("Normal"),
    VIBRATE("Vibrate"),
    SILENT("Silent")
}

@Entity(tableName = "silent_schedules")
data class SilentScheduleEntity(
    @PrimaryKey(autoGenerate = true)
    val id: Long = 0L,
    val title: String,
    val startMinutes: Int, // 0..1439
    val endMinutes: Int,   // 0..1439 (endMinutes <= startMinutes implies overnight)
    val repeatType: RepeatType,
    val daysOfWeek: List<Int>, // ISO 1 (Monday) .. 7 (Sunday)
    val weeklyDay: Int = 1,
    val specificDateIso: String = "", // yyyy-MM-dd when repeatType == ONCE
    val isEnabled: Boolean = true,
    val createdAt: Long = System.currentTimeMillis(),
    val updatedAt: Long = System.currentTimeMillis()
)
