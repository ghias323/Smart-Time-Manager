import { AppSettings, PermissionState, RuntimeEngineState, SilentSchedule } from '../types/scheduler';

export const TITLE_PRESETS = [
  'Meeting',
  'Class',
  'Lecture',
  'Prayer',
  'Study Time',
  'Sleeping Time',
  'Office Hours',
  'Examination',
] as const;

export const DAY_LABELS: { iso: number; short: string; full: string }[] = [
  { iso: 1, short: 'Mon', full: 'Monday' },
  { iso: 2, short: 'Tue', full: 'Tuesday' },
  { iso: 3, short: 'Wed', full: 'Wednesday' },
  { iso: 4, short: 'Thu', full: 'Thursday' },
  { iso: 5, short: 'Fri', full: 'Friday' },
  { iso: 6, short: 'Sat', full: 'Saturday' },
  { iso: 7, short: 'Sun', full: 'Sunday' },
];

export function formatIsoDateLocal(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createDefaultSchedules(now = new Date()): SilentSchedule[] {
  const todayStr = formatIsoDateLocal(now);
  const ts = now.getTime();
  return [
    {
      id: 'sched-university-classes',
      title: 'University Classes',
      startMinutes: 8 * 60, // 08:00 AM
      endMinutes: 14 * 60, // 02:00 PM
      repeatType: 'CUSTOM',
      daysOfWeek: [1, 2, 3, 4, 5], // Mon-Fri
      weeklyDay: 1,
      specificDate: todayStr,
      isEnabled: true,
      createdAt: ts - 50000,
      updatedAt: ts - 50000,
    },
    {
      id: 'sched-meeting',
      title: 'Meeting',
      startMinutes: 15 * 60, // 03:00 PM
      endMinutes: 16 * 60, // 04:00 PM
      repeatType: 'WEEKLY',
      daysOfWeek: [1],
      weeklyDay: 1, // Monday
      specificDate: todayStr,
      isEnabled: true,
      createdAt: ts - 40000,
      updatedAt: ts - 40000,
    },
    {
      id: 'sched-study-time',
      title: 'Study Time',
      startMinutes: 18 * 60, // 06:00 PM
      endMinutes: 20 * 60, // 08:00 PM
      repeatType: 'CUSTOM',
      daysOfWeek: [1, 2, 3, 4, 5, 6], // Mon-Sat
      weeklyDay: 1,
      specificDate: todayStr,
      isEnabled: true,
      createdAt: ts - 30000,
      updatedAt: ts - 30000,
    },
    {
      id: 'sched-sleeping-time',
      title: 'Sleeping Time',
      startMinutes: 23 * 60, // 11:00 PM
      endMinutes: 6 * 60, // 06:00 AM (overnight)
      repeatType: 'DAILY',
      daysOfWeek: [1, 2, 3, 4, 5, 6, 7],
      weeklyDay: 1,
      specificDate: todayStr,
      isEnabled: true,
      createdAt: ts - 20000,
      updatedAt: ts - 20000,
    },
    {
      id: 'sched-examination',
      title: 'Examination',
      startMinutes: 9 * 60, // 09:00 AM
      endMinutes: 12 * 60, // 12:00 PM
      repeatType: 'WEEKLY',
      daysOfWeek: [7],
      weeklyDay: 7, // Sunday
      specificDate: todayStr,
      isEnabled: true,
      createdAt: ts - 10000,
      updatedAt: ts - 10000,
    },
  ];
}

export const DEFAULT_APP_SETTINGS: AppSettings = {
  allSchedulesEnabled: true,
  restorePreviousSoundMode: true,
  defaultSoundMode: 'NORMAL',
  autoRestartRecovery: true,
  use24HourFormat: false,
  themeMode: 'light',
  notifications: {
    masterEnabled: true,
    onSilentActivated: true,
    onSilentDeactivated: true,
    onUpcomingReminder: true,
    onPermissionSkipped: true,
    onExecutionFailure: true,
  },
};

export const DEFAULT_PERMISSIONS: PermissionState = {
  dndPolicyGranted: true,
  exactAlarmGranted: true,
  notificationsGranted: true,
  batteryOptimizationIgnored: true,
  bootReceiverEnabled: true,
};

export const DEFAULT_RUNTIME_STATE: RuntimeEngineState = {
  currentSoundMode: 'NORMAL',
  savedPreviousMode: null,
  isAppManagingSilent: false,
  lastActiveIds: [],
  lastSkippedKey: null,
  lastUpcomingKey: null,
};
