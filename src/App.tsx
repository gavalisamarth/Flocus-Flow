import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { computeGoalCalibrations, splitTaskIntoParts } from './lib/calibration';
import { CAPACITY_META } from './lib/capacityEngine';
import { isTimeInRange, makeId, toLocalDateKey } from './lib/dateUtils';
import {
  clearAllLocalData,
  db,
  deleteGoalAndCleanup,
  ensureDefaultProfile,
} from './lib/db';
import { generateSkillTreeForGoal, generateStarterTasksForGoal } from './lib/goalGenerator';
import {
  initNativeShell,
  registerBackButtonHandler,
  sendFocusNotification,
  syncNativeTheme,
} from './lib/native';
import { reviewSM2, type RecallQuality } from './lib/sm2';
import { authAdapter } from './services/authAdapter';
import type {
  FrictionReason,
  Goal,
  LinkedFolder,
  Milestone,
  NavView,
  PreflightLog,
  Priority,
  Project,
  RetentionItem,
  SessionRecord,
  SkillNode,
  Task,
  ToastItem,
  UserProfile,
} from './types/models';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AppHeader } from './components/layout/AppHeader';
import { MobileBottomNav } from './components/layout/MobileBottomNav';
import { SidebarNav } from './components/layout/SidebarNav';
import { ArtifactModal } from './components/modals/ArtifactModal';
import { LoginView } from './components/modals/LoginView';
import { OnboardingWizard } from './components/modals/OnboardingWizard';
import { PreFlightModal } from './components/modals/PreFlightModal';
import { QuizModal } from './components/modals/QuizModal';
import { TaskModal } from './components/modals/TaskModal';
import { ToastStack } from './components/ui/ToastStack';
import { GoalsView } from './views/GoalsView';
import { ProjectsView } from './views/ProjectsView';
import { SettingsView } from './views/SettingsView';
import { StudyHubView } from './views/StudyHubView';
import { TodayView } from './views/TodayView';

export const App: React.FC = () => {
  const [ready, setReady] = useState(false);
  const [activeView, setActiveView] = useState<NavView>('today');
  const [showOnboarding, setShowOnboarding] = useState(false);

  // Modals
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [preflightOpen, setPreflightOpen] = useState(false);
  const [quizItem, setQuizItem] = useState<RetentionItem | null>(null);
  const [artifactPrompt, setArtifactPrompt] = useState<{
    task: Task;
    project: Project;
    milestone: Milestone;
  } | null>(null);

  // Timer state
  const [activeTimerTaskId, setActiveTimerTaskId] = useState<string | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const lastCompletedRef = useRef<number>(0);

  // Toasts
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const notify = useCallback(
    (message: string, tone: ToastItem['tone'] = 'default') => {
      const id = makeId('toast');
      setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  // Boot DB
  useEffect(() => {
    void (async () => {
      const p = await ensureDefaultProfile();
      await initNativeShell(p.theme);
      setReady(true);
    })();
  }, []);

  // Reactive IndexedDB Queries
  const session = useLiveQuery(() => db.session.get('active'), []);
  const profile = useLiveQuery(() => db.profile.get('primary'), []);
  const goals = useLiveQuery(() => db.goals.toArray(), []) ?? [];
  const skillNodes = useLiveQuery(() => db.skillNodes.toArray(), []) ?? [];
  const folders = useLiveQuery(() => db.linkedFolders.toArray(), []) ?? [];
  const modules = useLiveQuery(() => db.syllabusModules.toArray(), []) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray(), []) ?? [];
  const milestones = useLiveQuery(() => db.milestones.toArray(), []) ?? [];
  const tasks = useLiveQuery(() => db.tasks.toArray(), []) ?? [];
  const reviews = useLiveQuery(() => db.retentionLedger.toArray(), []) ?? [];

  const today = toLocalDateKey();

  // Sync Dark / Light theme attribute + Android status bar
  useEffect(() => {
    const theme = profile?.theme || 'dark';
    document.documentElement.setAttribute('data-theme', theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#0B0D12' : '#F8FAFC');
    }
    void syncNativeTheme(theme);
  }, [profile?.theme]);

  // Android hardware back button: close open modals before exiting
  useEffect(() => {
    return registerBackButtonHandler(() => {
      if (artifactPrompt) {
        setArtifactPrompt(null);
        return true;
      }
      if (quizItem) {
        setQuizItem(null);
        return true;
      }
      if (preflightOpen) {
        setPreflightOpen(false);
        return true;
      }
      if (taskModalOpen) {
        setTaskModalOpen(false);
        setEditingTask(null);
        return true;
      }
      if (activeView !== 'today') {
        setActiveView('today');
        return true;
      }
      return false;
    });
  }, [artifactPrompt, quizItem, preflightOpen, taskModalOpen, activeView]);

  // Safe task timer interval (no drift/leak)
  useEffect(() => {
    if (!activeTimerTaskId) return;
    const startMs = Date.now();
    const id = window.setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - startMs) / 1000));
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeTimerTaskId]);

  const calibrations = useMemo(
    () => computeGoalCalibrations(goals, tasks, today),
    [goals, tasks, today]
  );

  const dueReviewCount = useMemo(
    () => reviews.filter((r) => r.nextReviewDate <= today).length,
    [reviews, today]
  );

  const activeTaskCount = useMemo(
    () => tasks.filter((t) => !t.completed).length,
    [tasks]
  );

  const dispatchNudge = useCallback(
    (force = false) => {
      if (!profile) return;
      if (!force) {
        if (!profile.notificationsEnabled) return;
        const now = new Date();
        const mins = now.getHours() * 60 + now.getMinutes();
        if (isTimeInRange(mins, profile.quietHours.start, profile.quietHours.end)) return;
        if (activeTimerTaskId) return;
        if (Date.now() - lastCompletedRef.current < 20 * 60 * 1000) return;
        if (profile.snoozedUntil && new Date(profile.snoozedUntil).getTime() > Date.now()) return;
      }
      const msg = 'Focus check: pick one task and make quiet progress.';
      notify(msg, 'default');
      void sendFocusNotification('FocusFlow', msg);
    },
    [profile, activeTimerTaskId, notify]
  );

  // Opt-in hourly nudge timer
  useEffect(() => {
    if (!profile?.notificationsEnabled) return;
    const id = window.setInterval(
      () => dispatchNudge(false),
      (profile.notificationIntervalMin || 60) * 60 * 1000
    );
    return () => window.clearInterval(id);
  }, [profile?.notificationsEnabled, profile?.notificationIntervalMin, dispatchNudge]);

  // Handlers
  const handleLogin = async (newSession: SessionRecord) => {
    try {
      await db.session.put(newSession);
      await ensureDefaultProfile();
    } catch {
      notify('Could not save session.', 'danger');
    }
  };

  const handleSignOut = async () => {
    try {
      await authAdapter.signOut();
      await db.session.delete('active');
      setActiveTimerTaskId(null);
      setElapsedSeconds(0);
    } catch {
      notify('Sign out error.', 'danger');
    }
  };

  const handleUpdateProfile = async (patch: Partial<UserProfile>) => {
    try {
      await db.profile.update('primary', patch);
    } catch {
      notify('Could not update settings.', 'danger');
    }
  };

  const handleCompleteOnboarding = async (payload: {
    profilePatch: Partial<UserProfile>;
    goals: Goal[];
    folders: LinkedFolder[];
  }) => {
    try {
      await db.profile.update('primary', payload.profilePatch);
      if (payload.goals.length > 0) {
        await db.goals.bulkPut(payload.goals);
        const allNodes: SkillNode[] = [];
        const allTasks: Task[] = [];
        for (const goal of payload.goals) {
          const nodes = generateSkillTreeForGoal(goal);
          allNodes.push(...nodes);
          allTasks.push(...generateStarterTasksForGoal(goal, nodes));
        }
        if (allNodes.length > 0) await db.skillNodes.bulkPut(allNodes);
        if (allTasks.length > 0) await db.tasks.bulkPut(allTasks);
      }
      if (payload.folders.length > 0) {
        await db.linkedFolders.bulkPut(payload.folders);
      }
      setShowOnboarding(false);
      setActiveView('today');
      notify('Workspace ready.', 'success');
    } catch {
      notify('Failed to save onboarding setup.', 'danger');
    }
  };

  const handleSkipOnboarding = async () => {
    await handleUpdateProfile({ onboardingCompleted: true });
    setShowOnboarding(false);
  };

  const handleCycleCapacity = async () => {
    if (!profile) return;
    const next = CAPACITY_META[profile.capacityMode].next;
    await handleUpdateProfile({ capacityMode: next });
    notify(`Mode: ${CAPACITY_META[next].label}`);
  };

  const handleToggleTimer = async (taskId: string) => {
    try {
      if (activeTimerTaskId === taskId) {
        const task = tasks.find((t) => t.id === taskId);
        const added = Math.floor(elapsedSeconds / 60);
        if (task && added > 0) {
          await db.tasks.update(taskId, { actualMin: (task.actualMin || 0) + added });
        }
        setActiveTimerTaskId(null);
        setElapsedSeconds(0);
      } else {
        if (activeTimerTaskId) {
          const prev = tasks.find((t) => t.id === activeTimerTaskId);
          const added = Math.floor(elapsedSeconds / 60);
          if (prev && added > 0) {
            await db.tasks.update(activeTimerTaskId, { actualMin: (prev.actualMin || 0) + added });
          }
        }
        setActiveTimerTaskId(taskId);
        setElapsedSeconds(0);
      }
    } catch {
      notify('Timer update failed.', 'danger');
    }
  };

  const handleSaveTask = async (task: Task, isEdit: boolean) => {
    try {
      if (isEdit) {
        await db.tasks.put(task);
        notify('Task updated.', 'success');
      } else {
        await db.tasks.add(task);
        notify('Task added.', 'success');
      }
    } catch {
      notify('Could not save task.', 'danger');
    }
  };

  const handleCompleteTask = async (task: Task) => {
    try {
      let actualMin = task.actualMin || task.estimatedMin;
      if (activeTimerTaskId === task.id) {
        actualMin = Math.max(1, (task.actualMin || 0) + Math.max(1, Math.round(elapsedSeconds / 60)));
        setActiveTimerTaskId(null);
        setElapsedSeconds(0);
      }
      lastCompletedRef.current = Date.now();
      await db.tasks.update(task.id, {
        completed: true,
        completedAt: new Date().toISOString(),
        actualMin,
      });

      // Mark linked skill node completed & unlock next tier
      if (task.skillNodeId) {
        const node = await db.skillNodes.get(task.skillNodeId);
        if (node && node.status !== 'completed') {
          await handleToggleNodeStatus(node, true);
        }
      }

      // Increment linked project milestone & offer artifact prompt
      if (task.projectMilestoneId) {
        const ms = milestones.find((m) => m.id === task.projectMilestoneId);
        const proj = ms ? projects.find((p) => p.id === ms.projectId) : undefined;
        if (ms && proj) {
          const completedCount = Math.min(ms.targetCount, ms.completedCount + 1);
          const progressPct = Math.round((completedCount / ms.targetCount) * 100);
          await db.milestones.update(ms.id, { completedCount, progressPct });
          setArtifactPrompt({ task, project: proj, milestone: { ...ms, completedCount, progressPct } });
        }
      }
      notify('Task completed.', 'success');
    } catch {
      notify('Could not complete task.', 'danger');
    }
  };

  const handleToggleNodeStatus = async (node: SkillNode, forceComplete = false) => {
    const nextStatus = forceComplete
      ? 'completed'
      : node.status === 'completed'
        ? 'unlocked'
        : 'completed';
    await db.skillNodes.update(node.id, { status: nextStatus });

    if (nextStatus === 'completed') {
      const siblings = await db.skillNodes.where('goalId').equals(node.goalId).toArray();
      const map = new Map(siblings.map((n) => [n.id, n]));
      map.set(node.id, { ...node, status: 'completed' });
      for (const s of siblings) {
        if (s.status === 'locked' && s.prerequisites.length > 0) {
          if (s.prerequisites.every((pid) => map.get(pid)?.status === 'completed')) {
            await db.skillNodes.update(s.id, { status: 'unlocked' });
          }
        }
      }
    }
  };

  const handleAddGoal = async (goal: Goal) => {
    try {
      await db.goals.add(goal);
      const nodes = generateSkillTreeForGoal(goal);
      const starters = generateStarterTasksForGoal(goal, nodes);
      if (nodes.length > 0) await db.skillNodes.bulkAdd(nodes);
      if (starters.length > 0) await db.tasks.bulkAdd(starters);
      notify(`Added "${goal.title}" with roadmap.`, 'success');
    } catch {
      notify('Could not add goal.', 'danger');
    }
  };

  const handleQuizRate = async (item: RetentionItem, rating: RecallQuality, scorePct: number) => {
    try {
      const upd = reviewSM2(item, rating, scorePct);
      await db.retentionLedger.update(item.id, {
        intervalDays: upd.intervalDays,
        easeFactor: upd.easeFactor,
        reps: upd.reps,
        nextReviewDate: upd.nextReviewDate,
        lastScore: upd.lastScore,
      });
      const linked = tasks.find((t) => !t.completed && t.retentionId === item.id);
      if (linked) {
        await db.tasks.update(linked.id, { completed: true, completedAt: new Date().toISOString() });
      }
      notify(`Scheduled next review in ${upd.intervalDays}d.`, 'success');
    } catch {
      notify('Could not save review.', 'danger');
    }
  };

  const handleSavePreflight = async (log: PreflightLog) => {
    try {
      await db.preflightLogs.add(log);
      await handleUpdateProfile({
        capacityMode: log.calculatedMode,
        lastPreflightDate: log.date,
      });
      notify(`Applied ${CAPACITY_META[log.calculatedMode].label}.`, 'success');
    } catch {
      notify('Could not save Pre-Flight check.', 'danger');
    }
  };

  // Loading state
  if (!ready || profile === undefined) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas text-xs text-muted">
        Loading FocusFlow…
      </div>
    );
  }

  // Mandatory Entry Gate: Login Screen
  if (!session) {
    return (
      <ErrorBoundary sectionName="Login">
        <LoginView onLogin={handleLogin} />
        <ToastStack
          toasts={toasts}
          onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
        />
      </ErrorBoundary>
    );
  }

  // Dynamic 4-step Onboarding Wizard
  if (!profile.onboardingCompleted || showOnboarding) {
    return (
      <ErrorBoundary sectionName="Onboarding">
        <OnboardingWizard
          profile={profile}
          onComplete={handleCompleteOnboarding}
          onSkip={handleSkipOnboarding}
        />
        <ToastStack
          toasts={toasts}
          onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
        />
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary sectionName="FocusFlow">
      <div className="flex min-h-screen w-full min-w-0 bg-canvas">
        <SidebarNav
          activeView={activeView}
          onSelect={setActiveView}
          activeTaskCount={activeTaskCount}
          dueReviewCount={dueReviewCount}
          userName={session.displayName}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <AppHeader
            activeView={activeView}
            capacityMode={profile.capacityMode}
            onCycleCapacity={() => void handleCycleCapacity()}
            onOpenPreflight={() => setPreflightOpen(true)}
            onOpenAddTask={() => {
              setEditingTask(null);
              setTaskModalOpen(true);
            }}
          />

          <main className="mx-auto w-full min-w-0 max-w-4xl flex-1 px-4 pb-24 pt-5 md:px-6 md:pb-10">
            {activeView === 'today' && (
              <ErrorBoundary sectionName="Today">
                <TodayView
                  profile={profile}
                  goals={goals}
                  tasks={tasks}
                  projects={projects}
                  milestones={milestones}
                  calibrations={calibrations}
                  retentionItems={reviews}
                  activeTimerTaskId={activeTimerTaskId}
                  elapsedSeconds={elapsedSeconds}
                  onToggleTimer={(id) => void handleToggleTimer(id)}
                  onCompleteTask={(t) => void handleCompleteTask(t)}
                  onUncompleteTask={(t) =>
                    void db.tasks.update(t.id, { completed: false, completedAt: undefined })
                  }
                  onEditTask={(t) => {
                    setEditingTask(t);
                    setTaskModalOpen(true);
                  }}
                  onMovePriority={(t, p: Priority) => void db.tasks.update(t.id, { priority: p })}
                  onDeleteTask={(id) => void db.tasks.delete(id)}
                  onSplitTask={(t) => {
                    const parts = splitTaskIntoParts(t);
                    void db.tasks.delete(t.id).then(() => db.tasks.bulkAdd(parts));
                    notify(`Split into ${parts.length} smaller tasks.`, 'success');
                  }}
                  onSetFriction={(id, reason: FrictionReason) => {
                    void db.tasks.update(id, { frictionReason: reason });
                    notify('Feedback logged.');
                  }}
                  onOpenQuiz={setQuizItem}
                  onOpenAddTask={() => {
                    setEditingTask(null);
                    setTaskModalOpen(true);
                  }}
                  onGoToGoals={() => setActiveView('goals')}
                />
              </ErrorBoundary>
            )}

            {activeView === 'goals' && (
              <ErrorBoundary sectionName="Goals">
                <GoalsView
                  goals={goals}
                  skillNodes={skillNodes}
                  onAddGoal={handleAddGoal}
                  onUpdateGoal={async (id, patch) => {
                    await db.goals.update(id, patch);
                  }}
                  onDeleteGoal={async (id) => {
                    await deleteGoalAndCleanup(id);
                    notify('Goal removed.');
                  }}
                  onSendNodeToToday={async (node, goal) => {
                    await db.tasks.add({
                      id: makeId('task'),
                      goalId: goal.id,
                      title: node.title,
                      notes: node.description,
                      priority: goal.priority === 'high' ? 'P1' : 'P2',
                      taskType: 'study',
                      skillNodeId: node.id,
                      estimatedMin: 35,
                      actualMin: 0,
                      completed: false,
                      createdAt: new Date().toISOString(),
                      dueDate: today,
                    });
                    notify('Sent to Today.', 'success');
                  }}
                  onToggleNodeStatus={(n) => handleToggleNodeStatus(n)}
                  onAddCustomNode={async (n) => {
                    await db.skillNodes.add(n);
                  }}
                  onUpdateNodeTitle={async (id, title) => {
                    await db.skillNodes.update(id, { title });
                  }}
                  onDeleteNode={async (id) => {
                    await db.skillNodes.delete(id);
                  }}
                />
              </ErrorBoundary>
            )}

            {activeView === 'study' && (
              <ErrorBoundary sectionName="Study Hub">
                <StudyHubView
                  goals={goals}
                  folders={folders}
                  modules={modules}
                  reviews={reviews}
                  onAddFolder={async (f) => {
                    await db.linkedFolders.add(f);
                    notify('Folder linked.', 'success');
                  }}
                  onDeleteFolder={async (id) => {
                    await db.linkedFolders.delete(id);
                  }}
                  onFolderSynced={async (id, patch, newMods) => {
                    await db.linkedFolders.update(id, patch);
                    if (newMods.length > 0) await db.syllabusModules.bulkAdd(newMods);
                  }}
                  onAddModule={async (m) => {
                    await db.syllabusModules.add(m);
                  }}
                  onDeleteModule={async (id) => {
                    await db.syllabusModules.delete(id);
                  }}
                  onAddModuleToToday={async (m) => {
                    await db.tasks.add({
                      id: makeId('task'),
                      goalId: m.goalId || undefined,
                      title: `${m.subject}: ${m.moduleName}`,
                      notes: `Review ${m.qaItems.length} Q&A cards.`,
                      priority: 'P1',
                      taskType: 'qa',
                      syllabusModuleId: m.id,
                      estimatedMin: 30,
                      actualMin: 0,
                      completed: false,
                      createdAt: new Date().toISOString(),
                      dueDate: today,
                    });
                    notify('Added to Today.', 'success');
                  }}
                  onOpenQuiz={setQuizItem}
                  onAddReview={async (r) => {
                    await db.retentionLedger.add(r);
                    notify('Review concept added.', 'success');
                  }}
                  onNotify={notify}
                />
              </ErrorBoundary>
            )}

            {activeView === 'projects' && (
              <ErrorBoundary sectionName="Projects">
                <ProjectsView
                  projects={projects}
                  milestones={milestones}
                  onAddProject={async (p) => {
                    await db.projects.add(p);
                    notify('Project created.', 'success');
                  }}
                  onUpdateProject={async (id, patch) => {
                    await db.projects.update(id, patch);
                  }}
                  onDeleteProject={async (id) => {
                    await db.projects.delete(id);
                    await db.milestones.where('projectId').equals(id).delete();
                    notify('Project removed.');
                  }}
                  onAddMilestone={async (m) => {
                    await db.milestones.add(m);
                  }}
                  onIncrementMilestone={async (ms) => {
                    const completedCount = Math.min(ms.targetCount, ms.completedCount + 1);
                    const progressPct = Math.round((completedCount / ms.targetCount) * 100);
                    await db.milestones.update(ms.id, { completedCount, progressPct });
                  }}
                  onDeleteMilestone={async (id) => {
                    await db.milestones.delete(id);
                  }}
                />
              </ErrorBoundary>
            )}

            {activeView === 'settings' && (
              <ErrorBoundary sectionName="Settings">
                <SettingsView
                  session={session}
                  profile={profile}
                  calibrations={calibrations}
                  onUpdateProfile={handleUpdateProfile}
                  onTestNudge={() => dispatchNudge(true)}
                  onRerunOnboarding={() => setShowOnboarding(true)}
                  onSignOut={handleSignOut}
                  onResetAllData={async () => {
                    await clearAllLocalData();
                    setActiveTimerTaskId(null);
                    setElapsedSeconds(0);
                    setActiveView('today');
                    notify('Local data cleared.');
                  }}
                  onNotify={notify}
                />
              </ErrorBoundary>
            )}
          </main>
        </div>

        <MobileBottomNav
          activeView={activeView}
          onSelect={setActiveView}
          dueReviewCount={dueReviewCount}
        />

        <TaskModal
          open={taskModalOpen}
          editingTask={editingTask}
          goals={goals}
          projects={projects}
          milestones={milestones}
          onClose={() => {
            setTaskModalOpen(false);
            setEditingTask(null);
          }}
          onSave={handleSaveTask}
        />

        <PreFlightModal
          open={preflightOpen}
          onClose={() => setPreflightOpen(false)}
          onSave={handleSavePreflight}
        />

        <QuizModal
          item={quizItem}
          onClose={() => setQuizItem(null)}
          onRate={handleQuizRate}
        />

        <ArtifactModal
          open={artifactPrompt !== null}
          project={artifactPrompt?.project}
          milestone={artifactPrompt?.milestone}
          defaultLabel={artifactPrompt?.task.title || ''}
          onSkip={() => setArtifactPrompt(null)}
          onSave={async (label, ref) => {
            if (!artifactPrompt) return;
            const ms = await db.milestones.get(artifactPrompt.milestone.id);
            if (ms) {
              await db.milestones.update(ms.id, {
                artifacts: [...ms.artifacts, { id: makeId('art'), label, ref, addedAt: today }],
              });
            }
            setArtifactPrompt(null);
            notify('Artifact saved.', 'success');
          }}
        />

        <ToastStack
          toasts={toasts}
          onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
        />
      </div>
    </ErrorBoundary>
  );
};

export default App;
