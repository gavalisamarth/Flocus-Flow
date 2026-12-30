import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertOctagon,
  ChevronDown,
  ChevronUp,
  Clock,
  Link2,
  Moon,
  Pause,
  Play,
  Plus,
  Scissors,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { getCalibratedMinutes, needsAutoSplit } from '../lib/calibration';
import { applyCapacityFilter, CAPACITY_META } from '../lib/capacityEngine';
import { formatHudDate, formatTimer } from '../lib/dateUtils';
import { DOMAIN_META, getDailyXpTarget } from '../lib/rpgEngine';
import type {
  DomainCalibration,
  FrictionReason,
  Milestone,
  Priority,
  Project,
  RetentionItem,
  Task,
  UserProfile,
} from '../types/models';
import { GlowButton } from '../components/hud/GlowButton';
import { SystemPanel } from '../components/hud/SystemPanel';
import { XpBar } from '../components/hud/XpBar';

interface QuestsViewProps {
  profile: UserProfile;
  tasks: Task[];
  todayXp: number;
  projects: Project[];
  milestones: Milestone[];
  calibrations: DomainCalibration[];
  retentionItems: RetentionItem[];
  activeTimerTaskId: string | null;
  elapsedSeconds: number;
  onToggleTimer: (taskId: string) => void;
  onCompleteTask: (task: Task, rect?: DOMRect) => void;
  onUncompleteTask: (task: Task) => void;
  onDeleteTask: (taskId: string) => void;
  onSetFriction: (taskId: string, reason: FrictionReason) => void;
  onAutoSplit: (task: Task) => void;
  onOpenAddModal: () => void;
  onOpenPreflight: () => void;
  onOpenQuiz: (item: RetentionItem) => void;
  onJumpToForge: () => void;
  onCycleCapacity: () => void;
}

const PRIORITY_GROUPS: Array<{
  key: Priority;
  title: string;
  accent: string;
  border: string;
  bg: string;
}> = [
  {
    key: 'P1',
    title: 'P1 · CRITICAL QUESTS',
    accent: '#FF2A5F',
    border: 'rgba(255, 42, 95, 0.45)',
    bg: 'rgba(255, 42, 95, 0.08)',
  },
  {
    key: 'P2',
    title: 'P2 · MAIN QUESTS',
    accent: '#00E5FF',
    border: 'rgba(0, 229, 255, 0.38)',
    bg: 'rgba(0, 229, 255, 0.07)',
  },
  {
    key: 'P3',
    title: 'P3 · SIDE QUESTS',
    accent: '#00F5A0',
    border: 'rgba(0, 245, 160, 0.34)',
    bg: 'rgba(0, 245, 160, 0.06)',
  },
];

export const QuestsView: React.FC<QuestsViewProps> = ({
  profile,
  tasks,
  todayXp,
  projects,
  milestones,
  calibrations,
  retentionItems,
  activeTimerTaskId,
  elapsedSeconds,
  onToggleTimer,
  onCompleteTask,
  onUncompleteTask,
  onDeleteTask,
  onSetFriction,
  onAutoSplit,
  onOpenAddModal,
  onOpenPreflight,
  onOpenQuiz,
  onJumpToForge,
  onCycleCapacity,
}) => {
  const [focusedIndex, setFocusedIndex] = useState(0);
  const [clearedOpen, setClearedOpen] = useState(false);
  const [showDeferred, setShowDeferred] = useState(false);
  const [sweepingId, setSweepingId] = useState<string | null>(null);
  const [frictionPromptTaskId, setFrictionPromptTaskId] = useState<string | null>(null);

  const activeTasks = useMemo(() => tasks.filter((t) => !t.completed), [tasks]);
  const completedTasks = useMemo(
    () =>
      tasks
        .filter((t) => t.completed)
        .sort((a, b) => (b.completedAt || '').localeCompare(a.completedAt || '')),
    [tasks]
  );

  const { visibleTasks, deferredTasks } = useMemo(
    () => applyCapacityFilter(activeTasks, profile.capacityMode),
    [activeTasks, profile.capacityMode]
  );

  const flatOrderedVisible = useMemo(() => {
    const order: Priority[] = ['P1', 'P2', 'P3'];
    const result: Task[] = [];
    for (const p of order) {
      result.push(...visibleTasks.filter((t) => t.priority === p));
    }
    return result;
  }, [visibleTasks]);

  const dailyTarget = getDailyXpTarget(profile.capacityMode);
  const capMeta = CAPACITY_META[profile.capacityMode];

  const triggerComplete = (task: Task, el?: HTMLElement | null) => {
    if (task.taskType === 'quiz' && task.retentionId) {
      const ret = retentionItems.find((r) => r.id === task.retentionId);
      if (ret) {
        onOpenQuiz(ret);
        return;
      }
    }
    const rect = el?.getBoundingClientRect();
    setSweepingId(task.id);
    setTimeout(() => {
      setSweepingId((curr) => (curr === task.id ? null : curr));
      setFrictionPromptTaskId(task.id);
      onCompleteTask(task, rect);
    }, 340);
  };

  // Keyboard navigation: J/K move focus, Space/Enter clear, S toggle timer, N new quest
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const key = e.key.toLowerCase();
      if (key === 'n') {
        e.preventDefault();
        onOpenAddModal();
        return;
      }
      if (flatOrderedVisible.length === 0) return;

      if (key === 'j' || e.key === 'ArrowDown') {
        e.preventDefault();
        setFocusedIndex((prev) => (prev + 1) % flatOrderedVisible.length);
      } else if (key === 'k' || e.key === 'ArrowUp') {
        e.preventDefault();
        setFocusedIndex((prev) => (prev - 1 + flatOrderedVisible.length) % flatOrderedVisible.length);
      } else if (key === 's') {
        e.preventDefault();
        const target = flatOrderedVisible[Math.min(focusedIndex, flatOrderedVisible.length - 1)];
        if (target) onToggleTimer(target.id);
      } else if (e.key === ' ' || e.key === 'Enter') {
        const activeEl = document.activeElement?.tagName;
        if (activeEl === 'BUTTON') return;
        e.preventDefault();
        const target = flatOrderedVisible[Math.min(focusedIndex, flatOrderedVisible.length - 1)];
        if (target) triggerComplete(target, document.querySelector<HTMLElement>(`[data-quest-id="${target.id}"]`));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const getMilestoneBadge = (task: Task) => {
    if (!task.projectMilestoneId) return null;
    const ms = milestones.find((m) => m.id === task.projectMilestoneId);
    if (!ms) return null;
    const proj = projects.find((p) => p.id === ms.projectId);
    if (!proj) return null;
    return { project: proj, milestone: ms };
  };

  return (
    <div className="space-y-4">
      {/* Top Summary Strip */}
      <SystemPanel tone="cyan" className="p-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em]">
              <span className="text-[#00E5FF]">{formatHudDate()}</span>
              <span className="text-[#41536B]">//</span>
              <button
                onClick={onCycleCapacity}
                className="border px-2 py-0.5 font-bold transition-all hover:brightness-125"
                style={{
                  color: capMeta.color,
                  borderColor: capMeta.border,
                  backgroundColor: capMeta.bg,
                }}
              >
                {capMeta.badgeText}
              </button>
              <span className="hidden text-[#7B8FA6] sm:inline">
                {activeTasks.length} ACTIVE · {completedTasks.length} CLEARED
              </span>
            </div>

            <div className="max-w-md">
              <XpBar
                current={todayXp}
                max={dailyTarget}
                label="DAILY EXECUTION QUOTA"
                color={todayXp >= dailyTarget ? '#00F5A0' : '#00E5FF'}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <GlowButton tone="muted" size="sm" brackets onClick={onOpenPreflight}>
              <Moon className="h-3.5 w-3.5 text-[#00E5FF]" />
              PRE-FLIGHT
            </GlowButton>
            <GlowButton tone="cyan" size="sm" brackets onClick={onOpenAddModal}>
              <Plus className="h-3.5 w-3.5" />
              NEW QUEST
            </GlowButton>
          </div>
        </div>

        {profile.capacityMode !== 'NORMAL' && (
          <div
            className="mt-3 flex flex-wrap items-center justify-between gap-2 border px-3 py-2 font-mono text-[11px]"
            style={{
              borderColor: capMeta.border,
              backgroundColor: capMeta.bg,
              color: capMeta.color,
            }}
          >
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
              <span>{capMeta.directive}</span>
            </div>
            {deferredTasks.length > 0 && (
              <button
                onClick={() => setShowDeferred((v) => !v)}
                className="underline underline-offset-2"
              >
                {showDeferred ? 'HIDE' : 'SHOW'} {deferredTasks.length} DEFERRED
              </button>
            )}
          </div>
        )}
      </SystemPanel>

      {/* Post-Completion Friction Quick-Tag Strip */}
      <AnimatePresence>
        {frictionPromptTaskId && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border border-[#00F5A0]/45 bg-[#00F5A0]/8 px-3.5 py-2 font-mono text-[10px]">
              <span className="uppercase tracking-[0.12em] text-[#00F5A0]">
                [ QUEST CLEARED ] TAG EXECUTION FRICTION:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {(['CLEAN', 'DISTRACTED', 'SCOPE', 'ENERGY'] as FrictionReason[]).map((reason) => (
                  <button
                    key={reason}
                    onClick={() => {
                      onSetFriction(frictionPromptTaskId, reason);
                      setFrictionPromptTaskId(null);
                    }}
                    className="border border-[#00F5A0]/50 bg-[#04060C] px-2 py-0.5 font-bold text-[#E6F1FF] transition-colors hover:bg-[#00F5A0]/20 hover:text-[#00F5A0]"
                  >
                    {reason}
                  </button>
                ))}
                <button
                  onClick={() => setFrictionPromptTaskId(null)}
                  className="px-1.5 text-[#7B8FA6] hover:text-[#E6F1FF]"
                >
                  SKIP
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Flat Grouped Quest Sections */}
      <div className="space-y-4">
        {PRIORITY_GROUPS.map((group) => {
          const groupTasks = visibleTasks.filter((t) => t.priority === group.key);
          if (groupTasks.length === 0 && profile.capacityMode !== 'NORMAL' && group.key === 'P3' && !showDeferred) {
            return null;
          }

          return (
            <section key={group.key} className="space-y-2">
              <div className="flex items-center justify-between border-b pb-1.5" style={{ borderColor: group.border }}>
                <div className="flex items-center gap-2">
                  <span
                    className="h-2 w-2"
                    style={{ backgroundColor: group.accent, boxShadow: `0 0 8px ${group.accent}` }}
                  />
                  <h2
                    className="font-display text-xs font-bold uppercase tracking-[0.16em]"
                    style={{ color: group.accent }}
                  >
                    {group.title}
                  </h2>
                </div>
                <span className="font-mono text-[10px] text-[#7B8FA6] tabular">
                  {groupTasks.length} {groupTasks.length === 1 ? 'QUEST' : 'QUESTS'}
                </span>
              </div>

              {groupTasks.length === 0 ? (
                <div className="border border-dashed border-[#41536B]/50 bg-[#090F1E]/35 px-4 py-3 font-mono text-[11px] text-[#41536B]">
                  No active {group.key} directives.
                </div>
              ) : (
                <div className="space-y-2">
                  {groupTasks.map((task) => {
                    const flatIdx = flatOrderedVisible.findIndex((t) => t.id === task.id);
                    const isFocused = flatIdx === focusedIndex;
                    const isBoss = task.taskType === 'quiz' && Boolean(task.retentionId);
                    const isRunning = activeTimerTaskId === task.id;
                    const isSweeping = sweepingId === task.id;
                    const calibratedMin = getCalibratedMinutes(
                      task.estimatedMin,
                      task.domain,
                      calibrations
                    );
                    const shouldSplit = needsAutoSplit(task, calibrations);
                    const domMeta = DOMAIN_META[task.domain];
                    const link = getMilestoneBadge(task);
                    const timerTotalSec = (task.actualMin || 0) * 60 + (isRunning ? elapsedSeconds : 0);

                    const borderColor = isBoss
                      ? '#FF2A5F'
                      : isFocused
                        ? '#00E5FF'
                        : isRunning
                          ? '#00F5A0'
                          : group.border;

                    return (
                      <div
                        key={task.id}
                        data-quest-id={task.id}
                        onClick={() => setFocusedIndex(Math.max(0, flatIdx))}
                        className={`hud-glass relative overflow-hidden rounded-[2px] border p-3 transition-all duration-150 sm:px-4 ${
                          isFocused
                            ? 'shadow-[0_0_16px_rgba(0,229,255,0.22),inset_0_0_10px_rgba(0,229,255,0.06)]'
                            : isBoss
                              ? 'shadow-[0_0_14px_rgba(255,42,95,0.18)]'
                              : ''
                        }`}
                        style={{
                          borderColor,
                          backgroundColor: isBoss
                            ? 'rgba(28, 10, 26, 0.88)'
                            : isRunning
                              ? 'rgba(8, 22, 28, 0.9)'
                              : undefined,
                        }}
                      >
                        {/* Emerald completion sweep slash */}
                        {isSweeping && (
                          <div className="animate-emerald-sweep pointer-events-none absolute inset-0 z-20 bg-gradient-to-r from-transparent via-[#00F5A0]/50 to-transparent" />
                        )}

                        <div className="flex items-start gap-3">
                          {/* Retro bracket checkbox */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              triggerComplete(task, e.currentTarget.closest('[data-quest-id]') as HTMLElement | null);
                            }}
                            title={isBoss ? 'Launch Boss Quiz' : 'Complete quest'}
                            className={`mt-0.5 shrink-0 font-mono text-sm font-bold leading-none transition-all ${
                              isSweeping
                                ? 'text-[#00F5A0] drop-shadow-[0_0_6px_#00F5A0]'
                                : isBoss
                                  ? 'text-[#FF2A5F] hover:text-[#FFB703]'
                                  : 'text-[#00E5FF] hover:text-[#00F5A0]'
                            }`}
                          >
                            {isSweeping ? '[✓]' : isBoss ? '[!]' : '[ ]'}
                          </button>

                          {/* Core Content */}
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              {isBoss && (
                                <span className="inline-flex items-center gap-1 border border-[#9D4EDD]/70 bg-[#9D4EDD]/20 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-[#D8B4FE]">
                                  <AlertOctagon className="h-2.5 w-2.5" />
                                  RETENTION BOSS
                                </span>
                              )}
                              <h3
                                className={`text-sm font-semibold leading-snug ${
                                  isSweeping ? 'text-[#00F5A0] line-through' : 'text-[#E6F1FF]'
                                }`}
                              >
                                {task.title}
                              </h3>
                            </div>

                            {task.microDeliverable && (
                              <p className="mt-1 font-mono text-[11px] leading-snug text-[#7B8FA6]">
                                ↳ {task.microDeliverable}
                              </p>
                            )}

                            {/* Metadata row */}
                            <div className="mt-2.5 flex flex-wrap items-center gap-1.5 font-mono text-[10px] tabular">
                              <span
                                className="border px-1.5 py-0.5 font-bold"
                                style={{
                                  color: domMeta.color,
                                  borderColor: domMeta.border,
                                  backgroundColor: domMeta.bg,
                                }}
                              >
                                {domMeta.short}
                              </span>

                              <span
                                className={`inline-flex items-center gap-1 border px-1.5 py-0.5 ${
                                  shouldSplit
                                    ? 'border-[#FFB703]/60 bg-[#FFB703]/12 text-[#FFB703]'
                                    : 'border-[#41536B]/70 bg-[#04060C]/60 text-[#7B8FA6]'
                                }`}
                                title={`Raw estimate: ${task.estimatedMin}m · Calibrated: ${calibratedMin}m`}
                              >
                                <Clock className="h-2.5 w-2.5" />~{calibratedMin}m
                              </span>

                              <span className="border border-[#00F5A0]/45 bg-[#00F5A0]/10 px-1.5 py-0.5 font-bold text-[#00F5A0]">
                                +{task.xpReward} XP
                              </span>

                              {link && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onJumpToForge();
                                  }}
                                  className="inline-flex items-center gap-1 border border-[#9D4EDD]/55 bg-[#9D4EDD]/14 px-1.5 py-0.5 text-[#D8B4FE] transition-colors hover:bg-[#9D4EDD]/25"
                                >
                                  <Link2 className="h-2.5 w-2.5" />
                                  {link.project.title}
                                </button>
                              )}

                              {shouldSplit && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onAutoSplit(task);
                                  }}
                                  className="inline-flex items-center gap-1 border border-[#FFB703]/70 bg-[#FFB703]/18 px-1.5 py-0.5 font-bold text-[#FFB703] transition-colors hover:bg-[#FFB703]/30"
                                >
                                  <Scissors className="h-2.5 w-2.5" />
                                  AUTO-SPLIT
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Right Controls: Timer / Boss Launch / Delete */}
                          <div className="flex shrink-0 items-center gap-1.5">
                            {isBoss ? (
                              <GlowButton
                                tone="crimson"
                                size="xs"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const ret = retentionItems.find((r) => r.id === task.retentionId);
                                  if (ret) onOpenQuiz(ret);
                                }}
                              >
                                INITIATE
                              </GlowButton>
                            ) : (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onToggleTimer(task.id);
                                }}
                                className={`inline-flex items-center gap-1 border px-2 py-1 font-mono text-[10px] font-bold tabular transition-colors ${
                                  isRunning
                                    ? 'border-[#00F5A0] bg-[#00F5A0]/18 text-[#00F5A0] shadow-[0_0_10px_rgba(0,245,160,0.3)]'
                                    : 'border-[#41536B] bg-[#04060C]/70 text-[#7B8FA6] hover:border-[#00E5FF] hover:text-[#00E5FF]'
                                }`}
                                title="Start/Pause timer (S)"
                              >
                                {isRunning ? <Pause className="h-2.5 w-2.5" /> : <Play className="h-2.5 w-2.5" />}
                                <span>{formatTimer(timerTotalSec)}</span>
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onDeleteTask(task.id);
                              }}
                              aria-label="Delete quest"
                              className="border border-transparent p-1 text-[#41536B] transition-colors hover:border-[#FF2A5F]/45 hover:text-[#FF2A5F]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* Deferred Quests when Guardrail Active */}
      {showDeferred && deferredTasks.length > 0 && (
        <SystemPanel tone="amber" className="p-3.5">
          <div className="mb-2 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#FFB703]">
            DEFERRED BY {profile.capacityMode} GUARDRAIL ({deferredTasks.length})
          </div>
          <div className="space-y-1.5">
            {deferredTasks.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between border border-[#41536B]/50 bg-[#04060C]/60 px-3 py-2 font-mono text-xs text-[#7B8FA6]"
              >
                <span className="truncate">{t.title}</span>
                <span className="ml-2 shrink-0 text-[10px]">{t.priority} · ~{t.estimatedMin}m</span>
              </div>
            ))}
          </div>
        </SystemPanel>
      )}

      {/* Collapsed CLEARED Log */}
      <SystemPanel tone="emerald" brackets={false} className="overflow-hidden">
        <button
          type="button"
          onClick={() => setClearedOpen((v) => !v)}
          className="flex w-full items-center justify-between px-4 py-2.5 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#00F5A0] transition-colors hover:bg-[#00F5A0]/8"
        >
          <span>[✓] CLEARED LOG ({completedTasks.length})</span>
          {clearedOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>

        {clearedOpen && (
          <div className="divide-y divide-[#00F5A0]/15 border-t border-[#00F5A0]/25 bg-[#04060C]/65">
            {completedTasks.length === 0 ? (
              <div className="px-4 py-3 font-mono text-xs text-[#7B8FA6]">
                No cleared quests logged yet.
              </div>
            ) : (
              completedTasks.map((t) => (
                <div
                  key={t.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 font-mono text-xs"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="text-[#00F5A0]">[✓]</span>
                    <span className="truncate text-[#7B8FA6] line-through">{t.title}</span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2 text-[10px] tabular">
                    {t.frictionReason && (
                      <span className="border border-[#41536B] px-1.5 py-0.5 text-[#7B8FA6]">
                        {t.frictionReason}
                      </span>
                    )}
                    <span className="text-[#00F5A0]">+{t.xpReward} XP</span>
                    <button
                      type="button"
                      onClick={() => onUncompleteTask(t)}
                      className="text-[#7B8FA6] underline hover:text-[#00E5FF]"
                    >
                      UNDO
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </SystemPanel>
    </div>
  );
};
