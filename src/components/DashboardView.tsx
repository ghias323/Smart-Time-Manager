import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Bell,
  BellOff,
  Clock,
  Copy,
  Edit3,
  Pause,
  Play,
  Plus,
  Search,
  Trash2,
  Vibrate,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  detectOverlapsForSchedule,
  formatDurationUntil,
  formatMinutes,
  formatRepeatSummary,
  formatSoundModeLabel,
  formatTimeRange,
} from '../engine/conflictResolver';
import {
  AppSettings,
  NextScheduleOccurrence,
  PermissionState,
  RuntimeEngineState,
  SilentSchedule,
  SoundMode,
} from '../types/scheduler';
import { DayTimeline } from './DayTimeline';

interface DashboardViewProps {
  schedules: SilentSchedule[];
  activeSchedules: SilentSchedule[];
  nextOccurrence: NextScheduleOccurrence | null;
  settings: AppSettings;
  permissions: PermissionState;
  runtime: RuntimeEngineState;
  simulationTime: Date;
  onAddNew: () => void;
  onEdit: (schedule: SilentSchedule) => void;
  onDuplicate: (schedule: SilentSchedule) => void;
  onDelete: (schedule: SilentSchedule) => void;
  onToggleSchedule: (schedule: SilentSchedule) => void;
  onToggleMaster: (enabled: boolean) => void;
  onManualSoundMode: (mode: SoundMode) => void;
  onOpenSettings: () => void;
  onScrubMinute: (minute: number) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  schedules,
  activeSchedules,
  nextOccurrence,
  settings,
  permissions,
  runtime,
  simulationTime,
  onAddNew,
  onEdit,
  onDuplicate,
  onDelete,
  onToggleSchedule,
  onToggleMaster,
  onManualSoundMode,
  onOpenSettings,
  onScrubMinute,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'paused'>('all');

  const activeIdSet = useMemo(() => new Set(activeSchedules.map((s) => s.id)), [activeSchedules]);
  const enabledCount = useMemo(() => schedules.filter((s) => s.isEnabled).length, [schedules]);

  const filteredSchedules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return schedules.filter((s) => {
      if (q && !s.title.toLowerCase().includes(q) && !formatRepeatSummary(s).toLowerCase().includes(q)) {
        return false;
      }
      if (statusFilter === 'active') return activeIdSet.has(s.id);
      if (statusFilter === 'paused') return !s.isEnabled;
      return true;
    });
  }, [schedules, searchQuery, statusFilter, activeIdSet]);

  const SoundIcon =
    runtime.currentSoundMode === 'SILENT'
      ? VolumeX
      : runtime.currentSoundMode === 'VIBRATE'
      ? Vibrate
      : Volume2;

  return (
    <div className="space-y-6">
      {/* Missing DND Access Banner */}
      {!permissions.dndPolicyGranted && (
        <div className="rounded-2xl p-4 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-rose-950 dark:text-rose-100">
                Do Not Disturb Policy Access Required
              </p>
              <p className="text-xs text-rose-800 dark:text-rose-300 mt-0.5">
                Android does not allow Silent Mode transitions without notification policy access. Schedules will be skipped until granted.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenSettings}
            className="min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold bg-rose-700 hover:bg-rose-800 text-white whitespace-nowrap shrink-0 transition-colors"
          >
            Review Permissions
          </button>
        </div>
      )}

      {/* Primary Focal Anchor: Live Device Sound Status + Active & Next Schedule */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-start gap-4">
            <div
              className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 transition-colors ${
                runtime.currentSoundMode === 'SILENT'
                  ? 'bg-teal-700 text-white dark:bg-teal-500 dark:text-slate-950'
                  : runtime.currentSoundMode === 'VIBRATE'
                  ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200'
                  : 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              <SoundIcon className="w-7 h-7" />
            </div>

            <div className="space-y-1">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Current Phone Sound Status
              </p>
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                  {formatSoundModeLabel(runtime.currentSoundMode)} Mode
                </h1>
                {runtime.isAppManagingSilent && runtime.savedPreviousMode && (
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Will restore {formatSoundModeLabel(runtime.savedPreviousMode)} when finished
                  </span>
                )}
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                {activeSchedules.length > 0
                  ? `Active now: ${activeSchedules.map((s) => s.title).join(' · ')}`
                  : 'No active silent schedule right now'}
              </p>
            </div>
          </div>

          {/* Hardware Sound Mode Selector + Master Switch */}
          <div className="flex flex-wrap items-center gap-3">
            <div
              className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800"
              role="group"
              aria-label="Test initial device sound mode"
            >
              {(['NORMAL', 'VIBRATE', 'SILENT'] as SoundMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onManualSoundMode(mode)}
                  className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    runtime.currentSoundMode === mode
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {formatSoundModeLabel(mode)}
                </button>
              ))}
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={settings.allSchedulesEnabled}
              onClick={() => onToggleMaster(!settings.allSchedulesEnabled)}
              className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-2 ${
                settings.allSchedulesEnabled
                  ? 'bg-teal-50 dark:bg-teal-950/50 border-teal-200 dark:border-teal-800 text-teal-900 dark:text-teal-200'
                  : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
              }`}
            >
              {settings.allSchedulesEnabled ? (
                <>
                  <Bell className="w-3.5 h-3.5" />
                  Schedules Enabled
                </>
              ) : (
                <>
                  <BellOff className="w-3.5 h-3.5" />
                  All Paused
                </>
              )}
            </button>
          </div>
        </div>

        {/* 3 Clean Key Metrics Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-5">
          <div className="space-y-1">
            <p className="text-xs text-slate-500 dark:text-slate-400">Currently Active</p>
            <p className="text-base font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
              {activeSchedules.length > 0
                ? `${activeSchedules.length} ${activeSchedules.length === 1 ? 'schedule' : 'overlapping'}`
                : 'None'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {activeSchedules.length > 0
                ? activeSchedules.map((s) => s.title).join(', ')
                : 'Phone follows manual sound setting'}
            </p>
          </div>

          <div className="space-y-1">
            <p className="text-xs text-slate-500 dark:text-slate-400">Next Scheduled Silent Period</p>
            <p className="text-base font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
              {nextOccurrence
                ? `${nextOccurrence.schedule.title} · ${formatDurationUntil(nextOccurrence.minutesUntilStart)}`
                : 'No upcoming window'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {nextOccurrence
                ? formatTimeRange(
                    nextOccurrence.schedule.startMinutes,
                    nextOccurrence.schedule.endMinutes,
                    settings.use24HourFormat
                  )
                : 'Enable or add a schedule'}
            </p>
          </div>

          <div className="space-y-1">
            <p className="text-xs text-slate-500 dark:text-slate-400">Total Active Schedules</p>
            <p className="text-base font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
              {enabledCount} of {schedules.length} enabled
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {settings.restorePreviousSoundMode
                ? `Restores prior mode · fallback ${formatSoundModeLabel(settings.defaultSoundMode)}`
                : `Always restores ${formatSoundModeLabel(settings.defaultSoundMode)}`}
            </p>
          </div>
        </div>
      </section>

      {/* 24-Hour Conflict & Overlap Timeline */}
      <DayTimeline
        schedules={schedules}
        currentTime={simulationTime}
        masterEnabled={settings.allSchedulesEnabled}
        use24HourFormat={settings.use24HourFormat}
        onScrubMinute={onScrubMinute}
      />

      {/* Saved Schedules List */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Saved Schedules
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Manage silent windows, pause rules, or test overlapping periods
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search schedules..."
                aria-label="Search schedules"
                className="h-10 pl-9 pr-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600 w-44 sm:w-52"
              />
            </div>

            <div className="flex items-center p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'active', label: 'Active' },
                  { id: 'paused', label: 'Paused' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    statusFilter === tab.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onAddNew}
              className="min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              Add New Schedule
            </button>
          </div>
        </div>

        {filteredSchedules.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 text-center space-y-3">
            <Clock className="w-8 h-8 text-slate-400 mx-auto" />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                No matching schedules
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Adjust your filter or create a new scheduled silent period.
              </p>
            </div>
            <button
              type="button"
              onClick={onAddNew}
              className="min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold bg-teal-700 text-white dark:bg-teal-500 dark:text-slate-950"
            >
              Add New Schedule
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {filteredSchedules.map((schedule) => {
              const isRunning = activeIdSet.has(schedule.id) && settings.allSchedulesEnabled;
              const isNext = nextOccurrence?.schedule.id === schedule.id;
              const overlaps = schedule.isEnabled
                ? detectOverlapsForSchedule(schedule, schedules)
                : [];

              return (
                <article
                  key={schedule.id}
                  className={`rounded-2xl bg-white dark:bg-slate-900 border p-5 transition-colors flex flex-col justify-between gap-4 ${
                    isRunning
                      ? 'border-teal-600/60 dark:border-teal-400/60'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span
                          className={
                            isRunning
                              ? 'font-semibold text-teal-700 dark:text-teal-400'
                              : !schedule.isEnabled
                              ? 'text-slate-400 dark:text-slate-500'
                              : isNext
                              ? 'font-medium text-amber-700 dark:text-amber-400'
                              : ''
                          }
                        >
                          {isRunning
                            ? 'Active now'
                            : !schedule.isEnabled
                            ? 'Paused'
                            : isNext
                            ? `Upcoming ${formatDurationUntil(nextOccurrence.minutesUntilStart)}`
                            : 'Scheduled'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{formatRepeatSummary(schedule)}</span>
                      </div>

                      <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {schedule.title}
                      </h3>

                      <p className="text-sm font-mono tabular-nums text-slate-700 dark:text-slate-300">
                        {formatTimeRange(
                          schedule.startMinutes,
                          schedule.endMinutes,
                          settings.use24HourFormat
                        )}
                      </p>

                      {overlaps.length > 0 && (
                        <p className="text-xs text-amber-700 dark:text-amber-400 pt-0.5">
                          Shares silent window with {overlaps.map((o) => o.scheduleTitle).join(', ')}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={schedule.isEnabled}
                      aria-label={`Toggle ${schedule.title}`}
                      onClick={() => onToggleSchedule(schedule)}
                      className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                        schedule.isEnabled
                          ? 'bg-teal-700 dark:bg-teal-500'
                          : 'bg-slate-300 dark:bg-slate-700'
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow transition-transform ${
                          schedule.isEnabled ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => onToggleSchedule(schedule)}
                      className="min-h-[40px] px-2.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 transition-colors"
                    >
                      {schedule.isEnabled ? (
                        <>
                          <Pause className="w-3.5 h-3.5" />
                          Pause
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5" />
                          Activate
                        </>
                      )}
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onEdit(schedule)}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        aria-label={`Edit ${schedule.title}`}
                        title="Edit schedule"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDuplicate(schedule)}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        aria-label={`Duplicate ${schedule.title}`}
                        title="Duplicate schedule"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(schedule)}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                        aria-label={`Delete ${schedule.title}`}
                        title="Delete schedule"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
