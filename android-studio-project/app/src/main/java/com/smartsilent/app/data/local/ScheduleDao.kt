package com.smartsilent.app.data.local

import androidx.room.Dao
import androidx.room.Delete
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Update
import com.smartsilent.app.data.model.SilentScheduleEntity
import kotlinx.coroutines.flow.Flow

@Dao
interface ScheduleDao {
    @Query("SELECT * FROM silent_schedules ORDER BY startMinutes ASC, id ASC")
    fun observeAllSchedules(): Flow<List<SilentScheduleEntity>>

    @Query("SELECT * FROM silent_schedules ORDER BY startMinutes ASC, id ASC")
    suspend fun getAllSchedulesSnapshot(): List<SilentScheduleEntity>

    @Query("SELECT * FROM silent_schedules WHERE id = :id LIMIT 1")
    suspend fun getScheduleById(id: Long): SilentScheduleEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertSchedule(schedule: SilentScheduleEntity): Long

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertAll(schedules: List<SilentScheduleEntity>)

    @Update
    suspend fun updateSchedule(schedule: SilentScheduleEntity)

    @Delete
    suspend fun deleteSchedule(schedule: SilentScheduleEntity)

    @Query("UPDATE silent_schedules SET isEnabled = :enabled, updatedAt = :timestamp WHERE id = :id")
    suspend fun setScheduleEnabled(id: Long, enabled: Boolean, timestamp: Long = System.currentTimeMillis())

    @Query("SELECT COUNT(*) FROM silent_schedules")
    suspend fun countSchedules(): Int
}
