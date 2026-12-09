package com.smartsilent.app.data.local

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase
import androidx.room.TypeConverters
import androidx.sqlite.db.SupportSQLiteDatabase
import com.smartsilent.app.data.model.RepeatType
import com.smartsilent.app.data.model.SilentScheduleEntity
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

@Database(
    entities = [SilentScheduleEntity::class],
    version = 1,
    exportSchema = false
)
@TypeConverters(Converters::class)
abstract class AppDatabase : RoomDatabase() {
    abstract fun scheduleDao(): ScheduleDao

    companion object {
        @Volatile
        private var INSTANCE: AppDatabase? = null

        fun getInstance(context: Context): AppDatabase {
            return INSTANCE ?: synchronized(this) {
                INSTANCE ?: Room.databaseBuilder(
                    context.applicationContext,
                    AppDatabase::class.java,
                    "smart_silent_mode.db"
                )
                    .addCallback(object : Callback() {
                        override fun onCreate(db: SupportSQLiteDatabase) {
                            super.onCreate(db)
                            CoroutineScope(Dispatchers.IO).launch {
                                getInstance(context).scheduleDao().insertAll(defaultSeedSchedules())
                            }
                        }
                    })
                    .build()
                    .also { INSTANCE = it }
            }
        }

        private fun defaultSeedSchedules(): List<SilentScheduleEntity> = listOf(
            SilentScheduleEntity(
                title = "University Classes",
                startMinutes = 8 * 60,
                endMinutes = 14 * 60,
                repeatType = RepeatType.CUSTOM,
                daysOfWeek = listOf(1, 2, 3, 4, 5)
            ),
            SilentScheduleEntity(
                title = "Meeting",
                startMinutes = 15 * 60,
                endMinutes = 16 * 60,
                repeatType = RepeatType.WEEKLY,
                daysOfWeek = listOf(1),
                weeklyDay = 1
            ),
            SilentScheduleEntity(
                title = "Study Time",
                startMinutes = 18 * 60,
                endMinutes = 20 * 60,
                repeatType = RepeatType.CUSTOM,
                daysOfWeek = listOf(1, 2, 3, 4, 5, 6)
            ),
            SilentScheduleEntity(
                title = "Sleeping Time",
                startMinutes = 23 * 60,
                endMinutes = 6 * 60,
                repeatType = RepeatType.DAILY,
                daysOfWeek = listOf(1, 2, 3, 4, 5, 6, 7)
            ),
            SilentScheduleEntity(
                title = "Examination",
                startMinutes = 9 * 60,
                endMinutes = 12 * 60,
                repeatType = RepeatType.WEEKLY,
                daysOfWeek = listOf(7),
                weeklyDay = 7
            )
        )
    }
}
