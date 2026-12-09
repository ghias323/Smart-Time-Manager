package com.smartsilent.app

import com.smartsilent.app.data.model.RepeatType
import com.smartsilent.app.data.model.SilentScheduleEntity
import com.smartsilent.app.domain.ScheduleConflictResolver
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.LocalDateTime

class ScheduleConflictResolverTest {

    @Test
    fun overlappingSchedulesKeepDeviceSilentUntilBothEnd() {
        val scheduleA = SilentScheduleEntity(
            id = 1L,
            title = "Morning Lecture",
            startMinutes = 8 * 60,   // 08:00 AM
            endMinutes = 12 * 60,    // 12:00 PM
            repeatType = RepeatType.DAILY,
            daysOfWeek = listOf(1, 2, 3, 4, 5, 6, 7)
        )
        val scheduleB = SilentScheduleEntity(
            id = 2L,
            title = "Lab Session",
            startMinutes = 11 * 60,  // 11:00 AM
            endMinutes = 14 * 60,    // 02:00 PM
            repeatType = RepeatType.DAILY,
            daysOfWeek = listOf(1, 2, 3, 4, 5, 6, 7)
        )
        val schedules = listOf(scheduleA, scheduleB)

        // 07:59 -> neither active
        assertTrue(
            ScheduleConflictResolver.getActiveSchedules(
                schedules, LocalDateTime.of(2026, 3, 16, 7, 59), true
            ).isEmpty()
        )
        // 09:00 -> only A active
        assertEquals(
            1,
            ScheduleConflictResolver.getActiveSchedules(
                schedules, LocalDateTime.of(2026, 3, 16, 9, 0), true
            ).size
        )
        // 11:30 -> both A and B active
        assertEquals(
            2,
            ScheduleConflictResolver.getActiveSchedules(
                schedules, LocalDateTime.of(2026, 3, 16, 11, 30), true
            ).size
        )
        // 12:00 -> A ended, B STILL active (must NOT restore sound yet!)
        val atNoon = ScheduleConflictResolver.getActiveSchedules(
            schedules, LocalDateTime.of(2026, 3, 16, 12, 0), true
        )
        assertEquals(1, atNoon.size)
        assertEquals("Lab Session", atNoon.first().title)

        // 14:00 -> both ended, safe to restore previous sound mode
        assertTrue(
            ScheduleConflictResolver.getActiveSchedules(
                schedules, LocalDateTime.of(2026, 3, 16, 14, 0), true
            ).isEmpty()
        )
    }

    @Test
    fun overnightScheduleWorksAcrossMidnight() {
        val sleep = SilentScheduleEntity(
            id = 3L,
            title = "Sleeping Time",
            startMinutes = 23 * 60, // 11:00 PM
            endMinutes = 6 * 60,    // 06:00 AM
            repeatType = RepeatType.CUSTOM,
            daysOfWeek = listOf(1)  // Monday night into Tuesday morning
        )

        // Monday 23:30 -> active
        assertTrue(ScheduleConflictResolver.isScheduleActiveAt(sleep, LocalDateTime.of(2026, 3, 16, 23, 30)))
        // Tuesday 03:00 -> active (started Monday!)
        assertTrue(ScheduleConflictResolver.isScheduleActiveAt(sleep, LocalDateTime.of(2026, 3, 17, 3, 0)))
        // Tuesday 06:00 -> ended
        assertFalse(ScheduleConflictResolver.isScheduleActiveAt(sleep, LocalDateTime.of(2026, 3, 17, 6, 0)))
        // Wednesday 03:00 -> inactive (Tuesday did not match)
        assertFalse(ScheduleConflictResolver.isScheduleActiveAt(sleep, LocalDateTime.of(2026, 3, 18, 3, 0)))
    }

    @Test
    fun masterDisableSwitchSuppressesAllSchedules() {
        val daily = SilentScheduleEntity(
            id = 4L,
            title = "Prayer",
            startMinutes = 13 * 60,
            endMinutes = 13 * 60 + 30,
            repeatType = RepeatType.DAILY,
            daysOfWeek = listOf(1, 2, 3, 4, 5, 6, 7)
        )
        assertTrue(
            ScheduleConflictResolver.getActiveSchedules(
                listOf(daily), LocalDateTime.of(2026, 3, 16, 13, 15), allSchedulesEnabled = false
            ).isEmpty()
        )
    }
}
