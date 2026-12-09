import { DAY_LABELS, formatIsoDateLocal } from '../data/defaultSchedules';
import {
  AppSettings,
  NextScheduleOccurrence,
  NotificationEvent,
  OverlapPair,
  PermissionState,
  RuntimeEngineState,
  SilentSchedule,
  SoundMode,
} from '../types/scheduler';

/**
 * Returns ISO weekday 1 (Monday) .. 7 (Sunday)
 */
export function getIsoDayOfWeek(date: Date): number {
  const jsDay = date.getDay(); // 0=Sun..6=Sat
  return jsDay === 0 ? 7 : jsDay;
}

export function formatMinutes(minutes: number, use24Hour: boolean): string {
  const normalized = ((minutes % 1440) + 1440) % 1440;
  const h24 = Math.floor(normalized / 60);
  const m = normalized % 60;
  const mStr = String(m).padStart(2, '0');
  if (use24Hour) {
    return `${String(h24).padStart(2, '0')}:${mStr}`;
  }
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${String(h12).padStart(2, '0')}:${mStr} ${period}`;
}

export function formatTimeRange(startMinutes: number, endMinutes: number, use24Hour: boolean): string {
  return `${formatMinutes(startMinutes, use24Hour)} – ${formatMinutes(endMinutes, use24Hour)}`;
}

export function formatRepeatSummary(schedule: SilentSchedule): string {
  switch (schedule.repeatType) {
    case 'DAILY':
      return 'Every day';
    case 'WEEKLY': {
      const label = DAY_LABELS.find((d) => d.iso === schedule.weeklyDay)?.full ?? 'Monday';
      return `Every ${label}`;
    }
    case 'ONCE':
      return schedule.specificDate ? `Once · ${schedule.specificDate}` : 'Does not repeat';
    case 'CUSTOM': {
      const sorted = [...schedule.daysOfWeek].sort((a, b) => a - b);
      if (sorted.length === 7) return 'Every day';
      if (sorted.length === 5 && sorted.every((d, i) => d === i + 1)) return 'Mon – Fri';
      if (sorted.length === 6 && sorted.every((d, i) => d === i + 1)) return 'Mon – Sat';
      if (sorted.length === 2 && sorted[0] === 6 && sorted[1] === 7) return 'Weekends';
      if (sorted.length === 0) return 'No days selected';
      return sorted
        .map((d) => DAY_LABELS.find((l) => l.iso === d)?.short ?? '')
        .filter(Boolean)
        .join(', ');
    }
  }
}

export function matchesDateForSchedule(schedule: SilentSchedule, date: Date): boolean {
  const isoDay = getIsoDayOfWeek(date);
  switch (schedule.repeatType) {
    case 'DAILY':
      return true;
    case 'WEEKLY':
      return isoDay === schedule.weeklyDay;
    case 'CUSTOM':
      return schedule.daysOfWeek.includes(isoDay);
    case 'ONCE':
      return schedule.specificDate === formatIsoDateLocal(date);
  }
}

export function isOvernightSchedule(schedule: Pick<SilentSchedule, 'startMinutes' | 'endMinutes'>): boolean {
  return schedule.endMinutes <= schedule.startMinutes;
}

/**
 * Determines whether a schedule is active at a specific Date timestamp.
 * Handles same-day windows AND overnight wrap-around windows (e.g. 11:00 PM - 06:00 AM).
 */
export function isScheduleActiveAt(schedule: SilentSchedule, at: Date): boolean {
  if (!schedule.isEnabled) return false;
  if (schedule.startMinutes === schedule.endMinutes) return false;

  const nowMinutes = at.getHours() * 60 + at.getMinutes();

  if (!isOvernightSchedule(schedule)) {
    return (
      matchesDateForSchedule(schedule, at) &&
      nowMinutes >= schedule.startMinutes &&
      nowMinutes < schedule.endMinutes
    );
  }

  // Overnight window: [startMinutes .. 1440) on Day D, and [0 .. endMinutes) on Day D+1
  if (matchesDateForSchedule(schedule, at) && nowMinutes >= schedule.startMinutes) {
    return true;
  }

  const yesterday = new Date(at.getTime());
  yesterday.setDate(yesterday.getDate() - 1);
  return matchesDateForSchedule(schedule, yesterday) && nowMinutes < schedule.endMinutes;
}

export function getActiveSchedulesAt(
  schedules: SilentSchedule[],
  at: Date,
  masterEnabled: boolean
): SilentSchedule[] {
  if (!masterEnabled) return [];
  return schedules.filter((s) => isScheduleActiveAt(s, at));
}

export function computeNextOccurrence(
  schedules: SilentSchedule[],
  at: Date,
  masterEnabled: boolean
): NextScheduleOccurrence | null {
  if (!masterEnabled) return null;
  const enabled = schedules.filter((s) => s.isEnabled && s.startMinutes !== s.endMinutes);
  if (enabled.length === 0) return null;

  let best: NextScheduleOccurrence | null = null;
  const baseDayStart = new Date(at.getFullYear(), at.getMonth(), at.getDate(), 0, 0, 0, 0);

  for (const schedule of enabled) {
    // Check up to 366 days ahead for ONCE or 8 days ahead for recurring
    const horizonDays = schedule.repeatType === 'ONCE' ? 366 : 8;
    for (let offset = 0; offset < horizonDays; offset++) {
      const candidateDay = new Date(baseDayStart.getTime());
      candidateDay.setDate(candidateDay.getDate() + offset);
      if (!matchesDateForSchedule(schedule, candidateDay)) continue;

      const startsAt = new Date(candidateDay.getTime());
      startsAt.setHours(Math.floor(schedule.startMinutes / 60), schedule.startMinutes % 60, 0, 0);

      if (startsAt.getTime() <= at.getTime()) continue;

      const endsAt = new Date(candidateDay.getTime());
      if (isOvernightSchedule(schedule)) {
        endsAt.setDate(endsAt.getDate() + 1);
      }
      endsAt.setHours(Math.floor(schedule.endMinutes / 60), schedule.endMinutes % 60, 0, 0);

      const minutesUntilStart = Math.max(1, Math.ceil((startsAt.getTime() - at.getTime()) / 60000));
      if (!best || startsAt.getTime() < best.startsAt.getTime()) {
        best = { schedule, startsAt, endsAt, minutesUntilStart };
      }
      break;
    }
  }

  return best;
}

/**
 * Checks whether a candidate schedule overlaps in time & day with any other enabled schedule.
 */
export function detectOverlapsForSchedule(
  candidate: SilentSchedule,
  allSchedules: SilentSchedule[]
): OverlapPair[] {
  if (candidate.startMinutes === candidate.endMinutes) return [];
  const overlaps: OverlapPair[] = [];

  // Sample a canonical 7-day week (Monday..Sunday) for recurring checks
  const baseMonday = new Date(2026, 0, 5, 0, 0, 0, 0); // 2026-01-05 is Monday

  const getIntervalsForWeek = (sched: SilentSchedule): Array<{ start: number; end: number }> => {
    const intervals: Array<{ start: number; end: number }> = [];
    for (let dayOffset = 0; dayOffset < 7; dayOffset++) {
      const dayDate = new Date(baseMonday.getTime());
      dayDate.setDate(baseMonday.getDate() + dayOffset);
      const matches =
        sched.repeatType === 'ONCE'
          ? getIsoDayOfWeek(new Date(`${sched.specificDate}T00:00:00`)) === dayOffset + 1
          : matchesDateForSchedule(sched, dayDate);
      if (!matches) continue;

      const sMin = dayOffset * 1440 + sched.startMinutes;
      const eMin = isOvernightSchedule(sched)
        ? (dayOffset + 1) * 1440 + sched.endMinutes
        : dayOffset * 1440 + sched.endMinutes;
      intervals.push({ start: sMin, end: eMin });
      if (eMin > 7 * 1440) {
        intervals.push({ start: sMin - 7 * 1440, end: eMin - 7 * 1440 });
      }
    }
    return intervals;
  };

  const candidateIntervals = getIntervalsForWeek(candidate);

  for (const other of allSchedules) {
    if (other.id === candidate.id || !other.isEnabled) continue;
    if (candidate.repeatType === 'ONCE' && other.repeatType === 'ONCE') {
      if (candidate.specificDate !== other.specificDate) continue;
    }

    const otherIntervals = getIntervalsForWeek(other);
    let foundOverlap = false;
    for (const a of candidateIntervals) {
      for (const b of otherIntervals) {
        if (Math.max(a.start, b.start) < Math.min(a.end, b.end)) {
          foundOverlap = true;
          break;
        }
      }
      if (foundOverlap) break;
    }

    if (foundOverlap) {
      overlaps.push({
        scheduleId: other.id,
        scheduleTitle: other.title,
        reason: `Overlaps with ${other.title} (${formatRepeatSummary(other)})`,
      });
    }
  }

  return overlaps;
}

export interface EvaluationResult {
  nextRuntime: RuntimeEngineState;
  activeSchedules: SilentSchedule[];
  nextOccurrence: NextScheduleOccurrence | null;
  emittedEvents: NotificationEvent[];
}

/**
 * Pure state-transition engine matching the Android BroadcastReceiver + ScheduleConflictResolver.
 * Guarantees:
 * 1. Captures previous sound mode ONLY on 0 -> >0 transition.
 * 2. Keeps phone silent if one schedule ends while another overlapping schedule remains active.
 * 3. Restores previous sound mode ONLY when activeSchedules drops to 0.
 * 4. Refuses to alter sound mode if DND Policy Access is missing, emitting a permission-skipped alert.
 */
export function evaluateSchedulerTick(
  schedules: SilentSchedule[],
  settings: AppSettings,
  permissions: PermissionState,
  runtime: RuntimeEngineState,
  now: Date
): EvaluationResult {
  const activeSchedules = getActiveSchedulesAt(schedules, now, settings.allSchedulesEnabled);
  const nextOccurrence = computeNextOccurrence(schedules, now, settings.allSchedulesEnabled);
  const emittedEvents: NotificationEvent[] = [];
  const nextRuntime: RuntimeEngineState = { ...runtime };
  const use24 = settings.use24HourFormat;
  const ts = now.getTime();

  const canNotify = (enabledFlag: boolean) =>
    settings.notifications.masterEnabled && enabledFlag && permissions.notificationsGranted;

  if (activeSchedules.length > 0) {
    const activeIds = activeSchedules.map((s) => s.id).sort();
    const activeKey = activeIds.join(',');

    if (!permissions.dndPolicyGranted) {
      if (runtime.lastSkippedKey !== activeKey) {
        nextRuntime.lastSkippedKey = activeKey;
        if (canNotify(settings.notifications.onPermissionSkipped)) {
          emittedEvents.push({
            id: `evt-${ts}-skip`,
            type: 'SKIPPED_PERMISSION',
            title: 'Schedule skipped — DND access required',
            message: `${activeSchedules.map((s) => s.title).join(', ')} could not silence the device because Do Not Disturb Policy Access is not granted.`,
            timestamp: ts,
            scheduleTitle: activeSchedules[0].title,
          });
        }
      }
      nextRuntime.lastActiveIds = activeIds;
      return { nextRuntime, activeSchedules, nextOccurrence, emittedEvents };
    }

    nextRuntime.lastSkippedKey = null;

    if (!runtime.isAppManagingSilent) {
      // Transition: 0 -> >0 active schedules
      const capturedPrevious: 'NORMAL' | 'VIBRATE' =
        runtime.currentSoundMode === 'SILENT'
          ? settings.defaultSoundMode
          : runtime.currentSoundMode;

      nextRuntime.savedPreviousMode = capturedPrevious;
      nextRuntime.isAppManagingSilent = true;
      nextRuntime.currentSoundMode = 'SILENT';

      if (canNotify(settings.notifications.onSilentActivated)) {
        const primary = activeSchedules[0];
        const extraCount = activeSchedules.length - 1;
        const label = extraCount > 0 ? `${primary.title} (+${extraCount} overlapping)` : primary.title;
        emittedEvents.push({
          id: `evt-${ts}-act`,
          type: 'ACTIVATED',
          title: `Silent Mode activated · ${label}`,
          message: `Previous sound mode (${formatSoundModeLabel(capturedPrevious)}) saved for restoration after ${formatTimeRange(primary.startMinutes, primary.endMinutes, use24)}.`,
          timestamp: ts,
          scheduleTitle: primary.title,
        });
      }
    } else {
      // Already silent via active schedule(s): stay silent!
      nextRuntime.currentSoundMode = 'SILENT';
    }

    nextRuntime.lastActiveIds = activeIds;
  } else {
    nextRuntime.lastSkippedKey = null;
    if (runtime.isAppManagingSilent) {
      // Transition: >0 -> 0 active schedules. Now safe to restore!
      const targetMode: SoundMode = settings.restorePreviousSoundMode
        ? (runtime.savedPreviousMode ?? settings.defaultSoundMode)
        : settings.defaultSoundMode;

      nextRuntime.currentSoundMode = targetMode;
      nextRuntime.isAppManagingSilent = false;
      nextRuntime.savedPreviousMode = null;
      nextRuntime.lastActiveIds = [];

      if (canNotify(settings.notifications.onSilentDeactivated)) {
        emittedEvents.push({
          id: `evt-${ts}-deact`,
          type: 'DEACTIVATED',
          title: `Silent Mode ended · Restored ${formatSoundModeLabel(targetMode)}`,
          message: settings.restorePreviousSoundMode
            ? `All scheduled silent periods ended. Previous ${formatSoundModeLabel(targetMode)} mode restored.`
            : `All scheduled silent periods ended. Default ${formatSoundModeLabel(targetMode)} mode applied.`,
          timestamp: ts,
        });
      }
    } else {
      nextRuntime.lastActiveIds = [];
    }
  }

  // Upcoming 15-minute reminder check
  if (nextOccurrence && nextOccurrence.minutesUntilStart <= 15) {
    const upKey = `${nextOccurrence.schedule.id}:${nextOccurrence.startsAt.getTime()}`;
    if (nextRuntime.lastUpcomingKey !== upKey) {
      nextRuntime.lastUpcomingKey = upKey;
      if (canNotify(settings.notifications.onUpcomingReminder)) {
        emittedEvents.push({
          id: `evt-${ts}-up`,
          type: 'UPCOMING',
          title: `Upcoming silent period in ${nextOccurrence.minutesUntilStart}m`,
          message: `${nextOccurrence.schedule.title} begins at ${formatMinutes(nextOccurrence.schedule.startMinutes, use24)}.`,
          timestamp: ts,
          scheduleTitle: nextOccurrence.schedule.title,
        });
      }
    }
  }

  return { nextRuntime, activeSchedules, nextOccurrence, emittedEvents };
}

export function formatSoundModeLabel(mode: SoundMode): string {
  switch (mode) {
    case 'NORMAL':
      return 'Normal';
    case 'VIBRATE':
      return 'Vibrate';
    case 'SILENT':
      return 'Silent';
  }
}

export function formatDurationUntil(minutes: number): string {
  if (minutes < 60) return `in ${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h >= 24) {
    const d = Math.floor(h / 24);
    const remH = h % 24;
    return remH > 0 ? `in ${d}d ${remH}h` : `in ${d}d`;
  }
  return m > 0 ? `in ${h}h ${m}m` : `in ${h}h`;
}
