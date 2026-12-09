import React, { useMemo, useState } from 'react';
import { X, AlertTriangle, Check } from 'lucide-react';
import { DAY_LABELS, TITLE_PRESETS, formatIsoDateLocal } from '../data/defaultSchedules';
import { detectOverlapsForSchedule, formatMinutes, isOvernightSchedule } from '../engine/conflictResolver';
import { RepeatType, SilentSchedule } from '../types/scheduler';

interface ScheduleEditorModalProps {
  initialSchedule: SilentSchedule | null;
  allSchedules: SilentSchedule[];
  use24HourFormat: boolean;
  onClose: () => void;
  onSave: (schedule: SilentSchedule) => void;
}

function minutesToTimeInputValue(minutes: number): string {
  const h = String(Math.floor(minutes / 60) % 24).padStart(2, '0');
  const m = String(minutes % 60).padStart(2, '0');
  return `${h}:${m}`;
}

function timeInputValueToMinutes(val: string, fallback: number): number {
  const [hStr, mStr] = val.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return fallback;
  return h * 60 + m;
}

export const ScheduleEditorModal: React.FC<ScheduleEditorModalProps> = ({
  initialSchedule,
  allSchedules,
  use24HourFormat,
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState(initialSchedule?.title ?? 'Meeting');
  const [startMinutes, setStartMinutes] = useState(initialSchedule?.startMinutes ?? 9 * 60);
  const [endMinutes, setEndMinutes] = useState(initialSchedule?.endMinutes ?? 10 * 60);
  const [repeatType, setRepeatType] = useState<RepeatType>(initialSchedule?.repeatType ?? 'CUSTOM');
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>(
    initialSchedule?.daysOfWeek?.length ? initialSchedule.daysOfWeek : [1, 2, 3, 4, 5]
  );
  const [weeklyDay, setWeeklyDay] = useState<number>(initialSchedule?.weeklyDay ?? 1);
  const [specificDate, setSpecificDate] = useState<string>(
    initialSchedule?.specificDate || formatIsoDateLocal(new Date())
  );
  const [isEnabled, setIsEnabled] = useState<boolean>(initialSchedule?.isEnabled ?? true);

  const draftSchedule: SilentSchedule = useMemo(
    () => ({
      id: initialSchedule?.id ?? 'draft-preview',
      title: title.trim() || 'Silent Period',
      startMinutes,
      endMinutes,
      repeatType,
      daysOfWeek,
      weeklyDay,
      specificDate,
      isEnabled,
      createdAt: initialSchedule?.createdAt ?? Date.now(),
      updatedAt: Date.now(),
    }),
    [initialSchedule, title, startMinutes, endMinutes, repeatType, daysOfWeek, weeklyDay, specificDate, isEnabled]
  );

  const overlaps = useMemo(
    () => (isEnabled ? detectOverlapsForSchedule(draftSchedule, allSchedules) : []),
    [draftSchedule, allSchedules, isEnabled]
  );

  const isInvalidSameTime = startMinutes === endMinutes;
  const isOvernight = startMinutes !== endMinutes && isOvernightSchedule({ startMinutes, endMinutes });

  const toggleDay = (iso: number) => {
    setDaysOfWeek((prev) => {
      if (prev.includes(iso)) {
        return prev.length > 1 ? prev.filter((d) => d !== iso) : prev;
      }
      return [...prev, iso].sort((a, b) => a - b);
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isInvalidSameTime) return;
    const finalId = initialSchedule?.id ?? `sched-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    onSave({
      ...draftSchedule,
      id: finalId,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="schedule-editor-title"
    >
      <div className="w-full sm:max-w-xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl">
        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
          <h2 id="schedule-editor-title" className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {initialSchedule ? 'Edit Schedule' : 'Add New Schedule'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Close schedule editor"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* 1. Schedule Title */}
          <div className="space-y-2.5">
            <label htmlFor="schedule-title-input" className="block text-sm font-medium text-slate-800 dark:text-slate-200">
              Schedule Title
            </label>
            <input
              id="schedule-title-input"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., University Classes, Prayer, Meeting"
              className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
              required
            />
            <div className="flex flex-wrap gap-1.5 pt-1">
              {TITLE_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setTitle(preset)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    title === preset
                      ? 'bg-teal-700 text-white dark:bg-teal-500 dark:text-slate-950'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          {/* 2 & 3. Start & End Time Pickers */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="start-time-input" className="block text-sm font-medium text-slate-800 dark:text-slate-200">
                Start Time
              </label>
              <input
                id="start-time-input"
                type="time"
                value={minutesToTimeInputValue(startMinutes)}
                onChange={(e) => setStartMinutes(timeInputValueToMinutes(e.target.value, startMinutes))}
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 font-mono tabular-nums text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                Displays as {formatMinutes(startMinutes, use24HourFormat)}
              </p>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="end-time-input" className="block text-sm font-medium text-slate-800 dark:text-slate-200">
                End Time
              </label>
              <input
                id="end-time-input"
                type="time"
                value={minutesToTimeInputValue(endMinutes)}
                onChange={(e) => setEndMinutes(timeInputValueToMinutes(e.target.value, endMinutes))}
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 font-mono tabular-nums text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                Displays as {formatMinutes(endMinutes, use24HourFormat)}
                {isOvernight && ' · Next day (overnight)'}
              </p>
            </div>
          </div>

          {isInvalidSameTime && (
            <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">
              Start Time and End Time cannot be identical. Choose a different end time.
            </p>
          )}

          {/* 4. Repeat Options */}
          <div className="space-y-3">
            <span className="block text-sm font-medium text-slate-800 dark:text-slate-200">
              Repeat Options
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl">
              {(
                [
                  { id: 'ONCE', label: 'Does not repeat' },
                  { id: 'DAILY', label: 'Every day' },
                  { id: 'WEEKLY', label: 'Every week' },
                  { id: 'CUSTOM', label: 'Custom days' },
                ] as { id: RepeatType; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setRepeatType(opt.id)}
                  className={`min-h-[40px] px-2.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap truncate ${
                    repeatType === opt.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {repeatType === 'ONCE' && (
              <div className="space-y-1.5 pt-1">
                <label htmlFor="specific-date-input" className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Specific Date
                </label>
                <input
                  id="specific-date-input"
                  type="date"
                  value={specificDate}
                  onChange={(e) => setSpecificDate(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
            )}

            {repeatType === 'WEEKLY' && (
              <div className="space-y-2 pt-1">
                <p className="text-xs text-slate-600 dark:text-slate-400">Select weekly day</p>
                <div className="grid grid-cols-7 gap-1.5">
                  {DAY_LABELS.map((d) => (
                    <button
                      key={d.iso}
                      type="button"
                      onClick={() => setWeeklyDay(d.iso)}
                      className={`min-h-[44px] rounded-xl text-xs font-medium transition-colors ${
                        weeklyDay === d.iso
                          ? 'bg-teal-700 text-white dark:bg-teal-500 dark:text-slate-950'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      {d.short}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {repeatType === 'CUSTOM' && (
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-slate-600 dark:text-slate-400">Select active days</p>
                  <div className="flex items-center gap-3 text-xs">
                    <button
                      type="button"
                      onClick={() => setDaysOfWeek([1, 2, 3, 4, 5])}
                      className="text-teal-700 dark:text-teal-400 hover:underline font-medium"
                    >
                      Weekdays
                    </button>
                    <button
                      type="button"
                      onClick={() => setDaysOfWeek([1, 2, 3, 4, 5, 6, 7])}
                      className="text-teal-700 dark:text-teal-400 hover:underline font-medium"
                    >
                      All 7 days
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-7 gap-1.5">
                  {DAY_LABELS.map((d) => {
                    const active = daysOfWeek.includes(d.iso);
                    return (
                      <button
                        key={d.iso}
                        type="button"
                        onClick={() => toggleDay(d.iso)}
                        className={`min-h-[44px] rounded-xl text-xs font-medium transition-colors flex flex-col items-center justify-center gap-0.5 ${
                          active
                            ? 'bg-teal-700 text-white dark:bg-teal-500 dark:text-slate-950'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                      >
                        <span>{d.short}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Overlap Conflict Intelligence Notice */}
          {overlaps.length > 0 && (
            <div className="rounded-xl p-3.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 flex items-start gap-3">
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-1 text-xs text-amber-900 dark:text-amber-200">
                <p className="font-semibold">Smart Conflict Management Active</p>
                <p className="text-amber-800 dark:text-amber-300">
                  {overlaps.map((o) => o.reason).join(' · ')}. Your phone will stay continuously silent across all overlapping windows and restore previous sound only after the last schedule finishes.
                </p>
              </div>
            </div>
          )}

          {/* 5. Enable/Disable Switch */}
          <div className="flex items-center justify-between py-2 border-t border-slate-200 dark:border-slate-800">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">Enable Schedule</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Activate automatic silent mode for this period immediately
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={isEnabled}
              onClick={() => setIsEnabled((v) => !v)}
              className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                isEnabled ? 'bg-teal-700 dark:bg-teal-500' : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow transition-transform ${
                  isEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* 6. Save Schedule Button */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isInvalidSameTime}
              className="min-h-[44px] px-5 py-2 rounded-xl text-sm font-semibold bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 disabled:opacity-50 transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <Check className="w-4 h-4" />
              Save Schedule
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
