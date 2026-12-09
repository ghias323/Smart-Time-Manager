package com.smartsilent.app.data.local

import androidx.room.TypeConverter
import com.smartsilent.app.data.model.RepeatType

class Converters {
    @TypeConverter
    fun fromDaysList(days: List<Int>): String = days.joinToString(",")

    @TypeConverter
    fun toDaysList(raw: String): List<Int> =
        if (raw.isBlank()) emptyList()
        else raw.split(",").mapNotNull { it.trim().toIntOrNull() }

    @TypeConverter
    fun fromRepeatType(type: RepeatType): String = type.name

    @TypeConverter
    fun toRepeatType(raw: String): RepeatType =
        RepeatType.entries.firstOrNull { it.name == raw } ?: RepeatType.CUSTOM
}
