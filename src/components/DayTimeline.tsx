import React, { useMemo } from 'react';
import {
  formatMinutes,
  isOvernightSchedule,
  matchesDateForSchedule,
} from '../engine/conflictResolver';
import { SilentSchedule } from '../types/scheduler';

interface DayTimelineProps {
  schedules: SilentSchedule[];
  currentTime: Date;
  masterEnabled: boolean;
  use24HourFormat: boolean;
  onScrubMinute: (minuteOfDay: number) => void;
}

interface Segment {
  schedule: SilentSchedule;
  startMin: number;
  endMin: number;
  isCarryover: boolean;
}

export const DayTimeline: React.FC<DayTimelineProps> = ({
  schedules,
  currentTime,
  masterEnabled,
  use24HourFormat,
  onScrubMinute,
}) => {
  const nowMinutes = currentTime.getHours() * 60 + currentTime.getMinutes();

  const segments = useMemo(() => {
    if (!masterEnabled) return [];
    const yesterday = new Date(currentTime.getTime());
    yesterday.setDate(yesterday.getDate() - 1);

    const list: Segment[] = [];
    for (const s of schedules) {
      if (!s.isEnabled || s.startMinutes === s.endMinutes) continue;

      if (!isOvernightSchedule(s)) {
        if (matchesDateForSchedule(s, currentTime)) {
          list.push({ schedule: s, startMin: s.startMinutes, endMin: s.endMinutes, isCarryover: false });
        }
      } else {
        // Carryover from yesterday [0 .. endMinutes)
        if (matchesDateForSchedule(s, yesterday)) {
          list.push({ schedule: s, startMin: 0, endMin: s.endMinutes, isCarryover: true });
        }
        // Starts tonight [startMinutes .. 1440)
        if (matchesDateForSchedule(s, currentTime)) {
          list.push({ schedule: s, startMin: s.startMinutes, endMin: 1440, isCarryover: false });
        }
      }
    }
    return list;
  }, [schedules, currentTime, masterEnabled]);

  // Compute merged silent intervals and overlap regions (depth >= 2)
  const { mergedIntervals, overlapIntervals } = useMemo(() => {
    const counts = new Int16Array(1440);
    for (const seg of segments) {
      const s = Math.max(0, Math.min(1440, seg.startMin));
      const e = Math.max(0, Math.min(1440, seg.endMin));
      for (let m = s; m < e; m++) {
        counts[m]++;
      }
    }

    const extractRanges = (minCount: number) => {
      const ranges: Array<{ start: number; end: number }> = [];
      let activeStart: number | null = null;
      for (let m = 0; m < 1440; m++) {
        if (counts[m] >= minCount && activeStart === null) {
          activeStart = m;
        } else if (counts[m] < minCount && activeStart !== null) {
          ranges.push({ start: activeStart, end: m });
          activeStart = null;
        }
      }
      if (activeStart !== null) {
        ranges.push({ start: activeStart, end: 1440 });
      }
      return ranges;
    };

    return {
      mergedIntervals: extractRanges(1),
      overlapIntervals: extractRanges(2),
    };
  }, [segments]);

  const handleTrackClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const minute = Math.round((ratio * 1439) / 15) * 15;
    onScrubMinute(Math.min(1439, Math.max(0, minute)));
  };

  const hourMarks = [0, 4, 8, 12, 16, 20, 24];

  return (
    <section
      aria-label="24-hour conflict timeline"
      className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            24-Hour Conflict &amp; Overlap Timeline
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Click anywhere on the bar to test sound transitions across the day
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-teal-600 dark:bg-teal-400" />
            Silent active
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-amber-500" />
            Overlapping schedules
          </span>
        </div>
      </div>

      {/* Merged Continuous Silent Track */}
      <div className="space-y-1.5">
        <div
          onClick={handleTrackClick}
          role="slider"
          aria-label="Simulate time of day"
          aria-valuemin={0}
          aria-valuemax={1439}
          aria-valuenow={nowMinutes}
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') onScrubMinute((nowMinutes + 15) % 1440);
            if (e.key === 'ArrowLeft') onScrubMinute((nowMinutes - 15 + 1440) % 1440);
          }}
          className="relative h-9 rounded-xl bg-slate-100 dark:bg-slate-800 cursor-pointer overflow-hidden border border-slate-200/80 dark:border-slate-700/80"
        >
          {mergedIntervals.map((range, idx) => (
            <div
              key={`merged-${idx}`}
              style={{
                left: `${(range.start / 1440) * 100}%`,
                width: `${((range.end - range.start) / 1440) * 100}%`,
              }}
              title={`Continuous Silent: ${formatMinutes(range.start, use24HourFormat)} – ${formatMinutes(range.end % 1440, use24HourFormat)}`}
              className="absolute inset-y-0 bg-teal-600/85 dark:bg-teal-500/80"
            />
          ))}

          {overlapIntervals.map((range, idx) => (
            <div
              key={`overlap-${idx}`}
              style={{
                left: `${(range.start / 1440) * 100}%`,
                width: `${((range.end - range.start) / 1440) * 100}%`,
              }}
              title={`Overlapping schedules merged: ${formatMinutes(range.start, use24HourFormat)} – ${formatMinutes(range.end % 1440, use24HourFormat)}`}
              className="absolute inset-y-0 bg-amber-500/90"
            />
          ))}

          {/* Current / Simulated Time Cursor */}
          <div
            style={{ left: `${(nowMinutes / 1440) * 100}%` }}
            className="absolute inset-y-0 w-0.5 bg-slate-950 dark:bg-white z-10 pointer-events-none"
          />
        </div>

        {/* Hour Axis */}
        <div className="relative h-4 text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
          {hourMarks.map((hr) => (
            <span
              key={hr}
              style={{
                left: `${(hr / 24) * 100}%`,
                transform:
                  hr === 0 ? 'translateX(0%)' : hr === 24 ? 'translateX(-100%)' : 'translateX(-50%)',
              }}
              className="absolute top-0 whitespace-nowrap"
            >
              {hr === 24
                ? use24HourFormat
                  ? '24:00'
                  : '12 AM'
                : formatMinutes(hr * 60, use24HourFormat).replace(':00 ', ' ').replace(':00', '')}
            </span>
          ))}
        </div>
      </div>

      {/* Individual Schedule Lanes */}
      {segments.length > 0 ? (
        <div className="space-y-1.5 pt-1 border-t border-slate-100 dark:border-slate-800">
          {segments.map((seg, idx) => (
            <div key={`${seg.schedule.id}-${idx}`} className="flex items-center gap-3 text-xs">
              <span className="w-32 shrink-0 truncate text-slate-700 dark:text-slate-300 font-medium">
                {seg.schedule.title}
              </span>
              <div className="relative flex-1 h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  style={{
                    left: `${(seg.startMin / 1440) * 100}%`,
                    width: `${((seg.endMin - seg.startMin) / 1440) * 100}%`,
                  }}
                  className="absolute inset-y-0 rounded-full bg-slate-500 dark:bg-slate-400"
                />
              </div>
              <span className="w-28 shrink-0 text-right font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400">
                {formatMinutes(seg.startMin, use24HourFormat)}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-xs text-slate-500 dark:text-slate-400 pt-1">
          {masterEnabled
            ? 'No enabled schedules fall on this day of the week.'
            : 'All schedules are paused via the master switch.'}
        </p>
      )}
    </section>
  );
};
