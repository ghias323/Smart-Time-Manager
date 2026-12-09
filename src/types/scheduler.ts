export type SoundMode = 'NORMAL' | 'VIBRATE' | 'SILENT';

export type RepeatType = 'ONCE' | 'DAILY' | 'WEEKLY' | 'CUSTOM';

export interface SilentSchedule {
  id: string;
  title: string;
  startMinutes: number; // 0..1439
  endMinutes: number; // 0..1439
  repeatType: RepeatType;
  daysOfWeek: number[]; // 1 (Mon) .. 7 (Sun)
  weeklyDay: number; // 1..7
  specificDate: string; // YYYY-MM-DD
  isEnabled: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface NotificationSettings {
  masterEnabled: boolean;
  onSilentActivated: boolean;
  onSilentDeactivated: boolean;
  onUpcomingReminder: boolean;
  onPermissionSkipped: boolean;
  onExecutionFailure: boolean;
}

export interface PermissionState {
  dndPolicyGranted: boolean;
  exactAlarmGranted: boolean;
  notificationsGranted: boolean;
  batteryOptimizationIgnored: boolean;
  bootReceiverEnabled: boolean;
}

export interface AppSettings {
  allSchedulesEnabled: boolean;
  restorePreviousSoundMode: boolean;
  defaultSoundMode: 'NORMAL' | 'VIBRATE';
  autoRestartRecovery: boolean;
  use24HourFormat: boolean;
  themeMode: 'light' | 'dark';
  notifications: NotificationSettings;
}

export type NotificationEventType =
  | 'ACTIVATED'
  | 'DEACTIVATED'
  | 'UPCOMING'
  | 'SKIPPED_PERMISSION'
  | 'EXECUTION_FAILURE'
  | 'BOOT_RECOVERY';

export interface NotificationEvent {
  id: string;
  type: NotificationEventType;
  title: string;
  message: string;
  timestamp: number;
  scheduleTitle?: string;
}

export interface RuntimeEngineState {
  currentSoundMode: SoundMode;
  savedPreviousMode: 'NORMAL' | 'VIBRATE' | null;
  isAppManagingSilent: boolean;
  lastActiveIds: string[];
  lastSkippedKey: string | null;
  lastUpcomingKey: string | null;
}

export interface NextScheduleOccurrence {
  schedule: SilentSchedule;
  startsAt: Date;
  endsAt: Date;
  minutesUntilStart: number;
}

export interface OverlapPair {
  scheduleId: string;
  scheduleTitle: string;
  reason: string;
}
