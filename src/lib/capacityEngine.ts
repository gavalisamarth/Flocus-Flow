import type { CapacityMode, FixedBlock, Task, UpcomingExam } from '../types/models';

export interface CapacityEvaluation {
  mode: CapacityMode;
  capacityPct: number;
  maxRetentionPerDay: number;
  trimP3: boolean;
  pauseHeavySkillNodes: boolean;
  reason: string;
}

export function evaluateCapacityMode(
  fixedBlocks: FixedBlock[],
  upcomingExams: UpcomingExam[],
  socialPlans: string[]
): CapacityEvaluation {
  const totalFixedHours = fixedBlocks
    .filter((b) => b.active)
    .reduce((sum, b) => sum + b.hours, 0);

  const imminentExam = upcomingExams.some(
    (e) => e.daysUntil <= 10 || (e.urgency === 'HIGH' && e.daysUntil <= 21)
  );
  const lowEnergy = socialPlans.some((p) => p.toLowerCase().includes('low energy'));
  const heavySocial = socialPlans.length >= 2 || (socialPlans.length >= 1 && !lowEnergy);

  if (imminentExam || (lowEnergy && totalFixedHours >= 7)) {
    return {
      mode: 'EXAM',
      capacityPct: 40,
      maxRetentionPerDay: 2,
      trimP3: true,
      pauseHeavySkillNodes: true,
      reason: imminentExam
        ? 'High-urgency exam detected within window. Heavy skill-tree nodes paused; retention capped at 2/day.'
        : 'Low energy combined with high fixed load. Protecting baseline momentum only.',
    };
  }

  if (totalFixedHours >= 7.5 || heavySocial || lowEnergy) {
    return {
      mode: 'HEAVY',
      capacityPct: 70,
      maxRetentionPerDay: 4,
      trimP3: true,
      pauseHeavySkillNodes: false,
      reason: 'High fixed or social load detected. Trimming P3 side quests to protect P1 critical execution.',
    };
  }

  return {
    mode: 'NORMAL',
    capacityPct: 100,
    maxRetentionPerDay: 10,
    trimP3: false,
    pauseHeavySkillNodes: false,
    reason: 'Clear runway detected. Full P1 / P2 / P3 quest mix unlocked.',
  };
}

export const CAPACITY_META: Record<
  CapacityMode,
  {
    label: string;
    pctText: string;
    badgeText: string;
    color: string;
    bg: string;
    border: string;
    next: CapacityMode;
    directive: string;
  }
> = {
  NORMAL: {
    label: 'NORMAL',
    pctText: '100%',
    badgeText: 'NORMAL 100%',
    color: '#00F5A0',
    bg: 'rgba(0, 245, 160, 0.12)',
    border: 'rgba(0, 245, 160, 0.45)',
    next: 'HEAVY',
    directive: 'Full quest deck active. Execute P1 → P2 → P3.',
  },
  HEAVY: {
    label: 'HEAVY LOAD',
    pctText: '70%',
    badgeText: 'HEAVY 70%',
    color: '#FFB703',
    bg: 'rgba(255, 183, 3, 0.12)',
    border: 'rgba(255, 183, 3, 0.48)',
    next: 'EXAM',
    directive: 'P3 side quests deferred to protect P1 critical objectives.',
  },
  EXAM: {
    label: 'EXAM / RECOVERY',
    pctText: '40%',
    badgeText: 'EXAM 40%',
    color: '#FF2A5F',
    bg: 'rgba(255, 42, 95, 0.14)',
    border: 'rgba(255, 42, 95, 0.52)',
    next: 'NORMAL',
    directive: 'Heavy skill-tree nodes paused. Retention capped at 2/day. Semester revision prioritized.',
  },
};

export function applyCapacityFilter(
  activeTasks: Task[],
  mode: CapacityMode
): {
  visibleTasks: Task[];
  deferredTasks: Task[];
} {
  if (mode === 'NORMAL') {
    return { visibleTasks: activeTasks, deferredTasks: [] };
  }

  let retentionShown = 0;
  const visibleTasks: Task[] = [];
  const deferredTasks: Task[] = [];

  for (const task of activeTasks) {
    if (mode === 'HEAVY') {
      if (task.priority === 'P3') {
        deferredTasks.push(task);
      } else {
        visibleTasks.push(task);
      }
      continue;
    }

    // EXAM mode
    if (task.priority === 'P3') {
      deferredTasks.push(task);
    } else if (task.taskType === 'quiz' && task.retentionId) {
      if (retentionShown < 2) {
        retentionShown += 1;
        visibleTasks.push(task);
      } else {
        deferredTasks.push(task);
      }
    } else if (task.skillNodeId && task.priority !== 'P1') {
      deferredTasks.push(task);
    } else {
      visibleTasks.push(task);
    }
  }

  return { visibleTasks, deferredTasks };
}
