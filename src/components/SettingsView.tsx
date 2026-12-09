import React, { useState } from 'react';
import { CheckCircle2, ShieldAlert, Smartphone } from 'lucide-react';
import { AppSettings, PermissionState } from '../types/scheduler';

interface SettingsViewProps {
  settings: AppSettings;
  permissions: PermissionState;
  onUpdateSettings: (updater: (prev: AppSettings) => AppSettings) => void;
  onUpdatePermissions: (updater: (prev: PermissionState) => PermissionState) => void;
  onSimulateFailure: () => void;
}

const OEM_GUIDES = [
  {
    id: 'pixel',
    label: 'Pixel / Stock',
    steps: [
      'Open App Info -> App battery usage.',
      'Select Unrestricted so AlarmManager wakes reliably during Doze mode.',
      'Confirm Alarms & Reminders permission is Allowed.',
    ],
  },
  {
    id: 'samsung',
    label: 'Samsung OneUI',
    steps: [
      'Open Settings -> Battery -> Background usage limits.',
      'Add Smart Silent Mode to Never auto sleeping apps.',
      'Set Battery optimization to Unrestricted inside App Info.',
    ],
  },
  {
    id: 'xiaomi',
    label: 'Xiaomi HyperOS / MIUI',
    steps: [
      'Open App Info -> Battery saver -> select No restrictions.',
      'Enable Autostart so BootCompletedReceiver restores alarms after reboot.',
      'Lock the app in Recent Apps if schedules are delayed.',
    ],
  },
  {
    id: 'oneplus',
    label: 'OnePlus / Oppo',
    steps: [
      'Open App Info -> Battery usage -> enable Allow background activity.',
      'Enable Allow auto launch so schedules recover automatically after restart.',
    ],
  },
] as const;

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  permissions,
  onUpdateSettings,
  onUpdatePermissions,
  onSimulateFailure,
}) => {
  const [selectedOem, setSelectedOem] = useState<(typeof OEM_GUIDES)[number]['id']>('pixel');

  const activeOem = OEM_GUIDES.find((g) => g.id === selectedOem) ?? OEM_GUIDES[0];

  const ToggleSwitch = ({
    checked,
    onChange,
    label,
  }: {
    checked: boolean;
    onChange: (next: boolean) => void;
    label: string;
  }) => (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
        checked ? 'bg-teal-700 dark:bg-teal-500' : 'bg-slate-300 dark:bg-slate-700'
      }`}
    >
      <span
        className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
          Settings &amp; Android Permissions
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Configure system permissions, sound restoration rules, notifications, and background reliability.
        </p>
      </div>

      {/* Android Permissions Status */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Required Android Permissions
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Android prohibits apps from modifying Silent Mode or Do Not Disturb without explicit user-granted system access. Toggle these switches to simulate granted vs missing permissions.
          </p>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {[
            {
              key: 'dndPolicyGranted' as const,
              title: 'Do Not Disturb Policy Access (ACCESS_NOTIFICATION_POLICY)',
              desc: 'Mandatory on Android 6.0+ to call AudioManager.setRingerMode(SILENT) and NotificationManager.setInterruptionFilter(). Without this, schedules are safely skipped and logged.',
            },
            {
              key: 'exactAlarmGranted' as const,
              title: 'Exact Alarms & Reminders (SCHEDULE_EXACT_ALARM)',
              desc: 'Required on Android 12+ so AlarmManager.setExactAndAllowWhileIdle triggers at the exact scheduled minute even when the screen is off.',
            },
            {
              key: 'notificationsGranted' as const,
              title: 'Post Notifications (POST_NOTIFICATIONS)',
              desc: 'Required on Android 13+ to display activation, restoration, upcoming reminder, and permission warning notifications.',
            },
            {
              key: 'batteryOptimizationIgnored' as const,
              title: 'Unrestricted Background Battery Usage',
              desc: 'Exempts alarm receivers from aggressive OEM sleep killers so schedules run reliably when the app is closed.',
            },
          ].map((perm) => {
            const granted = permissions[perm.key];
            return (
              <div key={perm.key} className="py-4 first:pt-1 last:pb-1 flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    {granted ? (
                      <CheckCircle2 className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                    ) : (
                      <ShieldAlert className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                    )}
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      {perm.title}
                    </p>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed pl-6">
                    {perm.desc}
                  </p>
                </div>
                <ToggleSwitch
                  checked={granted}
                  label={perm.title}
                  onChange={(next) =>
                    onUpdatePermissions((prev) => ({ ...prev, [perm.key]: next }))
                  }
                />
              </div>
            );
          })}
        </div>
      </section>

      {/* Sound Mode & General Behavior */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Sound &amp; Scheduling Preferences
        </h2>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          <div className="py-3.5 first:pt-0 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                Enable All Schedules
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Master switch to pause or resume all scheduled silent periods
              </p>
            </div>
            <ToggleSwitch
              checked={settings.allSchedulesEnabled}
              label="Enable all schedules"
              onChange={(next) =>
                onUpdateSettings((prev) => ({ ...prev, allSchedulesEnabled: next }))
              }
            />
          </div>

          <div className="py-3.5 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                Restore Previous Sound Mode
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Captures Normal or Vibrate before silencing and restores it only after all active schedules end
              </p>
            </div>
            <ToggleSwitch
              checked={settings.restorePreviousSoundMode}
              label="Restore previous sound mode"
              onChange={(next) =>
                onUpdateSettings((prev) => ({ ...prev, restorePreviousSoundMode: next }))
              }
            />
          </div>

          <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                Default Sound Mode Preference
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Used when previous sound restoration is disabled or unavailable
              </p>
            </div>
            <div className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800 self-start sm:self-auto">
              {(['NORMAL', 'VIBRATE'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() =>
                    onUpdateSettings((prev) => ({ ...prev, defaultSoundMode: mode }))
                  }
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    settings.defaultSoundMode === mode
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {mode === 'NORMAL' ? 'Normal' : 'Vibrate'}
                </button>
              ))}
            </div>
          </div>

          <div className="py-3.5 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                Automatic Restart Recovery
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Re-evaluates active schedules and reschedules AlarmManager via BootCompletedReceiver after reboot
              </p>
            </div>
            <ToggleSwitch
              checked={settings.autoRestartRecovery}
              label="Automatic restart recovery"
              onChange={(next) =>
                onUpdateSettings((prev) => ({ ...prev, autoRestartRecovery: next }))
              }
            />
          </div>

          <div className="py-3.5 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                24-Hour Time Format
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Switch between 12-hour AM/PM and 24-hour clock display
              </p>
            </div>
            <ToggleSwitch
              checked={settings.use24HourFormat}
              label="Use 24-hour time format"
              onChange={(next) =>
                onUpdateSettings((prev) => ({ ...prev, use24HourFormat: next }))
              }
            />
          </div>

          <div className="py-3.5 last:pb-0 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                Dark Theme
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Applies dark surface contrast across both the dashboard and mobile preview
              </p>
            </div>
            <ToggleSwitch
              checked={settings.themeMode === 'dark'}
              label="Dark theme"
              onChange={(next) =>
                onUpdateSettings((prev) => ({ ...prev, themeMode: next ? 'dark' : 'light' }))
              }
            />
          </div>
        </div>
      </section>

      {/* Notification Settings */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Notifications &amp; Reminders
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Choose which schedule transitions and system alerts appear in Android notifications
            </p>
          </div>
          <ToggleSwitch
            checked={settings.notifications.masterEnabled}
            label="Master notifications toggle"
            onChange={(next) =>
              onUpdateSettings((prev) => ({
                ...prev,
                notifications: { ...prev.notifications, masterEnabled: next },
              }))
            }
          />
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {(
            [
              { key: 'onSilentActivated', label: 'Silent Mode Activated', desc: 'Alert when a scheduled window silences the phone' },
              { key: 'onSilentDeactivated', label: 'Silent Mode Deactivated', desc: 'Alert when all active windows finish and sound is restored' },
              { key: 'onUpcomingReminder', label: 'Upcoming Scheduled Period', desc: 'Reminder 15 minutes before the next silent window starts' },
              { key: 'onPermissionSkipped', label: 'Schedule Skipped (Permission Missing)', desc: 'Warn immediately if DND access was revoked' },
              { key: 'onExecutionFailure', label: 'Schedule Execution Failure', desc: 'Notify if the system rejects a ringer mode change' },
            ] as const
          ).map((item) => (
            <div key={item.key} className="py-3 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{item.label}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{item.desc}</p>
              </div>
              <ToggleSwitch
                checked={settings.notifications[item.key]}
                label={item.label}
                onChange={(next) =>
                  onUpdateSettings((prev) => ({
                    ...prev,
                    notifications: { ...prev.notifications, [item.key]: next },
                  }))
                }
              />
            </div>
          ))}
        </div>

        <div className="pt-2">
          <button
            type="button"
            onClick={onSimulateFailure}
            className="min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-medium bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors"
          >
            Test Execution Failure Notification
          </button>
        </div>
      </section>

      {/* Battery Optimization Guidance */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <Smartphone className="w-5 h-5 text-teal-700 dark:text-teal-400" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Manufacturer Battery Optimization Guidance
          </h2>
        </div>

        <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
          {OEM_GUIDES.map((guide) => (
            <button
              key={guide.id}
              type="button"
              onClick={() => setSelectedOem(guide.id)}
              className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                selectedOem === guide.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {guide.label}
            </button>
          ))}
        </div>

        <ol className="space-y-2 text-sm text-slate-700 dark:text-slate-300 list-decimal pl-5">
          {activeOem.steps.map((step, idx) => (
            <li key={idx}>{step}</li>
          ))}
        </ol>
      </section>
    </div>
  );
};
