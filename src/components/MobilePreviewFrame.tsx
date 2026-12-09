import React, { useState } from 'react';
import {
  Bell,
  Home,
  Plus,
  Vibrate,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  formatDurationUntil,
  formatMinutes,
  formatRepeatSummary,
  formatSoundModeLabel,
  formatTimeRange,
} from '../engine/conflictResolver';
import {
  AppSettings,
  NextScheduleOccurrence,
  NotificationEvent,
  PermissionState,
  RuntimeEngineState,
  SilentSchedule,
} from '../types/scheduler';

interface MobilePreviewFrameProps {
  schedules: SilentSchedule[];
  activeSchedules: SilentSchedule[];
  nextOccurrence: NextScheduleOccurrence | null;
  settings: AppSettings;
  permissions: PermissionState;
  runtime: RuntimeEngineState;
  simulationTime: Date;
  notifications: NotificationEvent[];
  onAddNew: () => void;
  onToggleSchedule: (schedule: SilentSchedule) => void;
  onToggleMaster: (enabled: boolean) => void;
}

export const MobilePreviewFrame: React.FC<MobilePreviewFrameProps> = ({
  schedules,
  activeSchedules,
  nextOccurrence,
  settings,
  permissions,
  runtime,
  simulationTime,
  notifications,
  onAddNew,
  onToggleSchedule,
  onToggleMaster,
}) => {
  const [phoneTab, setPhoneTab] = useState<'home' | 'alerts'>('home');
  const activeIdSet = new Set(activeSchedules.map((s) => s.id));
  const nowMinutes = simulationTime.getHours() * 60 + simulationTime.getMinutes();

  const SoundIcon =
    runtime.currentSoundMode === 'SILENT'
      ? VolumeX
      : runtime.currentSoundMode === 'VIBRATE'
      ? Vibrate
      : Volume2;

  return (
    <aside aria-label="Android mobile preview" className="w-[360px] shrink-0">
      <div className="sticky top-6 rounded-[2.25rem] border-[6px] border-slate-900 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 shadow-2xl overflow-hidden flex flex-col h-[700px]">
        {/* Android Status Bar */}
        <div className="px-5 pt-3 pb-2 flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900">
          <span>{formatMinutes(nowMinutes, settings.use24HourFormat)}</span>
          <div className="w-16 h-3.5 rounded-full bg-slate-900 dark:bg-slate-800" aria-hidden="true" />
          <div className="flex items-center gap-1.5">
            {runtime.currentSoundMode === 'SILENT' && <VolumeX className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />}
            {runtime.currentSoundMode === 'VIBRATE' && <Vibrate className="w-3.5 h-3.5" />}
            <span>5G</span>
          </div>
        </div>

        {/* App Top Bar */}
        <div className="px-4 py-2.5 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {phoneTab === 'home' ? 'Smart Silent Mode' : 'System Notifications'}
          </span>
          <button
            type="button"
            onClick={onAddNew}
            className="w-8 h-8 rounded-full bg-teal-700 dark:bg-teal-500 text-white dark:text-slate-950 flex items-center justify-center"
            aria-label="Add schedule from mobile preview"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        {/* Phone Body */}
        <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
          {phoneTab === 'home' ? (
            <>
              {!permissions.dndPolicyGranted && (
                <div className="rounded-xl p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-[11px] text-rose-900 dark:text-rose-200">
                  DND Policy Access needed to silence ringer.
                </div>
              )}

              <div className="rounded-2xl p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Device Sound</p>
                    <p className="text-lg font-bold text-slate-900 dark:text-slate-100">
                      {formatSoundModeLabel(runtime.currentSoundMode)}
                    </p>
                  </div>
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                      runtime.currentSoundMode === 'SILENT'
                        ? 'bg-teal-700 text-white dark:bg-teal-500 dark:text-slate-950'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <SoundIcon className="w-5 h-5" />
                  </div>
                </div>

                <div className="text-xs text-slate-600 dark:text-slate-400 space-y-0.5">
                  <p className="truncate">
                    Active:{' '}
                    <span className="font-medium text-slate-900 dark:text-slate-100">
                      {activeSchedules.length > 0
                        ? activeSchedules.map((s) => s.title).join(', ')
                        : 'None'}
                    </span>
                  </p>
                  <p className="truncate">
                    Next:{' '}
                    {nextOccurrence
                      ? `${nextOccurrence.schedule.title} (${formatDurationUntil(nextOccurrence.minutesUntilStart)})`
                      : 'None scheduled'}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    All Schedules
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={settings.allSchedulesEnabled}
                    aria-label="Mobile master switch"
                    onClick={() => onToggleMaster(!settings.allSchedulesEnabled)}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                      settings.allSchedulesEnabled
                        ? 'bg-teal-700 dark:bg-teal-500'
                        : 'bg-slate-300 dark:bg-slate-700'
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                        settings.allSchedulesEnabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                {schedules.map((s) => {
                  const isRunning = activeIdSet.has(s.id) && settings.allSchedulesEnabled;
                  return (
                    <div
                      key={s.id}
                      className={`rounded-xl p-3 bg-white dark:bg-slate-900 border flex items-center justify-between gap-2 ${
                        isRunning
                          ? 'border-teal-600 dark:border-teal-400'
                          : 'border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {s.title}
                        </p>
                        <p className="text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-400">
                          {formatTimeRange(s.startMinutes, s.endMinutes, settings.use24HourFormat)}
                        </p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                          {formatRepeatSummary(s)}
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={s.isEnabled}
                        aria-label={`Mobile toggle ${s.title}`}
                        onClick={() => onToggleSchedule(s)}
                        className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                          s.isEnabled
                            ? 'bg-teal-700 dark:bg-teal-500'
                            : 'bg-slate-300 dark:bg-slate-700'
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                            s.isEnabled ? 'translate-x-4' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="space-y-2">
              {notifications.length === 0 ? (
                <div className="rounded-xl p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500 dark:text-slate-400">
                  No Android notifications emitted yet. Scrub the timeline or trigger a schedule transition.
                </div>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-xl p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1"
                  >
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {n.title}
                    </p>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug">
                      {n.message}
                    </p>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Material 3 Bottom Navigation */}
        <div className="grid grid-cols-2 h-14 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setPhoneTab('home')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
              phoneTab === 'home'
                ? 'text-teal-700 dark:text-teal-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Home className="w-4 h-4" />
            <span>Schedules</span>
          </button>
          <button
            type="button"
            onClick={() => setPhoneTab('alerts')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
              phoneTab === 'alerts'
                ? 'text-teal-700 dark:text-teal-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Bell className="w-4 h-4" />
            <span>Alerts ({notifications.length})</span>
          </button>
        </div>
      </div>
    </aside>
  );
};
