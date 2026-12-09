package com.smartsilent.app.ui.viewmodel

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.smartsilent.app.data.local.AppDatabase
import com.smartsilent.app.data.model.SilentScheduleEntity
import com.smartsilent.app.data.model.SoundModePreference
import com.smartsilent.app.data.preferences.AppPreferencesState
import com.smartsilent.app.data.preferences.SettingsDataStore
import com.smartsilent.app.domain.ScheduleConflictResolver
import com.smartsilent.app.receiver.SilentModeAlarmReceiver
import com.smartsilent.app.system.AudioModeController
import com.smartsilent.app.system.DevicePermissionSnapshot
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import java.time.LocalDateTime

data class DashboardUiState(
    val schedules: List<SilentScheduleEntity> = emptyList(),
    val activeSchedules: List<SilentScheduleEntity> = emptyList(),
    val nextStartSchedule: SilentScheduleEntity? = null,
    val currentSoundMode: SoundModePreference = SoundModePreference.NORMAL,
    val preferences: AppPreferencesState = AppPreferencesState(),
    val permissions: DevicePermissionSnapshot = DevicePermissionSnapshot(false, false, false, false)
)

class MainViewModel(application: Application) : AndroidViewModel(application) {

    private val db = AppDatabase.getInstance(application)
    private val dao = db.scheduleDao()
    private val prefsStore = SettingsDataStore(application)
    private val audioController = AudioModeController(application)

    private val refreshTick = MutableStateFlow(0L)

    val uiState: StateFlow<DashboardUiState> = combine(
        dao.observeAllSchedules(),
        prefsStore.preferencesFlow,
        refreshTick
    ) { schedules, prefs, _ ->
        val now = LocalDateTime.now()
        val active = ScheduleConflictResolver.getActiveSchedules(
            schedules = schedules,
            dateTime = now,
            allSchedulesEnabled = prefs.allSchedulesEnabled
        )
        val next = ScheduleConflictResolver.findNextBoundary(schedules, now)
        DashboardUiState(
            schedules = schedules,
            activeSchedules = active,
            nextStartSchedule = next?.nextStartSchedule,
            currentSoundMode = audioController.getCurrentSoundMode(),
            preferences = prefs,
            permissions = audioController.getPermissionSnapshot()
        )
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5000),
        initialValue = DashboardUiState()
    )

    fun refreshSystemState() {
        refreshTick.value = System.currentTimeMillis()
        viewModelScope.launch {
            SilentModeAlarmReceiver.evaluateAndApply(getApplication())
            refreshTick.value = System.currentTimeMillis()
        }
    }

    fun saveSchedule(schedule: SilentScheduleEntity) {
        viewModelScope.launch {
            dao.upsertSchedule(schedule.copy(updatedAt = System.currentTimeMillis()))
            SilentModeAlarmReceiver.evaluateAndApply(getApplication())
            refreshTick.value = System.currentTimeMillis()
        }
    }

    fun deleteSchedule(schedule: SilentScheduleEntity) {
        viewModelScope.launch {
            dao.deleteSchedule(schedule)
            SilentModeAlarmReceiver.evaluateAndApply(getApplication())
            refreshTick.value = System.currentTimeMillis()
        }
    }

    fun duplicateSchedule(schedule: SilentScheduleEntity) {
        viewModelScope.launch {
            dao.upsertSchedule(
                schedule.copy(
                    id = 0L,
                    title = "${schedule.title} (Copy)",
                    createdAt = System.currentTimeMillis(),
                    updatedAt = System.currentTimeMillis()
                )
            )
            SilentModeAlarmReceiver.evaluateAndApply(getApplication())
            refreshTick.value = System.currentTimeMillis()
        }
    }

    fun toggleScheduleEnabled(schedule: SilentScheduleEntity) {
        viewModelScope.launch {
            dao.setScheduleEnabled(schedule.id, !schedule.isEnabled)
            SilentModeAlarmReceiver.evaluateAndApply(getApplication())
            refreshTick.value = System.currentTimeMillis()
        }
    }

    fun setAllSchedulesEnabled(enabled: Boolean) = viewModelScope.launch {
        prefsStore.setAllSchedulesEnabled(enabled)
        SilentModeAlarmReceiver.evaluateAndApply(getApplication())
        refreshTick.value = System.currentTimeMillis()
    }

    fun setRestorePreviousSoundMode(enabled: Boolean) = viewModelScope.launch {
        prefsStore.setRestorePreviousSoundMode(enabled)
    }

    fun setDefaultSoundMode(mode: SoundModePreference) = viewModelScope.launch {
        prefsStore.setDefaultSoundMode(mode)
    }

    fun setAutoRestartRecovery(enabled: Boolean) = viewModelScope.launch {
        prefsStore.setAutoRestartRecovery(enabled)
    }

    fun setUse24HourFormat(enabled: Boolean) = viewModelScope.launch {
        prefsStore.setUse24HourFormat(enabled)
    }

    fun setDarkThemeEnabled(enabled: Boolean) = viewModelScope.launch {
        prefsStore.setDarkThemeEnabled(enabled)
    }

    fun setNotificationsEnabled(enabled: Boolean) = viewModelScope.launch {
        prefsStore.setNotificationsEnabled(enabled)
    }

    fun updateNotificationFlag(
        activated: Boolean? = null,
        deactivated: Boolean? = null,
        upcoming: Boolean? = null,
        permissionSkipped: Boolean? = null,
        executionFailure: Boolean? = null
    ) = viewModelScope.launch {
        prefsStore.updateNotificationFlags(activated, deactivated, upcoming, permissionSkipped, executionFailure)
    }
}
