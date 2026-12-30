import type { Domain, DomainCalibration, FrictionReason, Task, XpHistoryEntry } from '../types/models';
import { daysBetween, toLocalDateKey } from './dateUtils';
import { calculateQuestXp } from './rpgEngine';

const CLAMP_MIN = 0.7;
const CLAMP_MAX = 2.0;

function clampRatio(value: number): number {
  return Number(Math.max(CLAMP_MIN, Math.min(CLAMP_MAX, value)).toFixed(2));
}

function ratioForEntries(entries: XpHistoryEntry[]): number | null {
  const valid = entries.filter(
    (e) => typeof e.estimatedMin === 'number' && e.estimatedMin > 0 && typeof e.actualMin === 'number' && e.actualMin > 0
  );
  if (valid.length === 0) return null;
  const est = valid.reduce((sum, e) => sum + (e.estimatedMin || 0), 0);
  const act = valid.reduce((sum, e) => sum + (e.actualMin || 0), 0);
  return est > 0 ? act / est : null;
}

/**
 * Computes a 3-week weighted moving average Calibration Ratio (actual / estimated):
 * 50% current week (0-6 days ago), 30% prior week (7-13 days ago), 20% two weeks ago (14-20 days ago).
 * Clamped between 0.7x and 2.0x.
 */
export function computeDomainCalibrations(
  history: XpHistoryEntry[],
  today: string = toLocalDateKey()
): DomainCalibration[] {
  const domains: Domain[] = ['GATE', 'SEM', 'CYBER', 'AI'];

  return domains.map((domain) => {
    const domainEntries = history.filter(
      (e) =>
        e.domain === domain &&
        typeof e.estimatedMin === 'number' &&
        e.estimatedMin > 0 &&
        typeof e.actualMin === 'number' &&
        e.actualMin > 0
    );

    const week0 = domainEntries.filter((e) => {
      const diff = daysBetween(e.date, today);
      return diff >= 0 && diff <= 6;
    });
    const week1 = domainEntries.filter((e) => {
      const diff = daysBetween(e.date, today);
      return diff >= 7 && diff <= 13;
    });
    const week2 = domainEntries.filter((e) => {
      const diff = daysBetween(e.date, today);
      return diff >= 14 && diff <= 20;
    });

    const r0 = ratioForEntries(week0);
    const r1 = ratioForEntries(week1);
    const r2 = ratioForEntries(week2);

    const fallback = r0 ?? r1 ?? r2 ?? 1.0;
    const weighted = (r0 ?? fallback) * 0.5 + (r1 ?? fallback) * 0.3 + (r2 ?? fallback) * 0.2;
    const ratio = clampRatio(weighted);

    const sampleCount = week0.length + week1.length + week2.length;
    const allTimed = sampleCount > 0 ? [...week0, ...week1, ...week2] : domainEntries;
    const avgEstimatedMin =
      allTimed.length > 0
        ? Math.round(allTimed.reduce((s, e) => s + (e.estimatedMin || 0), 0) / allTimed.length)
        : 0;
    const avgActualMin =
      allTimed.length > 0
        ? Math.round(allTimed.reduce((s, e) => s + (e.actualMin || 0), 0) / allTimed.length)
        : 0;

    const frictionCounts: Record<FrictionReason, number> = {
      CLEAN: 0,
      DISTRACTED: 0,
      SCOPE: 0,
      ENERGY: 0,
    };
    for (const e of allTimed) {
      if (e.frictionReason) frictionCounts[e.frictionReason] += 1;
    }

    let topFriction: FrictionReason = 'CLEAN';
    let topCount = -1;
    (['SCOPE', 'DISTRACTED', 'ENERGY', 'CLEAN'] as FrictionReason[]).forEach((f) => {
      if (frictionCounts[f] > topCount) {
        topCount = frictionCounts[f];
        topFriction = f;
      }
    });

    return {
      domain,
      ratio,
      week0Ratio: clampRatio(r0 ?? fallback),
      week1Ratio: clampRatio(r1 ?? fallback),
      week2Ratio: clampRatio(r2 ?? fallback),
      sampleCount,
      avgEstimatedMin,
      avgActualMin,
      topFriction,
    };
  });
}

export function getCalibratedMinutes(
  estimatedMin: number,
  domain: Domain,
  calibrations: DomainCalibration[]
): number {
  const cal = calibrations.find((c) => c.domain === domain);
  const ratio = cal ? cal.ratio : 1.0;
  return Math.max(5, Math.round(estimatedMin * ratio));
}

export function needsAutoSplit(
  task: Task,
  calibrations: DomainCalibration[]
): boolean {
  if (task.completed) return false;
  return getCalibratedMinutes(task.estimatedMin, task.domain, calibrations) > 90;
}

export function generateSplitSubtasks(task: Task): Task[] {
  const partCount = task.estimatedMin >= 120 ? 3 : 2;
  const partMin = Math.max(25, Math.round(task.estimatedMin / partCount));
  const labels =
    partCount === 3
      ? ['Part 1/3: Concepts & Formula Sheet', 'Part 2/3: Core Problem Set', 'Part 3/3: Review & Verification']
      : ['Part 1/2: Core Execution Block', 'Part 2/2: Practice & Wrap-up'];

  return labels.map((label, idx) => ({
    ...task,
    id: `${task.id}_split_${idx + 1}_${Date.now()}`,
    title: `${task.title} — ${label}`,
    estimatedMin: partMin,
    actualMin: 0,
    xpReward: calculateQuestXp(partMin, task.priority, task.taskType),
    completed: false,
    completedAt: undefined,
    parentTaskId: task.id,
    createdAt: new Date().toISOString(),
  }));
}
