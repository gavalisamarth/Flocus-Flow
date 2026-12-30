import type { CapacityMode, FixedBlock, Task, UpcomingExam } from '../types/models';

export const CAPACITY_META: Record<
  CapacityMode,
  {
    label: string;
    short: string;
    pct: string;
    color: string;
    next: CapacityMode;
    description: string;
  }
> = {
  normal: {
    label: 'Normal 100%',
    short: 'Normal',
    pct: '100%',
    color: 'var(--accent-success)',
    next: 'heavy',
    description: 'Full checklist active.',
  },
  heavy: {
    label: 'Heavy 70%',
    short: 'Heavy',
    pct: '70%',
    color: 'var(--accent-warning)',
    next: 'exam',
    description: 'P3 Quick Wins deferred to protect P1 tasks.',
  },
  exam: {
    label: 'Exam 40%',
    short: 'Exam',
    pct: '40%',
    color: 'var(--accent-p1)',
    next: 'normal',
    description: 'Heavy skill-tree tasks paused; reviews capped at 2/day.',
  },
};

export function evaluateCapacityMode(
  fixedBlocks: FixedBlock[],
  upcomingExams: UpcomingExam[],
  personalPlans: string[]
): { mode: CapacityMode; reason: string } {
  const fixedHours = fixedBlocks
    .filter((b) => b.active)
    .reduce((sum, b) => sum + Math.max(0, b.hours), 0);

  const urgentExam = upcomingExams.some(
    (e) => e.daysUntil <= 10 || (e.urgency === 'high' && e.daysUntil <= 21)
  );
  const lowEnergy = personalPlans.some((p) => p.toLowerCase().includes('low energy'));

  if (urgentExam || (lowEnergy && fixedHours >= 7)) {
    return {
      mode: 'exam',
      reason: urgentExam
        ? 'Urgent exam window detected. Deferring non-essential work and capping reviews at 2/day.'
        : 'Low energy combined with high schedule load. Focus only on core essentials.',
    };
  }

  if (fixedHours >= 7.5 || personalPlans.length >= 2 || lowEnergy) {
    return {
      mode: 'heavy',
      reason: 'Busy schedule detected. Deferring P3 Quick Wins to protect P1 priorities.',
    };
  }

  return {
    mode: 'normal',
    reason: 'Clear runway for tomorrow. Full checklist enabled.',
  };
}

export function filterTasksByCapacity(
  activeTasks: Task[],
  mode: CapacityMode
): { visible: Task[]; deferred: Task[] } {
  if (mode === 'normal') return { visible: activeTasks, deferred: [] };

  const visible: Task[] = [];
  const deferred: Task[] = [];
  let reviewCount = 0;

  for (const task of activeTasks) {
    if (mode === 'heavy') {
      if (task.priority === 'P3') deferred.push(task);
      else visible.push(task);
      continue;
    }

    // exam mode
    if (task.priority === 'P3') {
      deferred.push(task);
    } else if (task.taskType === 'review') {
      if (reviewCount < 2) {
        reviewCount += 1;
        visible.push(task);
      } else {
        deferred.push(task);
      }
    } else if (task.skillNodeId && task.priority !== 'P1') {
      deferred.push(task);
    } else {
      visible.push(task);
    }
  }

  return { visible, deferred };
}
