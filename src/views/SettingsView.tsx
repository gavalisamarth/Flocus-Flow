import React, { useRef, useState } from 'react';
import {
  Bell,
  Download,
  LogOut,
  Moon,
  RotateCcw,
  Sun,
  Upload,
} from 'lucide-react';
import { exportDatabaseSnapshot, importDatabaseSnapshot } from '../lib/db';
import { requestNotificationPermission } from '../lib/native';
import type { GoalCalibration, SessionRecord, UserProfile } from '../types/models';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';

interface SettingsViewProps {
  session: SessionRecord;
  profile: UserProfile;
  calibrations: GoalCalibration[];
  onUpdateProfile: (patch: Partial<UserProfile>) => Promise<void>;
  onTestNudge: () => void;
  onRerunOnboarding: () => void;
  onSignOut: () => Promise<void>;
  onResetAllData: () => Promise<void>;
  onNotify: (msg: string, tone?: 'default' | 'success' | 'warning' | 'danger') => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  session,
  profile,
  calibrations,
  onUpdateProfile,
  onTestNudge,
  onRerunOnboarding,
  onSignOut,
  onResetAllData,
  onNotify,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleExport = async () => {
    try {
      const json = await exportDatabaseSnapshot();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `focusflow-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      onNotify('Backup exported.', 'success');
    } catch {
      onNotify('Export failed.', 'danger');
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      await importDatabaseSnapshot(text);
      onNotify('Backup imported.', 'success');
    } catch {
      onNotify('Invalid backup file.', 'danger');
    } finally {
      e.target.value = '';
    }
  };

  const toggleNotifications = async () => {
    const next = !profile.notificationsEnabled;
    if (next) {
      await requestNotificationPermission();
    }
    await onUpdateProfile({ notificationsEnabled: next });
  };

  return (
    <div className="space-y-5">
      {/* Profile & Account */}
      <section className="space-y-2">
        <h2 className="px-0.5 text-xs font-semibold text-secondary">Account &amp; Profile</h2>
        <div className="divide-y divide-subtle rounded-lg border border-subtle bg-surface">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
            <div>
              <div className="text-sm font-medium text-primary">{session.displayName}</div>
              <div className="text-xs text-muted">
                {session.email} · {session.provider === 'google' ? 'Google' : 'Local Account'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => void onSignOut()}
              className="inline-flex items-center gap-1.5 rounded-md border border-subtle px-2.5 py-1.5 text-xs text-secondary hover:text-primary"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
          <div className="flex flex-col gap-1.5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <label className="text-xs text-secondary">Current role / study track</label>
            <input
              value={profile.currentRole}
              onChange={(e) => void onUpdateProfile({ currentRole: e.target.value })}
              placeholder="e.g., B.Tech Instrumentation Engineering"
              className="rounded-md border px-2.5 py-1.5 text-xs sm:w-72"
            />
          </div>
          <div className="flex items-center justify-between px-4 py-3">
            <span className="text-xs text-secondary">Onboarding setup wizard</span>
            <button
              type="button"
              onClick={onRerunOnboarding}
              className="rounded-md border border-subtle px-2.5 py-1 text-xs font-medium text-primary hover:bg-surface-hover"
            >
              Re-open Wizard
            </button>
          </div>
        </div>
      </section>

      {/* Appearance */}
      <section className="space-y-2">
        <h2 className="px-0.5 text-xs font-semibold text-secondary">Appearance</h2>
        <div className="flex items-center justify-between rounded-lg border border-subtle bg-surface px-4 py-3">
          <span className="text-xs text-primary">Theme</span>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => void onUpdateProfile({ theme: 'dark' })}
              className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium ${
                profile.theme === 'dark'
                  ? 'border-accent bg-accent/15 text-accent'
                  : 'border-subtle text-secondary'
              }`}
            >
              <Moon className="h-3.5 w-3.5" />
              Dark
            </button>
            <button
              type="button"
              onClick={() => void onUpdateProfile({ theme: 'light' })}
              className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium ${
                profile.theme === 'light'
                  ? 'border-accent bg-accent/15 text-accent'
                  : 'border-subtle text-secondary'
              }`}
            >
              <Sun className="h-3.5 w-3.5" />
              Light
            </button>
          </div>
        </div>
      </section>

      {/* Routine & Notifications */}
      <section className="space-y-2">
        <h2 className="px-0.5 text-xs font-semibold text-secondary">Routine &amp; Notifications</h2>
        <div className="divide-y divide-subtle rounded-lg border border-subtle bg-surface">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
            <span className="text-xs text-primary">Quiet hours</span>
            <div className="flex items-center gap-1.5 font-mono text-xs">
              <input
                type="time"
                value={profile.quietHours.start}
                onChange={(e) =>
                  void onUpdateProfile({
                    quietHours: { ...profile.quietHours, start: e.target.value },
                  })
                }
                className="rounded border px-2 py-1"
              />
              <span className="text-muted">–</span>
              <input
                type="time"
                value={profile.quietHours.end}
                onChange={(e) =>
                  void onUpdateProfile({
                    quietHours: { ...profile.quietHours, end: e.target.value },
                  })
                }
                className="rounded border px-2 py-1"
              />
            </div>
          </div>

          <div className="flex items-center justify-between px-4 py-3">
            <span className="text-xs text-primary">Evening Pre-Flight prompt time</span>
            <input
              type="time"
              value={profile.preflightTime}
              onChange={(e) => void onUpdateProfile({ preflightTime: e.target.value })}
              className="rounded border px-2 py-1 font-mono text-xs"
            />
          </div>

          <div className="flex items-center justify-between gap-3 px-4 py-3">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-medium text-primary">
                <Bell className="h-3.5 w-3.5 text-muted" />
                Hourly focus nudges
              </div>
              <div className="text-[11px] text-muted">
                Suppressed in quiet hours, during active timers, or within 20m of completing a task.
              </div>
            </div>
            <button
              type="button"
              onClick={() => void toggleNotifications()}
              className={`shrink-0 rounded-md border px-3 py-1 text-xs font-medium ${
                profile.notificationsEnabled
                  ? 'border-success/50 bg-success/10 text-success'
                  : 'border-subtle text-secondary'
              }`}
            >
              {profile.notificationsEnabled ? 'On' : 'Off'}
            </button>
          </div>

          <div className="flex items-center justify-end gap-2 px-4 py-2.5">
            <button
              type="button"
              onClick={onTestNudge}
              className="rounded-md border border-subtle px-2.5 py-1 text-xs text-secondary hover:text-primary"
            >
              Send Test Nudge
            </button>
          </div>
        </div>
      </section>

      {/* Weekly Estimation Calibration */}
      <section className="space-y-2">
        <h2 className="px-0.5 text-xs font-semibold text-secondary">
          Calibration (3-Week Weighted Average)
        </h2>
        <div className="rounded-lg border border-subtle bg-surface p-4">
          {calibrations.length === 0 ? (
            <p className="text-xs text-muted">
              Complete timed tasks to calibrate your estimates per goal.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {calibrations.map((c) => (
                <div key={c.goalId} className="rounded-md border border-subtle bg-canvas p-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex min-w-0 items-center gap-1.5 font-medium text-primary">
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: c.color }}
                      />
                      <span className="truncate">{c.goalTitle}</span>
                    </span>
                    <span className="font-mono font-semibold text-accent tabular">
                      {c.ratio.toFixed(2)}×
                    </span>
                  </div>
                  <div className="mt-1 font-mono text-[10px] text-muted tabular">
                    Avg est {c.avgEstimatedMin}m → act {c.avgActualMin}m ({c.sampleCount} tasks)
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Data Backup / Import / Reset */}
      <section className="space-y-2">
        <h2 className="px-0.5 text-xs font-semibold text-secondary">Local Data</h2>
        <div className="flex flex-wrap gap-2 rounded-lg border border-subtle bg-surface p-4">
          <input
            ref={fileRef}
            type="file"
            accept=".json"
            onChange={(e) => void handleImport(e)}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => void handleExport()}
            className="inline-flex items-center gap-1.5 rounded-md border border-subtle px-3 py-1.5 text-xs font-medium text-primary hover:bg-surface-hover"
          >
            <Download className="h-3.5 w-3.5" />
            Export JSON
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-md border border-subtle px-3 py-1.5 text-xs font-medium text-primary hover:bg-surface-hover"
          >
            <Upload className="h-3.5 w-3.5" />
            Import JSON
          </button>
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-1.5 rounded-md border border-p1/40 bg-p1/10 px-3 py-1.5 text-xs font-medium text-p1 hover:bg-p1/20"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset All Data
          </button>
        </div>
      </section>

      <ConfirmDialog
        open={confirmReset}
        title="Reset all local data?"
        description="This clears your goals, tasks, study modules, projects, and session from IndexedDB."
        confirmLabel="Reset Everything"
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          setConfirmReset(false);
          void onResetAllData();
        }}
      />
    </div>
  );
};
