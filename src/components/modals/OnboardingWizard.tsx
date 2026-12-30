import React, { useState } from 'react';
import { Folder, Plus, X } from 'lucide-react';
import { makeId } from '../../lib/dateUtils';
import { GOAL_COLORS } from '../../lib/goalGenerator';
import type {
  Goal,
  GoalLevel,
  GoalPriority,
  GoalType,
  LinkedFolder,
  UserProfile,
} from '../../types/models';

const SUGGESTED_GOALS: Array<{ title: string; type: GoalType }> = [
  { title: 'GATE (Instrumentation Engineering)', type: 'long_term' },
  { title: 'Cybersecurity', type: 'long_term' },
  { title: 'AI / ML', type: 'long_term' },
  { title: 'Semester Exams', type: 'short_term' },
];

interface OnboardingWizardProps {
  profile: UserProfile;
  onComplete: (payload: {
    profilePatch: Partial<UserProfile>;
    goals: Goal[];
    folders: LinkedFolder[];
  }) => Promise<void>;
  onSkip: () => Promise<void>;
}

export const OnboardingWizard: React.FC<OnboardingWizardProps> = ({
  profile,
  onComplete,
  onSkip,
}) => {
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);

  // Step 1
  const [currentRole, setCurrentRole] = useState(profile.currentRole);
  const [examWindow, setExamWindow] = useState(profile.examWindow || '');

  // Step 2 — Dynamic goals builder
  const [goals, setGoals] = useState<Goal[]>([]);
  const [goalInput, setGoalInput] = useState('');

  // Step 3 — Optional Drive folders
  const [folderMap, setFolderMap] = useState<Record<string, string>>({});

  // Step 4 — Routine
  const [collegeStart, setCollegeStart] = useState(profile.collegeHours.start);
  const [collegeEnd, setCollegeEnd] = useState(profile.collegeHours.end);
  const [preflightTime, setPreflightTime] = useState(profile.preflightTime);
  const [quietStart, setQuietStart] = useState(profile.quietHours.start);
  const [quietEnd, setQuietEnd] = useState(profile.quietHours.end);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);

  const addGoal = (title: string, type: GoalType = 'long_term') => {
    const clean = title.trim();
    if (!clean) return;
    if (goals.some((g) => g.title.toLowerCase() === clean.toLowerCase())) return;
    const newGoal: Goal = {
      id: makeId('goal'),
      title: clean,
      type,
      startingLevel: 'beginner',
      priority: type === 'short_term' ? 'high' : 'medium',
      status: 'active',
      color: GOAL_COLORS[goals.length % GOAL_COLORS.length],
      createdAt: new Date().toISOString(),
    };
    setGoals((prev) => [...prev, newGoal]);
    setGoalInput('');
  };

  const updateGoal = (id: string, patch: Partial<Goal>) => {
    setGoals((prev) => prev.map((g) => (g.id === id ? { ...g, ...patch } : g)));
  };

  const removeGoal = (id: string) => {
    setGoals((prev) => prev.filter((g) => g.id !== id));
    setFolderMap((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const handleFinish = async () => {
    setSaving(true);
    try {
      const folders: LinkedFolder[] = [];
      for (const g of goals) {
        const name = (folderMap[g.id] || '').trim();
        if (!name) continue;
        folders.push({
          id: makeId('fld'),
          goalId: g.id,
          driveFolderId: `drv_${g.id}`,
          folderName: name,
          lastPageToken: 'tok_100',
          status: 'pending',
        });
      }

      await onComplete({
        profilePatch: {
          currentRole: currentRole.trim(),
          examWindow: examWindow.trim(),
          onboardingCompleted: true,
          collegeHours: { start: collegeStart, end: collegeEnd, days: 'Mon–Fri' },
          preflightTime,
          quietHours: { start: quietStart, end: quietEnd },
          notificationsEnabled,
        },
        goals,
        folders,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-canvas p-4">
      <div className="my-auto w-full max-w-lg rounded-lg border border-subtle bg-surface p-6">
        {/* Progress Header */}
        <div className="mb-5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-muted">Step {step} of 4</span>
            <div className="flex gap-1">
              {[1, 2, 3, 4].map((s) => (
                <span
                  key={s}
                  className={`h-1 w-6 rounded-full transition-colors ${
                    s <= step ? 'bg-accent' : 'bg-subtle'
                  }`}
                />
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={() => void onSkip()}
            className="text-xs text-muted hover:text-primary"
          >
            Skip for now
          </button>
        </div>

        {/* Step 1 */}
        {step === 1 && (
          <div className="space-y-4">
            <div>
              <h2 className="text-lg font-semibold text-primary">What are you doing right now?</h2>
              <p className="mt-1 text-xs text-secondary">
                This sets context for your workspace. You can edit it anytime in Settings.
              </p>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-secondary">
                Current role or program
              </label>
              <input
                value={currentRole}
                onChange={(e) => setCurrentRole(e.target.value)}
                placeholder="e.g., B.Tech Instrumentation Engineering (2nd year)"
                className="w-full rounded-md border px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-secondary">
                Upcoming exam or milestone window (optional)
              </label>
              <input
                value={examWindow}
                onChange={(e) => setExamWindow(e.target.value)}
                placeholder="e.g., Semester exams in 3–4 months"
                className="w-full rounded-md border px-3 py-2 text-sm"
              />
            </div>
          </div>
        )}

        {/* Step 2 */}
        {step === 2 && (
          <div className="space-y-4">
            <div>
              <h2 className="text-lg font-semibold text-primary">What goals are you pursuing?</h2>
              <p className="mt-1 text-xs text-secondary">
                Add any goals you want. Skill roadmaps and starter tasks are created strictly from what you add here.
              </p>
            </div>

            <div className="flex gap-2">
              <input
                value={goalInput}
                onChange={(e) => setGoalInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addGoal(goalInput);
                  }
                }}
                placeholder="Type a goal (e.g., System Design, PLC/SCADA)…"
                className="min-w-0 flex-1 rounded-md border px-3 py-2 text-sm"
              />
              <button
                type="button"
                onClick={() => addGoal(goalInput)}
                className="inline-flex shrink-0 items-center gap-1 rounded-md bg-accent px-3 py-2 text-xs font-medium text-white hover:opacity-90"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Goal
              </button>
            </div>

            {/* Quick suggestions */}
            <div className="flex flex-wrap gap-1.5">
              {SUGGESTED_GOALS.map((sg) => {
                const exists = goals.some(
                  (g) => g.title.toLowerCase() === sg.title.toLowerCase()
                );
                return (
                  <button
                    key={sg.title}
                    type="button"
                    onClick={() => {
                      if (exists) {
                        const match = goals.find(
                          (g) => g.title.toLowerCase() === sg.title.toLowerCase()
                        );
                        if (match) removeGoal(match.id);
                      } else {
                        addGoal(sg.title, sg.type);
                      }
                    }}
                    className={`rounded-md border px-2.5 py-1 text-xs transition-colors ${
                      exists
                        ? 'border-accent bg-accent/15 text-accent'
                        : 'border-subtle text-secondary hover:bg-surface-hover hover:text-primary'
                    }`}
                  >
                    {exists ? '✓ ' : '+ '}
                    {sg.title}
                  </button>
                );
              })}
            </div>

            {/* Added goals list */}
            {goals.length > 0 && (
              <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                {goals.map((g) => (
                  <div
                    key={g.id}
                    className="space-y-2 rounded-md border border-subtle bg-canvas p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex min-w-0 items-center gap-2 text-sm font-medium text-primary">
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: g.color }}
                        />
                        <span className="truncate">{g.title}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => removeGoal(g.id)}
                        className="text-muted hover:text-p1"
                        aria-label="Remove goal"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      <select
                        value={g.type}
                        onChange={(e) => updateGoal(g.id, { type: e.target.value as GoalType })}
                        className="rounded border px-2 py-1 text-[11px]"
                      >
                        <option value="long_term">Long-Term</option>
                        <option value="short_term">Short-Term</option>
                      </select>
                      <select
                        value={g.startingLevel}
                        onChange={(e) =>
                          updateGoal(g.id, { startingLevel: e.target.value as GoalLevel })
                        }
                        className="rounded border px-2 py-1 text-[11px]"
                      >
                        <option value="beginner">Beginner</option>
                        <option value="intermediate">Intermediate</option>
                        <option value="advanced">Advanced</option>
                      </select>
                      <select
                        value={g.priority}
                        onChange={(e) =>
                          updateGoal(g.id, { priority: e.target.value as GoalPriority })
                        }
                        className="rounded border px-2 py-1 text-[11px]"
                      >
                        <option value="high">High</option>
                        <option value="medium">Medium</option>
                        <option value="low">Low</option>
                      </select>
                      <input
                        type="date"
                        value={g.targetDate || ''}
                        onChange={(e) => updateGoal(g.id, { targetDate: e.target.value })}
                        className="rounded border px-2 py-1 text-[11px]"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Step 3 */}
        {step === 3 && (
          <div className="space-y-4">
            <div>
              <h2 className="text-lg font-semibold text-primary">Link Google Drive folders</h2>
              <p className="mt-1 text-xs text-secondary">
                Optional. Type a folder name for any goal to enable delta syncing in Study Hub later.
              </p>
            </div>
            {goals.length === 0 ? (
              <div className="rounded-md border border-dashed border-subtle p-4 text-center text-xs text-muted">
                No goals added yet — you can link folders anytime in Study Hub or Settings.
              </div>
            ) : (
              <div className="space-y-2.5">
                {goals.map((g) => (
                  <div
                    key={g.id}
                    className="flex flex-col gap-1.5 rounded-md border border-subtle bg-canvas p-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <span className="flex items-center gap-2 text-xs font-medium text-primary">
                      <Folder className="h-3.5 w-3.5 text-muted" />
                      <span className="truncate">{g.title}</span>
                    </span>
                    <input
                      value={folderMap[g.id] || ''}
                      onChange={(e) =>
                        setFolderMap((prev) => ({ ...prev, [g.id]: e.target.value }))
                      }
                      placeholder="Folder name (optional)"
                      className="rounded border px-2.5 py-1.5 text-xs sm:w-48"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Step 4 */}
        {step === 4 && (
          <div className="space-y-4">
            <div>
              <h2 className="text-lg font-semibold text-primary">Routine &amp; quiet hours</h2>
              <p className="mt-1 text-xs text-secondary">
                Keep focus reminders respectful of your schedule and sleep.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-md border border-subtle bg-canvas p-3">
                <div className="mb-2 text-xs font-medium text-secondary">
                  Busy hours (Mon–Fri)
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="time"
                    value={collegeStart}
                    onChange={(e) => setCollegeStart(e.target.value)}
                    className="flex-1 rounded border px-2 py-1 font-mono text-xs"
                  />
                  <span className="text-xs text-muted">–</span>
                  <input
                    type="time"
                    value={collegeEnd}
                    onChange={(e) => setCollegeEnd(e.target.value)}
                    className="flex-1 rounded border px-2 py-1 font-mono text-xs"
                  />
                </div>
              </div>

              <div className="rounded-md border border-subtle bg-canvas p-3">
                <div className="mb-2 text-xs font-medium text-secondary">Quiet hours</div>
                <div className="flex items-center gap-2">
                  <input
                    type="time"
                    value={quietStart}
                    onChange={(e) => setQuietStart(e.target.value)}
                    className="flex-1 rounded border px-2 py-1 font-mono text-xs"
                  />
                  <span className="text-xs text-muted">–</span>
                  <input
                    type="time"
                    value={quietEnd}
                    onChange={(e) => setQuietEnd(e.target.value)}
                    className="flex-1 rounded border px-2 py-1 font-mono text-xs"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-md border border-subtle bg-canvas px-3 py-2.5">
              <span className="text-xs text-primary">Evening Pre-Flight prompt time</span>
              <input
                type="time"
                value={preflightTime}
                onChange={(e) => setPreflightTime(e.target.value)}
                className="rounded border px-2 py-1 font-mono text-xs"
              />
            </div>

            <label className="flex cursor-pointer items-center justify-between rounded-md border border-subtle bg-canvas px-3 py-2.5">
              <div>
                <div className="text-xs font-medium text-primary">Hourly focus nudges</div>
                <div className="text-[11px] text-muted">
                  Muted during quiet hours, active timers, or after finishing a task.
                </div>
              </div>
              <input
                type="checkbox"
                checked={notificationsEnabled}
                onChange={(e) => setNotificationsEnabled(e.target.checked)}
                className="h-4 w-4 accent-accent"
              />
            </label>
          </div>
        )}

        {/* Footer */}
        <div className="mt-6 flex items-center justify-between border-t border-subtle pt-4">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="rounded-md border border-subtle px-3.5 py-2 text-xs font-medium text-secondary hover:bg-surface-hover disabled:opacity-40"
          >
            Back
          </button>

          {step < 4 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(4, s + 1))}
              className="rounded-md bg-accent px-4 py-2 text-xs font-medium text-white hover:opacity-90"
            >
              Next
            </button>
          ) : (
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleFinish()}
              className="rounded-md bg-accent px-4 py-2 text-xs font-medium text-white hover:opacity-90 disabled:opacity-50"
            >
              {saving ? 'Setting up…' : 'Start Using FocusFlow'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
