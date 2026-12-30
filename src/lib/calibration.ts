import type { Goal, GoalCalibration, Task } from '../types/models';
import { daysBetween, makeId, toLocalDateKey } from './dateUtils';

const MIN_RATIO = 0.7;
const MAX_RATIO = 2.0;

function clamp(v: number): number {
  return Number(Math.max(MIN_RATIO, Math.min(MAX_RATIO, v)).toFixed(2));
}

function calcRatio(tasks: Task[]): number | null {
  const timed = tasks.filter((t) => t.estimatedMin > 0 && t.actualMin > 0);
  if (timed.length === 0) return null;
  const est = timed.reduce((s, t) => s + t.estimatedMin, 0);
  const act = timed.reduce((s, t) => s + t.actualMin, 0);
  return est > 0 ? act / est : null;
}

/**
 * 3-week weighted moving average (50% current, 30% prior, 20% two weeks ago),
 * clamped safely between 0.7x and 2.0x.
 */
export function computeGoalCalibrations(
  goals: Goal[],
  tasks: Task[],
  today: string = toLocalDateKey()
): GoalCalibration[] {
  return goals.map((goal) => {
    const completed = tasks.filter(
      (t) =>
        t.completed &&
        t.goalId === goal.id &&
        t.completedAt &&
        t.estimatedMin > 0 &&
        t.actualMin > 0
    );

    const w0 = completed.filter((t) => {
      const diff = daysBetween((t.completedAt || '').slice(0, 10), today);
      return diff >= 0 && diff <= 6;
    });
    const w1 = completed.filter((t) => {
      const diff = daysBetween((t.completedAt || '').slice(0, 10), today);
      return diff >= 7 && diff <= 13;
    });
    const w2 = completed.filter((t) => {
      const diff = daysBetween((t.completedAt || '').slice(0, 10), today);
      return diff >= 14 && diff <= 20;
    });

    const r0 = calcRatio(w0);
    const r1 = calcRatio(w1);
    const r2 = calcRatio(w2);
    const fallback = r0 ?? r1 ?? r2 ?? 1.0;

    const weighted = (r0 ?? fallback) * 0.5 + (r1 ?? fallback) * 0.3 + (r2 ?? fallback) * 0.2;
    const allTimed = [...w0, ...w1, ...w2];
    const avgEst =
      allTimed.length > 0
        ? Math.round(allTimed.reduce((s, t) => s + t.estimatedMin, 0) / allTimed.length)
        : 0;
    const avgAct =
      allTimed.length > 0
        ? Math.round(allTimed.reduce((s, t) => s + t.actualMin, 0) / allTimed.length)
        : 0;

    return {
      goalId: goal.id,
      goalTitle: goal.title,
      color: goal.color,
      ratio: clamp(weighted),
      week0Ratio: clamp(r0 ?? fallback),
      week1Ratio: clamp(r1 ?? fallback),
      week2Ratio: clamp(r2 ?? fallback),
      sampleCount: allTimed.length,
      avgEstimatedMin: avgEst,
      avgActualMin: avgAct,
    };
  });
}

export function getCalibratedMinutes(
  task: Pick<Task, 'estimatedMin' | 'goalId'>,
  calibrations: GoalCalibration[]
): number {
  const cal = calibrations.find((c) => c.goalId === task.goalId);
  return Math.max(5, Math.round(task.estimatedMin * (cal ? cal.ratio : 1.0)));
}

export function needsSplit(task: Task, calibrations: GoalCalibration[]): boolean {
  if (task.completed) return false;
  return getCalibratedMinutes(task, calibrations) > 90;
}

export function splitTaskIntoParts(task: Task): Task[] {
  const parts = task.estimatedMin >= 120 ? 3 : 2;
  const est = Math.max(20, Math.round(task.estimatedMin / parts));
  return Array.from({ length: parts }, (_, i) => ({
    ...task,
    id: makeId('task'),
    title: `${task.title} (Part ${i + 1}/${parts})`,
    estimatedMin: est,
    actualMin: 0,
    completed: false,
    completedAt: undefined,
    createdAt: new Date().toISOString(),
  }));
}
