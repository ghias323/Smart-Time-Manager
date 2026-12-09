package com.smartsilent.app

import android.Manifest
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.activity.viewModels
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Home
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import com.smartsilent.app.data.model.SilentScheduleEntity
import com.smartsilent.app.ui.screens.DashboardScreen
import com.smartsilent.app.ui.screens.ScheduleEditorSheet
import com.smartsilent.app.ui.screens.SettingsScreen
import com.smartsilent.app.ui.theme.SmartSilentTheme
import com.smartsilent.app.ui.viewmodel.MainViewModel

class MainActivity : ComponentActivity() {

    private val viewModel: MainViewModel by viewModels()

    private val requestNotificationPermission = registerForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) {
        viewModel.refreshSystemState()
    }

    @OptIn(ExperimentalMaterial3Api::class)
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        setContent {
            val state by viewModel.uiState.collectAsState()
            var currentTab by remember { mutableStateOf("dashboard") }
            var editingSchedule by remember { mutableStateOf<SilentScheduleEntity?>(null) }
            var isEditorOpen by remember { mutableStateOf(false) }

            SmartSilentTheme(darkTheme = state.preferences.darkThemeEnabled) {
                Scaffold(
                    topBar = {
                        TopAppBar(
                            title = {
                                Text(
                                    if (currentTab == "dashboard") "Smart Silent Mode"
                                    else "Settings & Permissions"
                                )
                            }
                        )
                    },
                    bottomBar = {
                        NavigationBar {
                            NavigationBarItem(
                                selected = currentTab == "dashboard",
                                onClick = { currentTab = "dashboard" },
                                icon = { Icon(Icons.Outlined.Home, contentDescription = null) },
                                label = { Text("Dashboard") }
                            )
                            NavigationBarItem(
                                selected = currentTab == "settings",
                                onClick = { currentTab = "settings" },
                                icon = { Icon(Icons.Outlined.Settings, contentDescription = null) },
                                label = { Text("Settings") }
                            )
                        }
                    }
                ) { padding ->
                    androidx.compose.foundation.layout.Box(modifier = Modifier.padding(padding)) {
                        if (currentTab == "dashboard") {
                            DashboardScreen(
                                state = state,
                                onAddNew = {
                                    editingSchedule = null
                                    isEditorOpen = true
                                },
                                onEdit = {
                                    editingSchedule = it
                                    isEditorOpen = true
                                },
                                onDuplicate = viewModel::duplicateSchedule,
                                onDelete = viewModel::deleteSchedule,
                                onToggleSchedule = viewModel::toggleScheduleEnabled,
                                onToggleMaster = viewModel::setAllSchedulesEnabled,
                                onOpenPermissions = { currentTab = "settings" }
                            )
                        } else {
                            SettingsScreen(
                                state = state,
                                viewModel = viewModel,
                                onRequestPostNotifications = {
                                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                                        requestNotificationPermission.launch(Manifest.permission.POST_NOTIFICATIONS)
                                    }
                                }
                            )
                        }
                    }
                }

                if (isEditorOpen) {
                    ScheduleEditorSheet(
                        initialSchedule = editingSchedule,
                        use24HourFormat = state.preferences.use24HourFormat,
                        onDismiss = { isEditorOpen = false },
                        onSave = { entity ->
                            viewModel.saveSchedule(entity)
                            isEditorOpen = false
                        }
                    )
                }
            }
        }
    }

    override fun onResume() {
        super.onResume()
        viewModel.refreshSystemState()
    }
}
