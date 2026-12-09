package com.smartsilent.app.domain

import com.smartsilent.app.data.model.RepeatType
import com.smartsilent.app.data.model.SilentScheduleEntity
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.ZoneId

data class NextTriggerInfo(
    val nextBoundaryMillis: Long,
    val nextStartSchedule: SilentScheduleEntity?,
    val nextStartMillis: Long?
)

/**
 * Pure Kotlin conflict & overlap resolution engine.
 * Handles same-day windows, overnight wrap-around windows (e.g. 23:00 - 06:00),
 * and overlapping schedules (e.g. 08:00-12:00 + 11:00-14:00 => silent continuously 08:00-14:00).
 */
object ScheduleConflictResolver {

    fun isOvernight(schedule: SilentScheduleEntity): Boolean =
        schedule.endMinutes <= schedule.startMinutes

    fun matchesDate(schedule: SilentScheduleEntity, date: LocalDate): Boolean {
        val isoDay = date.dayOfWeek.value // 1 (Mon) .. 7 (Sun)
        return when (schedule.repeatType) {
            RepeatType.DAILY -> true
            RepeatType.WEEKLY -> isoDay == schedule.weeklyDay
            RepeatType.CUSTOM -> isoDay in schedule.daysOfWeek
            RepeatType.ONCE -> schedule.specificDateIso == date.toString()
        }
    }

    fun isScheduleActiveAt(schedule: SilentScheduleEntity, dateTime: LocalDateTime): Boolean {
        if (!schedule.isEnabled) return false
        if (schedule.startMinutes == schedule.endMinutes) return false

        val nowMinutes = dateTime.hour * 60 + dateTime.minute
        val today = dateTime.toLocalDate()

        return if (!isOvernight(schedule)) {
            matchesDate(schedule, today) &&
                nowMinutes >= schedule.startMinutes &&
                nowMinutes < schedule.endMinutes
        } else {
            val startedToday = matchesDate(schedule, today) && nowMinutes >= schedule.startMinutes
            val startedYesterday = matchesDate(schedule, today.minusDays(1)) && nowMinutes < schedule.endMinutes
            startedToday || startedYesterday
        }
    }

    fun getActiveSchedules(
        schedules: List<SilentScheduleEntity>,
        dateTime: LocalDateTime,
        allSchedulesEnabled: Boolean
    ): List<SilentScheduleEntity> {
        if (!allSchedulesEnabled) return emptyList()
        return schedules.filter { isScheduleActiveAt(it, dateTime) }
    }

    /**
     * Computes the earliest upcoming boundary (any schedule start or end strictly after [now])
     * so AlarmManager wakes up at the exact minute when active schedule count might change.
     */
    fun findNextBoundary(
        schedules: List<SilentScheduleEntity>,
        now: LocalDateTime,
        zoneId: ZoneId = ZoneId.systemDefault()
    ): NextTriggerInfo? {
        val enabled = schedules.filter { it.isEnabled && it.startMinutes != it.endMinutes }
        if (enabled.isEmpty()) return null

        val nowMillis = now.atZone(zoneId).toInstant().toEpochMilli()
        val baseDate = now.toLocalDate()

        var earliestBoundaryMillis: Long? = null
        var nextStartSchedule: SilentScheduleEntity? = null
        var earliestStartMillis: Long? = null

        for (schedule in enabled) {
            val horizonDays = if (schedule.repeatType == RepeatType.ONCE) 366 else 8
            for (dayOffset in -1..horizonDays) {
                val day = baseDate.plusDays(dayOffset.toLong())
                if (!matchesDate(schedule, day)) continue

                val startDateTime = day.atTime(schedule.startMinutes / 60, schedule.startMinutes % 60)
                val endDay = if (isOvernight(schedule)) day.plusDays(1) else day
                val endDateTime = endDay.atTime(schedule.endMinutes / 60, schedule.endMinutes % 60)

                val startMillis = startDateTime.atZone(zoneId).toInstant().toEpochMilli()
                val endMillis = endDateTime.atZone(zoneId).toInstant().toEpochMilli()

                if (startMillis > nowMillis) {
                    if (earliestBoundaryMillis == null || startMillis < earliestBoundaryMillis) {
                        earliestBoundaryMillis = startMillis
                    }
                    if (earliestStartMillis == null || startMillis < earliestStartMillis) {
                        earliestStartMillis = startMillis
                        nextStartSchedule = schedule
                    }
                }
                if (endMillis > nowMillis) {
                    if (earliestBoundaryMillis == null || endMillis < earliestBoundaryMillis) {
                        earliestBoundaryMillis = endMillis
                    }
                }
            }
        }

        return earliestBoundaryMillis?.let {
            NextTriggerInfo(
                nextBoundaryMillis = it,
                nextStartSchedule = nextStartSchedule,
                nextStartMillis = earliestStartMillis
            )
        }
    }
}
