import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { AnimatePresence, motion } from 'framer-motion';
import { computeDomainCalibrations, generateSplitSubtasks } from './lib/calibration';
import { CAPACITY_META } from './lib/capacityEngine';
import { isTimeInRange, toLocalDateKey } from './lib/dateUtils';
import { db, resetAndSeedDatabase, seedDatabaseIfEmpty } from './lib/db';
import {
  hapticClear,
  hapticLevelUp,
  hapticTap,
  initNativeShell,
  sendNativeNotification,
} from './lib/native';
import {
  applyXpGain,
  calculateQuestXp,
  formatStatGains,
  getStatForDomain,
} from './lib/rpgEngine';
import { sfx } from './lib/sfx';
import { reviewSM2, type RecallQuality } from './lib/sm2';
import { authAdapter, type AuthUser } from './services/authAdapter';
import type {
  FloatingXpPopup,
  FrictionReason,
  Goal,
  LevelUpEvent,
  LinkedFolder,
  Milestone,
  NavView,
  PreflightLog,
  Project,
  RetentionItem,
  SkillNode,
  SyllabusMaterial,
  Task,
  ToastMessage,
  UserProfile,
} from './types/models';
import { HudToastStack } from './components/hud/HudToast';
import { SystemAlert } from './components/hud/SystemAlert';
import { MobileBottomNav } from './components/layout/MobileBottomNav';
import { SidebarNav } from './components/layout/SidebarNav';
import { TopHudBar } from './components/layout/TopHudBar';
import { AddQuestModal } from './components/modals/AddQuestModal';
import { ArtifactModal } from './components/modals/ArtifactModal';
import { CalibrationModal } from './components/modals/CalibrationModal';
import { EveningPreflightModal } from './components/modals/EveningPreflightModal';
import { LoginView } from './components/modals/LoginView';
import { OnboardingWizard } from './components/modals/OnboardingWizard';
import { QuizModal } from './components/modals/QuizModal';
import { ArchiveView } from './views/ArchiveView';
import { ForgeView } from './views/ForgeView';
import { QuestsView } from './views/QuestsView';
import { SkillTreeView } from './views/SkillTreeView';
import { StatusView } from './views/StatusView';

const SESSION_KEY = 'focusflow_session_active';

const NUDGE_COPY: Record<UserProfile['notificationPrefs']['tone'], string> = {
  SYSTEM: '[SYSTEM]: 60m elapsed. Select one P2 quest and execute.',
  COACHING: 'Check-in: Pick a single 25-minute block and move momentum forward.',
  CALM: 'Gentle reminder: Your quest queue is ready whenever you want to resume.',
};

export const App: React.FC = () => {
  const [dbReady, setDbReady] = useState(false);
  const [authenticated, setAuthenticated] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SESSION_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [activeView, setActiveView] = useState<NavView>('QUESTS');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [showOnboardingOverride, setShowOnboardingOverride] = useState(false);

  // Modals
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [preflightOpen, setPreflightOpen] = useState(false);
  const [calibrationOpen, setCalibrationOpen] = useState(false);
  const [activeQuizItem, setActiveQuizItem] = useState<RetentionItem | null>(null);
  const [levelUpEvent, setLevelUpEvent] = useState<LevelUpEvent | null>(null);
  const [artifactPrompt, setArtifactPrompt] = useState<{
    task: Task;
    project: Project;
    milestone: Milestone;
  } | null>(null);

  // Live timer state
  const [activeTimerTaskId, setActiveTimerTaskId] = useState<string | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const lastClearTimeRef = useRef<number>(0);

  // Notifications & floating XP
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [popups, setPopups] = useState<FloatingXpPopup[]>([]);

  useEffect(() => {
    void initNativeShell();
    void seedDatabaseIfEmpty().then(() => setDbReady(true));
  }, []);

  // Reactive Dexie Queries
  const profile = useLiveQuery(() => db.userProfile.get('hunter-primary'), []);
  const goals = useLiveQuery(() => db.goals.toArray(), []) ?? [];
  const folders = useLiveQuery(() => db.linkedFolders.toArray(), []) ?? [];
  const skillNodes = useLiveQuery(() => db.skillNodes.toArray(), []) ?? [];
  const materials = useLiveQuery(() => db.syllabusMaterials.toArray(), []) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray(), []) ?? [];
  const milestones = useLiveQuery(() => db.milestones.toArray(), []) ?? [];
  const tasks = useLiveQuery(() => db.tasks.toArray(), []) ?? [];
  const retentionItems = useLiveQuery(() => db.retentionLedger.toArray(), []) ?? [];
  const xpHistory = useLiveQuery(() => db.xpHistory.toArray(), []) ?? [];

  const today = toLocalDateKey();

  const calibrations = useMemo(
    () => computeDomainCalibrations(xpHistory, today),
    [xpHistory, today]
  );

  const todayXp = useMemo(
    () =>
      xpHistory
        .filter((e) => e.date === today)
        .reduce((sum, e) => sum + e.xpEarned, 0),
    [xpHistory, today]
  );

  const dueRetentionCount = useMemo(
    () => retentionItems.filter((r) => r.nextReviewDate <= today).length,
    [retentionItems, today]
  );

  const activeQuestCount = useMemo(
    () => tasks.filter((t) => !t.completed).length,
    [tasks]
  );

  // Sync SFX setting
  useEffect(() => {
    if (profile) {
      sfx.setEnabled(profile.uiPrefs.sfxEnabled);
    }
  }, [profile?.uiPrefs.sfxEnabled]);

  // Toast helper
  const pushToast = useCallback(
    (title: string, body: string, tone: ToastMessage['tone'] = 'cyan') => {
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, body, tone }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4500);
    },
    []
  );

  const pushXpPopup = useCallback(
    (text: string, rect?: DOMRect, tone: FloatingXpPopup['tone'] = 'emerald') => {
      const id = `xp_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
      const x = rect ? rect.left + Math.min(180, rect.width * 0.35) : window.innerWidth * 0.45;
      const y = rect ? rect.top + 8 : window.innerHeight * 0.3;
      setPopups((prev) => [...prev, { id, text, x, y, tone }]);
      setTimeout(() => {
        setPopups((prev) => prev.filter((p) => p.id !== id));
      }, 1450);
    },
    []
  );

  // Timer interval
  useEffect(() => {
    if (!activeTimerTaskId) return;
    const interval = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [activeTimerTaskId]);

  const dispatchNudge = useCallback(
    (force = false) => {
      if (!profile) return;
      if (!force) {
        if (!profile.notificationPrefs.enabled) return;
        const now = new Date();
        const nowMins = now.getHours() * 60 + now.getMinutes();
        if (isTimeInRange(nowMins, profile.quietHours.start, profile.quietHours.end)) return;
        if (activeTimerTaskId) return;
        if (Date.now() - lastClearTimeRef.current < 20 * 60 * 1000) return;
        if (
          profile.notificationPrefs.snoozedUntil &&
          new Date(profile.notificationPrefs.snoozedUntil).getTime() > Date.now()
        ) {
          return;
        }
      }

      const body = NUDGE_COPY[profile.notificationPrefs.tone];
      sfx.playAlert();
      void hapticTap();
      pushToast('SYSTEM NUDGE', body, 'amber');
      void sendNativeNotification('FOCUSFLOW // THE SYSTEM', body);
    },
    [profile, activeTimerTaskId, pushToast]
  );

  // Hourly notification scheduler
  useEffect(() => {
    if (!profile?.notificationPrefs.enabled) return;
    const interval = window.setInterval(() => {
      dispatchNudge(false);
    }, (profile.notificationPrefs.intervalMin || 60) * 60 * 1000);
    return () => window.clearInterval(interval);
  }, [profile?.notificationPrefs.enabled, profile?.notificationPrefs.intervalMin, dispatchNudge]);

  // Helper: unlock downstream skill nodes when prereqs are met
  const unlockDownstreamNodes = useCallback(async (completedNodeId: string) => {
    const allNodes = await db.skillNodes.toArray();
    const updatedMap = new Map(allNodes.map((n) => [n.id, n]));
    const current = updatedMap.get(completedNodeId);
    if (!current || current.status === 'completed') return;

    const todayKey = toLocalDateKey();
    await db.skillNodes.update(completedNodeId, {
      status: 'completed',
      completedAt: todayKey,
    });
    updatedMap.set(completedNodeId, { ...current, status: 'completed', completedAt: todayKey });

    for (const node of allNodes) {
      if (node.status === 'locked' && node.prerequisites.length > 0) {
        const allMet = node.prerequisites.every(
          (preId) => updatedMap.get(preId)?.status === 'completed'
        );
        if (allMet) {
          await db.skillNodes.update(node.id, { status: 'unlocked' });
          pushToast('ABILITY UNLOCKED', `${node.domain}: ${node.title} is now available.`, 'violet');
        }
      }
    }
  }, [pushToast]);

  // Handlers
  const handleAuthenticated = async (user: AuthUser) => {
    localStorage.setItem(SESSION_KEY, '1');
    if (profile) {
      await db.userProfile.update(profile.id, {
        email: user.email,
        displayName: user.displayName,
      });
    }
    setAuthenticated(true);
    sfx.unlock();
    sfx.playClear();
  };

  const handleSignOut = async () => {
    await authAdapter.signOut();
    localStorage.removeItem(SESSION_KEY);
    setAuthenticated(false);
    setActiveTimerTaskId(null);
  };

  const handleUpdateProfile = async (patch: Partial<UserProfile>) => {
    if (!profile) return;
    await db.userProfile.update(profile.id, patch);
  };

  const handleCompleteOnboarding = async (payload: {
    profilePatch: Partial<UserProfile>;
    updatedGoals: Goal[];
    updatedFolders: LinkedFolder[];
  }) => {
    if (!profile) return;
    await db.userProfile.update(profile.id, payload.profilePatch);
    await db.goals.bulkPut(payload.updatedGoals);
    await db.linkedFolders.bulkPut(payload.updatedFolders);
    setShowOnboardingOverride(false);
    sfx.playLevelUp();
    pushToast('SYSTEM INITIALIZED', 'Parameters locked. Execute your daily quest board.', 'emerald');
  };

  const handleSkipOnboarding = async () => {
    if (!profile) return;
    await db.userProfile.update(profile.id, { onboardingCompleted: true });
    setShowOnboardingOverride(false);
    pushToast('DEFAULTS APPLIED', 'Loaded B.Tech Instrumentation preset.', 'cyan');
  };

  const handleCycleCapacity = async () => {
    if (!profile) return;
    const nextMode = CAPACITY_META[profile.capacityMode].next;
    await db.userProfile.update(profile.id, { capacityMode: nextMode });
    pushToast(
      `MODE: ${CAPACITY_META[nextMode].badgeText}`,
      CAPACITY_META[nextMode].directive,
      nextMode === 'EXAM' ? 'crimson' : nextMode === 'HEAVY' ? 'amber' : 'emerald'
    );
  };

  const handleToggleTimer = async (taskId: string) => {
    sfx.playTick();
    if (activeTimerTaskId === taskId) {
      // Save elapsed minutes on pause
      const task = tasks.find((t) => t.id === taskId);
      const addedMin = Math.floor(elapsedSeconds / 60);
      if (task && addedMin > 0) {
        await db.tasks.update(taskId, { actualMin: (task.actualMin || 0) + addedMin });
      }
      setActiveTimerTaskId(null);
      setElapsedSeconds(0);
    } else {
      if (activeTimerTaskId) {
        const prev = tasks.find((t) => t.id === activeTimerTaskId);
        const addedMin = Math.floor(elapsedSeconds / 60);
        if (prev && addedMin > 0) {
          await db.tasks.update(activeTimerTaskId, { actualMin: (prev.actualMin || 0) + addedMin });
        }
      }
      setActiveTimerTaskId(taskId);
      setElapsedSeconds(0);
    }
  };

  const handleCompleteTask = async (task: Task, rect?: DOMRect) => {
    if (!profile || task.completed) return;

    let finalActualMin = task.actualMin || task.estimatedMin;
    if (activeTimerTaskId === task.id) {
      finalActualMin = Math.max(
        1,
        (task.actualMin || 0) + Math.max(1, Math.round(elapsedSeconds / 60))
      );
      setActiveTimerTaskId(null);
      setElapsedSeconds(0);
    }

    lastClearTimeRef.current = Date.now();
    await db.tasks.update(task.id, {
      completed: true,
      completedAt: new Date().toISOString(),
      actualMin: finalActualMin,
    });

    // Check if all daily P1 quests are now cleared -> +1 FOR bonus
    const remainingP1 = tasks.filter(
      (t) => !t.completed && t.priority === 'P1' && t.id !== task.id
    );
    const bonusStats = remainingP1.length === 0 && task.priority === 'P1' ? { FOR: 1 } : undefined;

    const { updatedProfile, levelUpEvent, statGains } = applyXpGain(
      profile,
      task.xpReward,
      task.domain,
      bonusStats
    );
    await db.userProfile.put(updatedProfile);

    await db.xpHistory.add({
      id: `xph_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      date: today,
      xpEarned: task.xpReward,
      domain: task.domain,
      taskId: task.id,
      estimatedMin: task.estimatedMin,
      actualMin: finalActualMin,
      label: task.title,
    });

    const statText = formatStatGains(statGains);
    pushXpPopup(
      statText ? `+${task.xpReward} XP | ${statText}` : `+${task.xpReward} XP`,
      rect,
      'emerald'
    );

    if (levelUpEvent) {
      sfx.playLevelUp();
      void hapticLevelUp();
      setLevelUpEvent(levelUpEvent);
    } else {
      sfx.playClear();
      void hapticClear();
    }

    if (bonusStats?.FOR) {
      pushToast('P1 SWEEP COMPLETE', 'All P1 critical quests cleared! +1 FOR bonus granted.', 'crimson');
    }

    // Unlock skill node if linked
    if (task.skillNodeId) {
      await unlockDownstreamNodes(task.skillNodeId);
    }

    // Project milestone increment + artifact prompt
    if (task.projectMilestoneId) {
      const ms = milestones.find((m) => m.id === task.projectMilestoneId);
      const proj = ms ? projects.find((p) => p.id === ms.projectId) : undefined;
      if (ms && proj) {
        const nextCount = Math.min(ms.targetCount, ms.completedCount + 1);
        const nextPct = Math.round((nextCount / ms.targetCount) * 100);
        await db.milestones.update(ms.id, {
          completedCount: nextCount,
          progressPct: nextPct,
        });
        setArtifactPrompt({
          task,
          project: proj,
          milestone: { ...ms, completedCount: nextCount, progressPct: nextPct },
        });
      }
    }
  };

  const handleUncompleteTask = async (task: Task) => {
    await db.tasks.update(task.id, { completed: false, completedAt: undefined });
    pushToast('QUEST REOPENED', task.title, 'cyan');
  };

  const handleDeleteTask = async (taskId: string) => {
    if (activeTimerTaskId === taskId) {
      setActiveTimerTaskId(null);
      setElapsedSeconds(0);
    }
    await db.tasks.delete(taskId);
  };

  const handleSetFriction = async (taskId: string, reason: FrictionReason) => {
    await db.tasks.update(taskId, { frictionReason: reason });
    const entry = await db.xpHistory.where('taskId').equals(taskId).first();
    if (entry) {
      await db.xpHistory.update(entry.id, { frictionReason: reason });
    }
    pushToast('FRICTION LOGGED', `Tagged as ${reason} for weekly calibration.`, 'cyan');
  };

  const handleAutoSplit = async (task: Task) => {
    const subtasks = generateSplitSubtasks(task);
    await db.tasks.delete(task.id);
    await db.tasks.bulkAdd(subtasks);
    pushToast('QUEST AUTO-SPLIT', `Divided into ${subtasks.length} executable sub-quests.`, 'amber');
  };

  const handleCreateTask = async (task: Task) => {
    await db.tasks.add(task);
    pushToast('QUEST DEPLOYED', `${task.priority} · ${task.title}`, 'cyan');
  };

  const handleSavePreflight = async (log: PreflightLog) => {
    if (!profile) return;
    await db.preflightLogs.add(log);
    const { updatedProfile, levelUpEvent } = applyXpGain(
      { ...profile, capacityMode: log.calculatedMode },
      15,
      undefined,
      { VIT: 1 }
    );
    await db.userProfile.put(updatedProfile);
    pushXpPopup('+15 XP | +1 VIT', undefined, 'cyan');
    if (levelUpEvent) {
      sfx.playLevelUp();
      void hapticLevelUp();
      setLevelUpEvent(levelUpEvent);
    } else {
      sfx.playClear();
      void hapticClear();
    }
    pushToast(
      `PRE-FLIGHT LOCKED · ${CAPACITY_META[log.calculatedMode].badgeText}`,
      'Vitality +1. Guardrail updated.',
      'emerald'
    );
  };

  const handleQuizComplete = async (
    item: RetentionItem,
    scorePct: number,
    quality: RecallQuality
  ) => {
    if (!profile) return;
    const sm2 = reviewSM2(item, quality, scorePct);
    await db.retentionLedger.update(item.id, {
      intervalDays: sm2.intervalDays,
      easeFactor: sm2.easeFactor,
      reps: sm2.reps,
      nextReviewDate: sm2.nextReviewDate,
      lastScore: sm2.lastScore,
    });

    // Clear linked boss quest if present
    const linkedTask = tasks.find((t) => !t.completed && t.retentionId === item.id);
    if (linkedTask) {
      await db.tasks.update(linkedTask.id, {
        completed: true,
        completedAt: new Date().toISOString(),
        actualMin: linkedTask.estimatedMin,
      });
    }

    const xpEarned = calculateQuestXp(20, 'P1', 'quiz', scorePct);
    const { updatedProfile, levelUpEvent } = applyXpGain(profile, xpEarned, item.domain);
    await db.userProfile.put(updatedProfile);
    await db.xpHistory.add({
      id: `xph_quiz_${Date.now()}`,
      date: today,
      xpEarned,
      domain: item.domain,
      taskId: linkedTask?.id,
      estimatedMin: 20,
      actualMin: 18,
      frictionReason: 'CLEAN',
      label: `BOSS QUIZ: ${item.conceptTitle}`,
    });

    const statKey = getStatForDomain(item.domain);
    pushXpPopup(`+${xpEarned} XP | +1 ${statKey}`, undefined, 'violet');
    if (levelUpEvent) {
      sfx.playLevelUp();
      void hapticLevelUp();
      setLevelUpEvent(levelUpEvent);
    } else {
      sfx.playBossClear();
      void hapticClear();
    }

    pushToast(
      'BOSS DEFEATED',
      `${item.conceptTitle} (${scorePct}%) → Next review in ${sm2.intervalDays}d.`,
      'emerald'
    );
  };

  const handleAddNodeAsQuest = async (node: SkillNode) => {
    const task: Task = {
      id: `task_node_${node.id}_${Date.now()}`,
      title: `Skill Unlock: ${node.title}`,
      microDeliverable: node.description,
      priority: 'P2',
      domain: node.domain,
      skillNodeId: node.id,
      taskType: 'study',
      xpReward: node.xpReward,
      estimatedMin: 45,
      actualMin: 0,
      completed: false,
      createdAt: new Date().toISOString(),
      dueDate: today,
      tags: node.title.toLowerCase().split(/\s+/),
    };
    await db.tasks.add(task);
    pushToast('INJECTED TO BOARD', `${node.title} queued as P2 quest.`, 'cyan');
    setActiveView('QUESTS');
  };

  const handleCompleteNodeDirect = async (node: SkillNode) => {
    if (!profile || node.status === 'completed') return;
    await unlockDownstreamNodes(node.id);
    const { updatedProfile, levelUpEvent } = applyXpGain(profile, node.xpReward, node.domain);
    await db.userProfile.put(updatedProfile);
    await db.xpHistory.add({
      id: `xph_node_${Date.now()}`,
      date: today,
      xpEarned: node.xpReward,
      domain: node.domain,
      label: `Mastered: ${node.title}`,
    });
    if (levelUpEvent) {
      sfx.playLevelUp();
      void hapticLevelUp();
      setLevelUpEvent(levelUpEvent);
    } else {
      sfx.playClear();
      void hapticClear();
    }
    pushXpPopup(`+${node.xpReward} XP`, undefined, 'emerald');
  };

  const handleFolderSynced = async (
    folderId: string,
    patch: Partial<LinkedFolder>,
    newMaterials: SyllabusMaterial[]
  ) => {
    await db.linkedFolders.update(folderId, patch);
    if (newMaterials.length > 0) {
      await db.syllabusMaterials.bulkAdd(newMaterials);
    }
  };

  const handleInjectModuleQuest = async (mat: SyllabusMaterial) => {
    const task: Task = {
      id: `task_mat_${mat.id}_${Date.now()}`,
      title: `${mat.subject}: ${mat.moduleName} Q&A`,
      microDeliverable: `Review ${mat.generatedQA.length} parsed cards & key formulas.`,
      priority: mat.domain === 'SEM' || mat.domain === 'GATE' ? 'P1' : 'P2',
      domain: mat.domain,
      syllabusMaterialId: mat.id,
      taskType: 'qa',
      xpReward: calculateQuestXp(30, mat.domain === 'SEM' ? 'P1' : 'P2', 'qa'),
      estimatedMin: 30,
      actualMin: 0,
      completed: false,
      createdAt: new Date().toISOString(),
      dueDate: today,
      tags: mat.subject.toLowerCase().split(/\s+/),
    };
    await db.tasks.add(task);
    pushToast('MODULE INJECTED', `${mat.moduleName} added to Quest Board.`, 'emerald');
    setActiveView('QUESTS');
  };

  const handleApplyCalibration = async (
    newDailyCapacityMin: number,
    _selectedFriction: FrictionReason
  ) => {
    if (!profile) return;
    await db.userProfile.update(profile.id, {
      dailyCapacityMin: newDailyCapacityMin,
      lastCalibrationDate: today,
    });
    pushToast('CALIBRATION SAVED', `Daily budget set to ${newDailyCapacityMin} min.`, 'amber');
  };

  const handleSaveArtifact = async (label: string, ref: string) => {
    if (!artifactPrompt) return;
    const ms = await db.milestones.get(artifactPrompt.milestone.id);
    if (ms) {
      await db.milestones.update(ms.id, {
        artifacts: [
          ...ms.artifacts,
          { id: `art_${Date.now()}`, label, ref, addedAt: today },
        ],
      });
    }
    setArtifactPrompt(null);
    pushToast('ARTIFACT LINKED', `Saved "${label}" to Forge milestone.`, 'violet');
  };

  const handleExportData = async () => {
    const dump = {
      exportedAt: new Date().toISOString(),
      userProfile: await db.userProfile.toArray(),
      goals: await db.goals.toArray(),
      linkedFolders: await db.linkedFolders.toArray(),
      skillNodes: await db.skillNodes.toArray(),
      syllabusMaterials: await db.syllabusMaterials.toArray(),
      projects: await db.projects.toArray(),
      milestones: await db.milestones.toArray(),
      tasks: await db.tasks.toArray(),
      retentionLedger: await db.retentionLedger.toArray(),
      preflightLogs: await db.preflightLogs.toArray(),
      xpHistory: await db.xpHistory.toArray(),
    };
    const blob = new Blob([JSON.stringify(dump, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `focusflow-backup-${today}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast('BACKUP EXPORTED', `focusflow-backup-${today}.json downloaded.`, 'emerald');
  };

  const handleResetDemoData = async () => {
    await resetAndSeedDatabase();
    setActiveTimerTaskId(null);
    setElapsedSeconds(0);
    pushToast('SYSTEM RESET', 'Demo database re-seeded to initial state.', 'amber');
  };

  // Loading state
  if (!dbReady || !profile) {
    return (
      <div className="hud-grid-bg flex min-h-screen items-center justify-center bg-[#04060C] font-mono text-xs uppercase tracking-[0.2em] text-[#00E5FF]">
        [ BOOTING FOCUSFLOW // INDEXEDDB... ]
      </div>
    );
  }

  // Login Gate
  if (!authenticated) {
    return (
      <>
        {profile.uiPrefs.crtEnabled && <div className="crt-overlay" aria-hidden="true" />}
        <LoginView onAuthenticated={handleAuthenticated} />
      </>
    );
  }

  return (
    <div className="hud-grid-bg relative flex min-h-screen flex-col">
      {profile.uiPrefs.crtEnabled && <div className="crt-overlay" aria-hidden="true" />}

      <TopHudBar
        profile={profile}
        onCycleCapacity={handleCycleCapacity}
        onToggleSfx={() =>
          void handleUpdateProfile({
            uiPrefs: { ...profile.uiPrefs, sfxEnabled: !profile.uiPrefs.sfxEnabled },
          })
        }
        onOpenPreflight={() => setPreflightOpen(true)}
        activeTimerRunning={activeTimerTaskId !== null}
      />

      <div className="flex flex-1">
        <SidebarNav
          activeView={activeView}
          onSelect={setActiveView}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
          dueRetentionCount={dueRetentionCount}
          activeQuestCount={activeQuestCount}
        />

        <main className="mx-auto w-full max-w-[1280px] flex-1 px-3 pb-24 pt-4 md:px-5 md:pb-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeView}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
            >
              {activeView === 'QUESTS' && (
                <QuestsView
                  profile={profile}
                  tasks={tasks}
                  todayXp={todayXp}
                  projects={projects}
                  milestones={milestones}
                  calibrations={calibrations}
                  retentionItems={retentionItems}
                  activeTimerTaskId={activeTimerTaskId}
                  elapsedSeconds={elapsedSeconds}
                  onToggleTimer={(id) => void handleToggleTimer(id)}
                  onCompleteTask={(task, rect) => void handleCompleteTask(task, rect)}
                  onUncompleteTask={(task) => void handleUncompleteTask(task)}
                  onDeleteTask={(id) => void handleDeleteTask(id)}
                  onSetFriction={(id, reason) => void handleSetFriction(id, reason)}
                  onAutoSplit={(task) => void handleAutoSplit(task)}
                  onOpenAddModal={() => setAddModalOpen(true)}
                  onOpenPreflight={() => setPreflightOpen(true)}
                  onOpenQuiz={(item) => setActiveQuizItem(item)}
                  onJumpToForge={() => setActiveView('FORGE')}
                  onCycleCapacity={() => void handleCycleCapacity()}
                />
              )}

              {activeView === 'STATUS' && (
                <StatusView
                  profile={profile}
                  xpHistory={xpHistory}
                  calibrations={calibrations}
                  onOpenCalibration={() => setCalibrationOpen(true)}
                />
              )}

              {activeView === 'SKILL_TREE' && (
                <SkillTreeView
                  nodes={skillNodes}
                  onAddNodeAsQuest={handleAddNodeAsQuest}
                  onCompleteNode={handleCompleteNodeDirect}
                />
              )}

              {activeView === 'ARCHIVE' && (
                <ArchiveView
                  folders={folders}
                  materials={materials}
                  retentionItems={retentionItems}
                  onFolderSynced={handleFolderSynced}
                  onAddMaterial={async (mat) => {
                    await db.syllabusMaterials.add(mat);
                  }}
                  onInjectModuleQuest={handleInjectModuleQuest}
                  onOpenQuiz={(item) => setActiveQuizItem(item)}
                  onNotify={pushToast}
                />
              )}

              {activeView === 'FORGE' && (
                <ForgeView
                  profile={profile}
                  projects={projects}
                  milestones={milestones}
                  onCreateProject={async (p) => {
                    await db.projects.add(p);
                    pushToast('PROJECT REGISTERED', p.title, 'emerald');
                  }}
                  onCreateMilestone={async (m) => {
                    await db.milestones.add(m);
                    pushToast('MILESTONE ADDED', m.title, 'cyan');
                  }}
                  onIncrementMilestone={async (ms) => {
                    const nextCount = Math.min(ms.targetCount, ms.completedCount + 1);
                    const nextPct = Math.round((nextCount / ms.targetCount) * 100);
                    await db.milestones.update(ms.id, {
                      completedCount: nextCount,
                      progressPct: nextPct,
                    });
                    sfx.playClear();
                  }}
                  onUpdateProfile={handleUpdateProfile}
                  onReopenOnboarding={() => setShowOnboardingOverride(true)}
                  onTriggerTestNudge={() => dispatchNudge(true)}
                  onSnoozeNudge={() => {
                    void handleUpdateProfile({
                      notificationPrefs: {
                        ...profile.notificationPrefs,
                        snoozedUntil: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
                      },
                    });
                    pushToast('SNOOZED', 'System nudges paused for 60 minutes.', 'cyan');
                  }}
                  onExportData={handleExportData}
                  onResetDemoData={handleResetDemoData}
                  onSignOut={() => void handleSignOut()}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <MobileBottomNav
        activeView={activeView}
        onSelect={setActiveView}
        dueRetentionCount={dueRetentionCount}
      />

      {/* Onboarding Wizard */}
      {(!profile.onboardingCompleted || showOnboardingOverride) && (
        <OnboardingWizard
          profile={profile}
          goals={goals}
          folders={folders}
          onComplete={handleCompleteOnboarding}
          onSkip={handleSkipOnboarding}
        />
      )}

      {/* Modals */}
      <AddQuestModal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        projects={projects}
        milestones={milestones}
        onCreate={handleCreateTask}
      />

      <EveningPreflightModal
        open={preflightOpen}
        onClose={() => setPreflightOpen(false)}
        onSave={handleSavePreflight}
      />

      <CalibrationModal
        open={calibrationOpen}
        onClose={() => setCalibrationOpen(false)}
        calibrations={calibrations}
        currentDailyCapacityMin={profile.dailyCapacityMin}
        onApply={handleApplyCalibration}
      />

      <QuizModal
        item={activeQuizItem}
        onClose={() => setActiveQuizItem(null)}
        onComplete={handleQuizComplete}
      />

      <ArtifactModal
        open={artifactPrompt !== null}
        project={artifactPrompt?.project}
        milestone={artifactPrompt?.milestone}
        taskTitle={artifactPrompt?.task.title || ''}
        onSkip={() => setArtifactPrompt(null)}
        onSave={handleSaveArtifact}
      />

      <SystemAlert event={levelUpEvent} onDismiss={() => setLevelUpEvent(null)} />

      <HudToastStack
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
        popups={popups}
      />
    </div>
  );
};

export default App;
