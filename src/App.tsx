import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  Code2,
  Home,
  Layers,
  Moon,
  Plus,
  RefreshCw,
  RotateCcw,
  Settings as SettingsIcon,
  Sun,
  X,
} from 'lucide-react';
import { AndroidCodeView } from './components/AndroidCodeView';
import { DashboardView } from './components/DashboardView';
import { MobilePreviewFrame } from './components/MobilePreviewFrame';
import { ScheduleEditorModal } from './components/ScheduleEditorModal';
import { SchedulesView } from './components/SchedulesView';
import { SettingsView } from './components/SettingsView';
import {
  createDefaultSchedules,
  DAY_LABELS,
  DEFAULT_APP_SETTINGS,
  DEFAULT_PERMISSIONS,
  DEFAULT_RUNTIME_STATE,
} from './data/defaultSchedules';
import {
  computeNextOccurrence,
  evaluateSchedulerTick,
  formatMinutes,
  getActiveSchedulesAt,
  getIsoDayOfWeek,
} from './engine/conflictResolver';
import {
  AppSettings,
  NotificationEvent,
  PermissionState,
  RuntimeEngineState,
  SilentSchedule,
  SoundMode,
} from './types/scheduler';

type NavTab = 'dashboard' | 'schedules' | 'settings' | 'code';

const STORAGE_KEYS = {
  SCHEDULES: 'smart_silent_schedules_v1',
  SETTINGS: 'smart_silent_settings_v1',
  PERMISSIONS: 'smart_silent_permissions_v1',
  RUNTIME: 'smart_silent_runtime_v1',
  NOTIFICATIONS: 'smart_silent_notifications_v1',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [schedules, setSchedules] = useState<SilentSchedule[]>(() =>
    readStorage(STORAGE_KEYS.SCHEDULES, createDefaultSchedules())
  );
  const [settings, setSettings] = useState<AppSettings>(() =>
    readStorage(STORAGE_KEYS.SETTINGS, DEFAULT_APP_SETTINGS)
  );
  const [permissions, setPermissions] = useState<PermissionState>(() =>
    readStorage(STORAGE_KEYS.PERMISSIONS, DEFAULT_PERMISSIONS)
  );
  const [runtime, setRuntime] = useState<RuntimeEngineState>(() =>
    readStorage(STORAGE_KEYS.RUNTIME, DEFAULT_RUNTIME_STATE)
  );
  const [notifications, setNotifications] = useState<NotificationEvent[]>(() =>
    readStorage(STORAGE_KEYS.NOTIFICATIONS, [])
  );

  const [isLiveClock, setIsLiveClock] = useState(true);
  const [simulationTime, setSimulationTime] = useState<Date>(() => new Date());
  const [editorState, setEditorState] = useState<{
    open: boolean;
    editing: SilentSchedule | null;
    presetTitle?: string;
  }>({ open: false, editing: null });
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [toastEvent, setToastEvent] = useState<NotificationEvent | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.themeMode === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings.themeMode]);

  // Persist state to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.SCHEDULES, JSON.stringify(schedules));
  }, [schedules]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.PERMISSIONS, JSON.stringify(permissions));
  }, [permissions]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.RUNTIME, JSON.stringify(runtime));
  }, [runtime]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(notifications.slice(0, 40)));
  }, [notifications]);

  const showToast = useCallback((evt: NotificationEvent) => {
    setToastEvent(evt);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastEvent(null), 4500);
  }, []);

  const runEvaluation = useCallback(
    (
      nextSchedules: SilentSchedule[],
      nextSettings: AppSettings,
      nextPermissions: PermissionState,
      nextRuntime: RuntimeEngineState,
      atTime: Date
    ) => {
      const res = evaluateSchedulerTick(
        nextSchedules,
        nextSettings,
        nextPermissions,
        nextRuntime,
        atTime
      );
      setRuntime(res.nextRuntime);
      if (res.emittedEvents.length > 0) {
        setNotifications((prev) => [...res.emittedEvents, ...prev].slice(0, 40));
        showToast(res.emittedEvents[0]);
      }
    },
    [showToast]
  );

  // Initial evaluation on mount + live clock tick
  useEffect(() => {
    runEvaluation(schedules, settings, permissions, runtime, simulationTime);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!isLiveClock) return;
    const id = window.setInterval(() => {
      const now = new Date();
      setSimulationTime(now);
      runEvaluation(schedules, settings, permissions, runtime, now);
    }, 5000);
    return () => window.clearInterval(id);
  }, [isLiveClock, schedules, settings, permissions, runtime, runEvaluation]);

  const activeSchedules = useMemo(
    () => getActiveSchedulesAt(schedules, simulationTime, settings.allSchedulesEnabled),
    [schedules, simulationTime, settings.allSchedulesEnabled]
  );

  const nextOccurrence = useMemo(
    () => computeNextOccurrence(schedules, simulationTime, settings.allSchedulesEnabled),
    [schedules, simulationTime, settings.allSchedulesEnabled]
  );

  // Handlers
  const handleSaveSchedule = (saved: SilentSchedule) => {
    const exists = schedules.some((s) => s.id === saved.id);
    const nextSchedules = exists
      ? schedules.map((s) => (s.id === saved.id ? saved : s))
      : [...schedules, saved];
    setSchedules(nextSchedules);
    setEditorState({ open: false, editing: null });
    runEvaluation(nextSchedules, settings, permissions, runtime, simulationTime);
  };

  const handleDeleteSchedule = (target: SilentSchedule) => {
    const nextSchedules = schedules.filter((s) => s.id !== target.id);
    setSchedules(nextSchedules);
    runEvaluation(nextSchedules, settings, permissions, runtime, simulationTime);
  };

  const handleDuplicateSchedule = (source: SilentSchedule) => {
    const copy: SilentSchedule = {
      ...source,
      id: `sched-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: `${source.title} (Copy)`,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    const nextSchedules = [...schedules, copy];
    setSchedules(nextSchedules);
    runEvaluation(nextSchedules, settings, permissions, runtime, simulationTime);
  };

  const handleToggleSchedule = (target: SilentSchedule) => {
    const nextSchedules = schedules.map((s) =>
      s.id === target.id ? { ...s, isEnabled: !s.isEnabled, updatedAt: Date.now() } : s
    );
    setSchedules(nextSchedules);
    runEvaluation(nextSchedules, settings, permissions, runtime, simulationTime);
  };

  const handleToggleMaster = (enabled: boolean) => {
    const nextSettings: AppSettings = { ...settings, allSchedulesEnabled: enabled };
    setSettings(nextSettings);
    runEvaluation(schedules, nextSettings, permissions, runtime, simulationTime);
  };

  const handleUpdateSettings = (updater: (prev: AppSettings) => AppSettings) => {
    const nextSettings = updater(settings);
    setSettings(nextSettings);
    runEvaluation(schedules, nextSettings, permissions, runtime, simulationTime);
  };

  const handleUpdatePermissions = (updater: (prev: PermissionState) => PermissionState) => {
    const nextPerms = updater(permissions);
    setPermissions(nextPerms);
    runEvaluation(schedules, settings, nextPerms, runtime, simulationTime);
  };

  const handleManualSoundMode = (mode: SoundMode) => {
    const nextRuntime: RuntimeEngineState = {
      ...runtime,
      currentSoundMode: mode,
      isAppManagingSilent: mode === 'SILENT' ? runtime.isAppManagingSilent : false,
      savedPreviousMode: mode === 'SILENT' ? runtime.savedPreviousMode : null,
    };
    setRuntime(nextRuntime);
  };

  const handleScrubMinute = (minuteOfDay: number) => {
    setIsLiveClock(false);
    const next = new Date(simulationTime.getTime());
    next.setHours(Math.floor(minuteOfDay / 60), minuteOfDay % 60, 0, 0);
    setSimulationTime(next);
    runEvaluation(schedules, settings, permissions, runtime, next);
  };

  const handleSelectSimulatedDay = (isoDay: number) => {
    setIsLiveClock(false);
    const currentIso = getIsoDayOfWeek(simulationTime);
    const diff = isoDay - currentIso;
    const next = new Date(simulationTime.getTime());
    next.setDate(next.getDate() + diff);
    setSimulationTime(next);
    runEvaluation(schedules, settings, permissions, runtime, next);
  };

  const handleReturnToLiveClock = () => {
    const now = new Date();
    setIsLiveClock(true);
    setSimulationTime(now);
    runEvaluation(schedules, settings, permissions, runtime, now);
  };

  const handleSimulateReboot = () => {
    if (!settings.autoRestartRecovery) {
      const evt: NotificationEvent = {
        id: `evt-${Date.now()}-boot-off`,
        type: 'BOOT_RECOVERY',
        title: 'Reboot simulated — recovery disabled',
        message: 'Automatic restart recovery is turned off in Settings, so alarms were not rescheduled.',
        timestamp: Date.now(),
      };
      setNotifications((prev) => [evt, ...prev].slice(0, 40));
      showToast(evt);
      return;
    }
    const bootEvt: NotificationEvent = {
      id: `evt-${Date.now()}-boot`,
      type: 'BOOT_RECOVERY',
      title: 'Device reboot recovered via BootCompletedReceiver',
      message: `Re-evaluated ${schedules.filter((s) => s.isEnabled).length} enabled schedules and restored exact AlarmManager triggers.`,
      timestamp: Date.now(),
    };
    setNotifications((prev) => [bootEvt, ...prev].slice(0, 40));
    showToast(bootEvt);
    runEvaluation(schedules, settings, permissions, runtime, simulationTime);
  };

  const handleSimulateFailure = () => {
    if (!settings.notifications.masterEnabled || !settings.notifications.onExecutionFailure) return;
    const evt: NotificationEvent = {
      id: `evt-${Date.now()}-fail`,
      type: 'EXECUTION_FAILURE',
      title: 'Schedule execution failure (simulated)',
      message: 'AudioManager rejected ringer mode transition due to manufacturer policy restriction.',
      timestamp: Date.now(),
    };
    setNotifications((prev) => [evt, ...prev].slice(0, 40));
    showToast(evt);
  };

  const openQuickPresetEditor = (presetTitle: string) => {
    const now = new Date();
    const blankPreset: SilentSchedule = {
      id: `sched-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: presetTitle,
      startMinutes: presetTitle === 'Sleeping Time' ? 23 * 60 : 9 * 60,
      endMinutes: presetTitle === 'Sleeping Time' ? 6 * 60 : 10 * 60,
      repeatType: presetTitle === 'Sleeping Time' ? 'DAILY' : 'CUSTOM',
      daysOfWeek: presetTitle === 'Sleeping Time' ? [1, 2, 3, 4, 5, 6, 7] : [1, 2, 3, 4, 5],
      weeklyDay: 1,
      specificDate: '',
      isEnabled: true,
      createdAt: now.getTime(),
      updatedAt: now.getTime(),
    };
    setEditorState({ open: true, editing: blankPreset });
  };

  const currentDayIso = getIsoDayOfWeek(simulationTime);
  const currentDayLabel = DAY_LABELS.find((d) => d.iso === currentDayIso)?.short ?? 'Mon';
  const currentMinute = simulationTime.getHours() * 60 + simulationTime.getMinutes();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 pb-20 md:pb-8">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            className="text-lg font-bold tracking-tight font-display text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0 text-left"
          >
            Smart Silent
          </button>

          {/* Zone 2: 4 Single-line Nav Links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
            {(
              [
                { id: 'dashboard', label: 'Dashboard' },
                { id: 'schedules', label: 'Schedules' },
                { id: 'settings', label: 'Settings' },
                { id: 'code', label: 'Android Code' },
              ] as const
            ).map((nav) => (
              <button
                key={nav.id}
                type="button"
                onClick={() => setActiveTab(nav.id)}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                  activeTab === nav.id
                    ? 'border-teal-700 dark:border-teal-400 text-slate-900 dark:text-slate-100'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {nav.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <button
            type="button"
            onClick={() => setEditorState({ open: true, editing: null })}
            className="min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Schedule
          </button>
        </div>
      </header>

      {/* Workspace Simulation & Utility Toolbar */}
      <div className="border-b border-slate-200/80 dark:border-slate-800/80 bg-white/60 dark:bg-slate-900/50">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
              {currentDayLabel} · {formatMinutes(currentMinute, settings.use24HourFormat)}
            </span>
            <span className="text-slate-400" aria-hidden="true">·</span>
            <span className="text-slate-500 dark:text-slate-400">
              {isLiveClock ? 'Live clock' : 'Simulated time'}
            </span>

            <div className="flex items-center gap-1 ml-1">
              {DAY_LABELS.map((d) => (
                <button
                  key={d.iso}
                  type="button"
                  onClick={() => handleSelectSimulatedDay(d.iso)}
                  className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors ${
                    currentDayIso === d.iso
                      ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                  }`}
                >
                  {d.short}
                </button>
              ))}
            </div>

            {!isLiveClock && (
              <button
                type="button"
                onClick={handleReturnToLiveClock}
                className="px-2.5 py-1 rounded-md text-[11px] font-medium text-teal-700 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-950/50 inline-flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" />
                Live
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSimulateReboot}
              className="min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Simulate Reboot
            </button>

            <button
              type="button"
              onClick={() => setNotificationsOpen(true)}
              className="min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <Bell className="w-3.5 h-3.5" />
              Alerts ({notifications.length})
            </button>

            <button
              type="button"
              onClick={() =>
                handleUpdateSettings((prev) => ({
                  ...prev,
                  themeMode: prev.themeMode === 'dark' ? 'light' : 'dark',
                }))
              }
              aria-label="Toggle light or dark theme"
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
            >
              {settings.themeMode === 'dark' ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 py-6">
        {activeTab === 'code' ? (
          <AndroidCodeView />
        ) : (
          <div className="flex flex-col xl:flex-row gap-8 items-start">
            <div className="flex-1 min-w-0 w-full">
              {activeTab === 'dashboard' && (
                <DashboardView
                  schedules={schedules}
                  activeSchedules={activeSchedules}
                  nextOccurrence={nextOccurrence}
                  settings={settings}
                  permissions={permissions}
                  runtime={runtime}
                  simulationTime={simulationTime}
                  onAddNew={() => setEditorState({ open: true, editing: null })}
                  onEdit={(sched) => setEditorState({ open: true, editing: sched })}
                  onDuplicate={handleDuplicateSchedule}
                  onDelete={handleDeleteSchedule}
                  onToggleSchedule={handleToggleSchedule}
                  onToggleMaster={handleToggleMaster}
                  onManualSoundMode={handleManualSoundMode}
                  onOpenSettings={() => setActiveTab('settings')}
                  onScrubMinute={handleScrubMinute}
                />
              )}

              {activeTab === 'schedules' && (
                <SchedulesView
                  schedules={schedules}
                  activeSchedules={activeSchedules}
                  allSchedulesEnabled={settings.allSchedulesEnabled}
                  use24HourFormat={settings.use24HourFormat}
                  onAddNew={() => setEditorState({ open: true, editing: null })}
                  onQuickPreset={openQuickPresetEditor}
                  onEdit={(sched) => setEditorState({ open: true, editing: sched })}
                  onDuplicate={handleDuplicateSchedule}
                  onDelete={handleDeleteSchedule}
                  onToggleSchedule={handleToggleSchedule}
                />
              )}

              {activeTab === 'settings' && (
                <SettingsView
                  settings={settings}
                  permissions={permissions}
                  onUpdateSettings={handleUpdateSettings}
                  onUpdatePermissions={handleUpdatePermissions}
                  onSimulateFailure={handleSimulateFailure}
                />
              )}
            </div>

            {/* Synchronized Android Device Preview on Wide Desktop */}
            <div className="hidden xl:block">
              <MobilePreviewFrame
                schedules={schedules}
                activeSchedules={activeSchedules}
                nextOccurrence={nextOccurrence}
                settings={settings}
                permissions={permissions}
                runtime={runtime}
                simulationTime={simulationTime}
                notifications={notifications}
                onAddNew={() => setEditorState({ open: true, editing: null })}
                onToggleSchedule={handleToggleSchedule}
                onToggleMaster={handleToggleMaster}
              />
            </div>
          </div>
        )}
      </main>

      {/* Mobile Bottom Tab Bar (<= 15% height) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-4 items-center"
      >
        {(
          [
            { id: 'dashboard', label: 'Dashboard', Icon: Home },
            { id: 'schedules', label: 'Schedules', Icon: Layers },
            { id: 'settings', label: 'Settings', Icon: SettingsIcon },
            { id: 'code', label: 'Kotlin', Icon: Code2 },
          ] as const
        ).map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
                active
                  ? 'text-teal-700 dark:text-teal-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Add / Edit Schedule Modal */}
      {editorState.open && (
        <ScheduleEditorModal
          initialSchedule={editorState.editing}
          allSchedules={schedules}
          use24HourFormat={settings.use24HourFormat}
          onClose={() => setEditorState({ open: false, editing: null })}
          onSave={handleSaveSchedule}
        />
      )}

      {/* Notifications Shade Drawer */}
      {notificationsOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Notification history"
        >
          <div className="w-full max-w-md h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 flex flex-col">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Notification Log
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Real-time schedule activations, restorations, and permission alerts
                </p>
              </div>
              <button
                type="button"
                onClick={() => setNotificationsOpen(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Close notification log"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {notifications.length === 0 ? (
                <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                  No notifications recorded yet. Scrub the 24-hour timeline or simulate a reboot to see events.
                </div>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-xl p-3.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {n.title}
                      </span>
                      <span className="text-[11px] font-mono tabular-nums text-slate-400">
                        {new Date(n.timestamp).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      {n.message}
                    </p>
                  </div>
                ))
              )}
            </div>

            {notifications.length > 0 && (
              <div className="p-4 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setNotifications([])}
                  className="w-full min-h-[42px] rounded-xl text-xs font-medium bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
                >
                  Clear All Notifications
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Non-intrusive Toast Alert */}
      {toastEvent && (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-5 right-4 z-50 max-w-sm rounded-2xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 p-4 shadow-xl flex items-start justify-between gap-3"
        >
          <div className="space-y-0.5">
            <p className="text-xs font-semibold">{toastEvent.title}</p>
            <p className="text-[11px] opacity-85 leading-snug">{toastEvent.message}</p>
          </div>
          <button
            type="button"
            onClick={() => setToastEvent(null)}
            className="p-1 opacity-75 hover:opacity-100 shrink-0"
            aria-label="Dismiss notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
