import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Edit2,
  Pause,
  Play,
  Scissors,
  Trash2,
} from 'lucide-react';
import { getCalibratedMinutes, needsSplit } from '../lib/calibration';
import { CAPACITY_META, filterTasksByCapacity } from '../lib/capacityEngine';
import { formatTimer } from '../lib/dateUtils';
import type {
  FrictionReason,
  Goal,
  GoalCalibration,
  Milestone,
  Priority,
  Project,
  RetentionItem,
  Task,
  UserProfile,
} from '../types/models';

interface TodayViewProps {
  profile: UserProfile;
  goals: Goal[];
  tasks: Task[];
  projects: Project[];
  milestones: Milestone[];
  calibrations: GoalCalibration[];
  retentionItems: RetentionItem[];
  activeTimerTaskId: string | null;
  elapsedSeconds: number;
  onToggleTimer: (taskId: string) => void;
  onCompleteTask: (task: Task) => void;
  onUncompleteTask: (task: Task) => void;
  onEditTask: (task: Task) => void;
  onMovePriority: (task: Task, priority: Priority) => void;
  onDeleteTask: (taskId: string) => void;
  onSplitTask: (task: Task) => void;
  onSetFriction: (taskId: string, reason: FrictionReason) => void;
  onOpenQuiz: (item: RetentionItem) => void;
  onOpenAddTask: () => void;
  onGoToGoals: () => void;
}

const GROUPS: Array<{ key: Priority; label: string; color: string }> = [
  { key: 'P1', label: 'P1 · Must Do', color: 'var(--accent-p1)' },
  { key: 'P2', label: 'P2 · Core Focus', color: 'var(--accent-p2)' },
  { key: 'P3', label: 'P3 · Quick Wins', color: 'var(--accent-p3)' },
];

export const TodayView: React.FC<TodayViewProps> = ({
  profile,
  goals,
  tasks,
  projects,
  milestones,
  calibrations,
  retentionItems,
  activeTimerTaskId,
  elapsedSeconds,
  onToggleTimer,
  onCompleteTask,
  onUncompleteTask,
  onEditTask,
  onMovePriority,
  onDeleteTask,
  onSplitTask,
  onSetFriction,
  onOpenQuiz,
  onOpenAddTask,
  onGoToGoals,
}) => {
  const [filter, setFilter] = useState<string>('all');
  const [focusedIdx, setFocusedIdx] = useState(0);
  const [completedOpen, setCompletedOpen] = useState(false);
  const [frictionTaskId, setFrictionTaskId] = useState<string | null>(null);
  const [showDeferred, setShowDeferred] = useState(false);

  const activeGoals = useMemo(() => goals.filter((g) => g.status === 'active'), [goals]);
  const pausedGoalIds = useMemo(
    () => new Set(goals.filter((g) => g.status === 'paused').map((g) => g.id)),
    [goals]
  );

  // Exclude tasks belonging to paused goals from Today
  const eligibleTasks = useMemo(
    () => tasks.filter((t) => !t.goalId || !pausedGoalIds.has(t.goalId)),
    [tasks, pausedGoalIds]
  );

  const filteredActive = useMemo(() => {
    const base = eligibleTasks.filter((t) => !t.completed);
    if (filter === 'all') return base;
    if (filter === 'reviews') return base.filter((t) => t.taskType === 'review' || Boolean(t.retentionId));
    return base.filter((t) => t.goalId === filter);
  }, [eligibleTasks, filter]);

  const { visible, deferred } = useMemo(
    () => filterTasksByCapacity(filteredActive, profile.capacityMode),
    [filteredActive, profile.capacityMode]
  );

  const completedToday = useMemo(
    () =>
      eligibleTasks
        .filter((t) => t.completed)
        .sort((a, b) => (b.completedAt || '').localeCompare(a.completedAt || '')),
    [eligibleTasks]
  );

  const flatVisible = useMemo(() => {
    const out: Task[] = [];
    for (const g of GROUPS) {
      out.push(...visible.filter((t) => t.priority === g.key));
    }
    return out;
  }, [visible]);

  const completeWithFriction = (task: Task) => {
    if (task.retentionId) {
      const ret = retentionItems.find((r) => r.id === task.retentionId);
      if (ret) {
        onOpenQuiz(ret);
        return;
      }
    }
    if (task.actualMin > 0 || activeTimerTaskId === task.id) {
      setFrictionTaskId(task.id);
    }
    onCompleteTask(task);
  };

  // Keyboard shortcuts: J/K move, Enter/Space complete, S timer, N new task
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const k = e.key.toLowerCase();
      if (k === 'n') {
        e.preventDefault();
        onOpenAddTask();
        return;
      }
      if (flatVisible.length === 0) return;

      if (k === 'j' || e.key === 'ArrowDown') {
        e.preventDefault();
        setFocusedIdx((i) => (i + 1) % flatVisible.length);
      } else if (k === 'k' || e.key === 'ArrowUp') {
        e.preventDefault();
        setFocusedIdx((i) => (i - 1 + flatVisible.length) % flatVisible.length);
      } else if (k === 's') {
        e.preventDefault();
        const t = flatVisible[Math.min(focusedIdx, flatVisible.length - 1)];
        if (t) onToggleTimer(t.id);
      } else if (e.key === ' ' || e.key === 'Enter') {
        if (document.activeElement?.tagName === 'BUTTON') return;
        e.preventDefault();
        const t = flatVisible[Math.min(focusedIdx, flatVisible.length - 1)];
        if (t) completeWithFriction(t);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  });

  const cap = CAPACITY_META[profile.capacityMode];

  const getGoal = (goalId?: string) => goals.find((g) => g.id === goalId);
  const getProjectLink = (task: Task) => {
    if (!task.projectMilestoneId) return null;
    const ms = milestones.find((m) => m.id === task.projectMilestoneId);
    if (!ms) return null;
    const proj = projects.find((p) => p.id === ms.projectId);
    return proj ? { proj, ms } : null;
  };

  return (
    <div className="space-y-6">
      {/* Dynamic Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setFilter('all')}
          className={`shrink-0 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
            filter === 'all'
              ? 'bg-accent text-white'
              : 'border border-subtle bg-surface text-secondary hover:text-primary'
          }`}
        >
          All
        </button>
        {activeGoals.map((g) => (
          <button
            key={g.id}
            type="button"
            onClick={() => setFilter(g.id)}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
              filter === g.id
                ? 'bg-accent text-white'
                : 'border border-subtle bg-surface text-secondary hover:text-primary'
            }`}
          >
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: filter === g.id ? '#FFFFFF' : g.color }}
            />
            <span className="max-w-[140px] truncate">{g.title}</span>
          </button>
        ))}
        <button
          type="button"
          onClick={() => setFilter('reviews')}
          className={`shrink-0 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
            filter === 'reviews'
              ? 'bg-accent text-white'
              : 'border border-subtle bg-surface text-secondary hover:text-primary'
          }`}
        >
          Reviews Due
        </button>
      </div>

      {/* Capacity Mode Notice */}
      {profile.capacityMode !== 'normal' && (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-subtle bg-surface px-3.5 py-2.5 text-xs">
          <span className="text-secondary">
            <strong style={{ color: cap.color }}>{cap.label}:</strong> {cap.description}
          </span>
          {deferred.length > 0 && (
            <button
              type="button"
              onClick={() => setShowDeferred((v) => !v)}
              className="shrink-0 font-medium text-accent hover:underline"
            >
              {showDeferred ? 'Hide' : `Show ${deferred.length}`}
            </button>
          )}
        </div>
      )}

      {/* Optional Non-Blocking Friction Selector */}
      {frictionTaskId && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-subtle bg-surface px-3.5 py-2.5 text-xs">
          <span className="text-secondary">How did that session go?</span>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['on_track', 'On track'],
                ['distracted', 'Distracted'],
                ['harder', 'Harder than expected'],
                ['low_energy', 'Low energy'],
              ] as Array<[FrictionReason, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  onSetFriction(frictionTaskId, key);
                  setFrictionTaskId(null);
                }}
                className="rounded border border-subtle bg-canvas px-2 py-1 text-[11px] text-primary hover:bg-surface-hover"
              >
                {label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setFrictionTaskId(null)}
              className="px-1 text-muted hover:text-primary"
            >
              Skip
            </button>
          </div>
        </div>
      )}

      {/* Three Flat Priority Groups */}
      {visible.length === 0 ? (
        <div className="rounded-lg border border-dashed border-subtle bg-surface/50 px-6 py-12 text-center">
          <p className="text-sm font-medium text-primary">
            {goals.length === 0 ? 'No goals configured yet' : 'Nothing left for today'}
          </p>
          <p className="mt-1 text-xs text-muted">
            {goals.length === 0
              ? 'Add a goal to generate a focused roadmap and starter checklist.'
              : 'Add a task when you are ready for the next step.'}
          </p>
          <div className="mt-4 flex justify-center gap-2">
            {goals.length === 0 && (
              <button
                type="button"
                onClick={onGoToGoals}
                className="rounded-md border border-subtle bg-canvas px-3.5 py-2 text-xs font-medium text-primary hover:bg-surface-hover"
              >
                Go to Goals
              </button>
            )}
            <button
              type="button"
              onClick={onOpenAddTask}
              className="rounded-md bg-accent px-3.5 py-2 text-xs font-medium text-white hover:opacity-90"
            >
              + Add Task
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {GROUPS.map((group) => {
            const list = visible.filter((t) => t.priority === group.key);
            if (list.length === 0) return null;

            return (
              <section key={group.key} className="space-y-2">
                <div className="flex items-center justify-between px-0.5">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: group.color }}
                    />
                    <h2 className="text-xs font-semibold text-secondary">{group.label}</h2>
                  </div>
                  <span className="font-mono text-[11px] text-muted tabular">{list.length}</span>
                </div>

                <div className="space-y-2">
                  {list.map((task) => {
                    const flatIndex = flatVisible.findIndex((x) => x.id === task.id);
                    const isFocused = flatIndex === focusedIdx;
                    const isRunning = activeTimerTaskId === task.id;
                    const goal = getGoal(task.goalId);
                    const link = getProjectLink(task);
                    const calMin = getCalibratedMinutes(task, calibrations);
                    const shouldSplit = needsSplit(task, calibrations);
                    const timerSec = (task.actualMin || 0) * 60 + (isRunning ? elapsedSeconds : 0);

                    return (
                      <div
                        key={task.id}
                        onClick={() => setFocusedIdx(Math.max(0, flatIndex))}
                        className={`group rounded-lg border bg-surface px-3.5 py-3 transition-colors ${
                          isFocused ? 'border-accent/60' : 'border-subtle hover:border-muted/60'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              completeWithFriction(task);
                            }}
                            aria-label="Complete task"
                            className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-muted/70 text-transparent transition-colors hover:border-success hover:text-success"
                          >
                            <Check className="h-3 w-3" strokeWidth={2.5} />
                          </button>

                          <div className="min-w-0 flex-1">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onEditTask(task);
                              }}
                              className="block w-full text-left text-[14px] font-medium leading-snug text-primary hover:text-accent"
                            >
                              {task.title}
                            </button>

                            {task.microDeliverable && (
                              <p className="mt-0.5 text-xs text-muted">{task.microDeliverable}</p>
                            )}

                            <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-muted">
                              {goal && (
                                <span className="inline-flex items-center gap-1 text-secondary">
                                  <span
                                    className="h-1.5 w-1.5 rounded-full"
                                    style={{ backgroundColor: goal.color }}
                                  />
                                  <span className="max-w-[140px] truncate">{goal.title}</span>
                                </span>
                              )}
                              <span className="font-mono tabular">~{calMin}m</span>
                              {link && (
                                <span className="rounded bg-canvas px-1.5 py-0.5 text-[10px] text-secondary">
                                  {link.proj.title}
                                </span>
                              )}
                              {shouldSplit && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onSplitTask(task);
                                  }}
                                  className="inline-flex items-center gap-1 text-[11px] font-medium text-warning hover:underline"
                                >
                                  <Scissors className="h-3 w-3" />
                                  Split into smaller tasks
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Right Controls */}
                          <div className="flex shrink-0 items-center gap-1">
                            {task.retentionId ? (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const ret = retentionItems.find((r) => r.id === task.retentionId);
                                  if (ret) onOpenQuiz(ret);
                                }}
                                className="rounded-md bg-accent/15 px-2.5 py-1 text-[11px] font-medium text-accent hover:bg-accent/25"
                              >
                                Review
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onToggleTimer(task.id);
                                }}
                                className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 font-mono text-[11px] tabular transition-colors ${
                                  isRunning
                                    ? 'border-success/50 bg-success/10 text-success'
                                    : 'border-subtle text-muted hover:text-primary'
                                }`}
                                title="Start/Pause timer (S)"
                              >
                                {isRunning ? (
                                  <Pause className="h-3 w-3" />
                                ) : (
                                  <Play className="h-3 w-3" />
                                )}
                                <span>{formatTimer(timerSec)}</span>
                              </button>
                            )}

                            <div className="hidden items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 sm:flex">
                              <select
                                aria-label="Change priority"
                                value={task.priority}
                                onClick={(e) => e.stopPropagation()}
                                onChange={(e) => onMovePriority(task, e.target.value as Priority)}
                                className="rounded border border-subtle bg-canvas px-1 py-0.5 text-[10px] text-secondary"
                              >
                                <option value="P1">P1</option>
                                <option value="P2">P2</option>
                                <option value="P3">P3</option>
                              </select>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onEditTask(task);
                                }}
                                aria-label="Edit task"
                                className="rounded p-1 text-muted hover:bg-surface-hover hover:text-primary"
                              >
                                <Edit2 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDeleteTask(task.id);
                                }}
                                aria-label="Delete task"
                                className="rounded p-1 text-muted hover:bg-p1/10 hover:text-p1"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Deferred by Capacity */}
      {showDeferred && deferred.length > 0 && (
        <div className="space-y-1.5 rounded-lg border border-subtle bg-surface p-3.5">
          <div className="text-xs font-medium text-secondary">
            Deferred by {cap.label} ({deferred.length})
          </div>
          {deferred.map((t) => (
            <div key={t.id} className="truncate text-xs text-muted">
              · {t.title} ({t.priority})
            </div>
          ))}
        </div>
      )}

      {/* Completed Today */}
      <div className="rounded-lg border border-subtle bg-surface">
        <button
          type="button"
          onClick={() => setCompletedOpen((v) => !v)}
          className="flex w-full items-center justify-between px-4 py-2.5 text-xs font-medium text-secondary hover:text-primary"
        >
          <span>Completed Today ({completedToday.length})</span>
          {completedOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>

        {completedOpen && (
          <div className="divide-y divide-subtle border-t border-subtle">
            {completedToday.length === 0 ? (
              <div className="px-4 py-3 text-xs text-muted">No completed tasks yet.</div>
            ) : (
              completedToday.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between gap-2 px-4 py-2.5 text-xs"
                >
                  <span className="truncate text-muted line-through">{t.title}</span>
                  <button
                    type="button"
                    onClick={() => onUncompleteTask(t)}
                    className="shrink-0 font-medium text-accent hover:underline"
                  >
                    Undo
                  </button>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};
