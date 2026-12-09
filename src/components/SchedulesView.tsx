import React, { useMemo } from 'react';
import { Copy, Edit3, Pause, Play, Plus, Trash2 } from 'lucide-react';
import { DAY_LABELS, TITLE_PRESETS } from '../data/defaultSchedules';
import {
  detectOverlapsForSchedule,
  formatRepeatSummary,
  formatTimeRange,
  matchesDateForSchedule,
} from '../engine/conflictResolver';
import { SilentSchedule } from '../types/scheduler';

interface SchedulesViewProps {
  schedules: SilentSchedule[];
  activeSchedules: SilentSchedule[];
  allSchedulesEnabled: boolean;
  use24HourFormat: boolean;
  onAddNew: () => void;
  onQuickPreset: (presetTitle: string) => void;
  onEdit: (schedule: SilentSchedule) => void;
  onDuplicate: (schedule: SilentSchedule) => void;
  onDelete: (schedule: SilentSchedule) => void;
  onToggleSchedule: (schedule: SilentSchedule) => void;
}

export const SchedulesView: React.FC<SchedulesViewProps> = ({
  schedules,
  activeSchedules,
  allSchedulesEnabled,
  use24HourFormat,
  onAddNew,
  onQuickPreset,
  onEdit,
  onDuplicate,
  onDelete,
  onToggleSchedule,
}) => {
  const activeIdSet = useMemo(() => new Set(activeSchedules.map((s) => s.id)), [activeSchedules]);

  // Weekly grid: check which schedules run on each day Mon..Sun
  const canonicalMonday = useMemo(() => new Date(2026, 0, 5, 12, 0, 0), []);
  const weekSummary = useMemo(() => {
    return DAY_LABELS.map((day, idx) => {
      const date = new Date(canonicalMonday.getTime());
      date.setDate(canonicalMonday.getDate() + idx);
      const matching = schedules.filter((s) => s.isEnabled && matchesDateForSchedule(s, date));
      return { day, matching };
    });
  }, [schedules, canonicalMonday]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            Schedule Manager
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Create unlimited schedules for single dates, weekdays, or custom weekly routines.
          </p>
        </div>
        <button
          type="button"
          onClick={onAddNew}
          className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add New Schedule
        </button>
      </div>

      {/* Quick Templates */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Quick Schedule Templates
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Tap any category to open the editor pre-filled with sensible defaults
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {TITLE_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => onQuickPreset(preset)}
              className="min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-medium bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 transition-colors whitespace-nowrap shrink-0"
            >
              + {preset}
            </button>
          ))}
        </div>
      </section>

      {/* Weekly Coverage Overview */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          Weekly Schedule Coverage
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
          {weekSummary.map(({ day, matching }) => (
            <div
              key={day.iso}
              className="rounded-xl p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800 space-y-1.5"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-900 dark:text-slate-100">{day.short}</span>
                <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {matching.length}
                </span>
              </div>
              <div className="space-y-1">
                {matching.length === 0 ? (
                  <p className="text-[11px] text-slate-400 dark:text-slate-500">Free</p>
                ) : (
                  matching.slice(0, 3).map((m) => (
                    <p
                      key={m.id}
                      className="text-[11px] text-slate-700 dark:text-slate-300 truncate"
                      title={m.title}
                    >
                      {m.title}
                    </p>
                  ))
                )}
                {matching.length > 3 && (
                  <p className="text-[10px] text-teal-700 dark:text-teal-400 font-medium">
                    +{matching.length - 3} more
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Full Schedule Table */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-3.5 px-5">Title</th>
                <th className="py-3.5 px-4">Time Window</th>
                <th className="py-3.5 px-4">Days / Repeat</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {schedules.map((s) => {
                const isRunning = activeIdSet.has(s.id) && allSchedulesEnabled;
                const overlaps = s.isEnabled ? detectOverlapsForSchedule(s, schedules) : [];
                return (
                  <tr key={s.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="py-3.5 px-5">
                      <p className="font-medium text-slate-900 dark:text-slate-100">{s.title}</p>
                      {overlaps.length > 0 && (
                        <p className="text-xs text-amber-700 dark:text-amber-400 mt-0.5">
                          Overlaps: {overlaps.map((o) => o.scheduleTitle).join(', ')}
                        </p>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {formatTimeRange(s.startMinutes, s.endMinutes, use24HourFormat)}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-400">
                      {formatRepeatSummary(s)}
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      <span
                        className={
                          isRunning
                            ? 'font-semibold text-teal-700 dark:text-teal-400'
                            : s.isEnabled
                            ? 'text-slate-700 dark:text-slate-300'
                            : 'text-slate-400 dark:text-slate-500'
                        }
                      >
                        {isRunning ? 'Active now' : s.isEnabled ? 'Enabled' : 'Paused'}
                      </span>
                    </td>
                    <td className="py-3.5 px-5">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => onToggleSchedule(s)}
                          className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                          aria-label={s.isEnabled ? `Pause ${s.title}` : `Activate ${s.title}`}
                          title={s.isEnabled ? 'Pause' : 'Activate'}
                        >
                          {s.isEnabled ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => onEdit(s)}
                          className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                          aria-label={`Edit ${s.title}`}
                          title="Edit"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDuplicate(s)}
                          className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                          aria-label={`Duplicate ${s.title}`}
                          title="Duplicate"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(s)}
                          className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                          aria-label={`Delete ${s.title}`}
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
