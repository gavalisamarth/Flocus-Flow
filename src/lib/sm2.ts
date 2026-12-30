import type { RetentionItem } from '../types/models';
import { addDays, toLocalDateKey } from './dateUtils';

export type RecallQuality = 1 | 3 | 4 | 5;

export interface SM2Result {
  intervalDays: number;
  easeFactor: number;
  reps: number;
  nextReviewDate: string;
  lastScore: number;
}

/**
 * SM-2 Spaced Repetition interval engine.
 * New concepts seed at intervalDays = 7, easeFactor = 2.5.
 * Successful reviews expand ~7d -> 30d -> 60d+.
 */
export function reviewSM2(item: RetentionItem, quality: RecallQuality, scorePct?: number): SM2Result {
  const today = toLocalDateKey();
  let easeFactor = item.easeFactor;
  let reps = item.reps;
  let intervalDays = item.intervalDays;

  if (quality < 3) {
    // Again: reset streak and review tomorrow
    reps = 0;
    intervalDays = 1;
    easeFactor = Math.max(1.3, easeFactor - 0.2);
  } else {
    reps += 1;
    if (reps === 1) {
      intervalDays = 7;
    } else if (reps === 2) {
      intervalDays = quality === 3 ? 18 : quality === 5 ? 36 : 30;
    } else if (reps === 3) {
      intervalDays = quality === 3 ? 42 : quality === 5 ? 75 : 60;
    } else {
      intervalDays = Math.round(intervalDays * easeFactor);
    }

    // Standard SM-2 ease adjustment
    easeFactor = easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
    easeFactor = Math.max(1.3, Math.min(3.0, Number(easeFactor.toFixed(2))));

    if (quality === 5) {
      intervalDays = Math.round(intervalDays * 1.15);
    } else if (quality === 3) {
      intervalDays = Math.max(3, Math.round(intervalDays * 0.8));
    }
  }

  const nextReviewDate = addDays(today, intervalDays);
  const lastScore =
    typeof scorePct === 'number'
      ? Math.round(scorePct)
      : quality === 1
        ? 30
        : quality === 3
          ? 65
          : quality === 4
            ? 85
            : 100;

  return {
    intervalDays,
    easeFactor,
    reps,
    nextReviewDate,
    lastScore,
  };
}

export function isDueTodayOrPast(nextReviewDate: string, today: string = toLocalDateKey()): boolean {
  return nextReviewDate <= today;
}

export function createInitialRetentionItem(params: {
  id: string;
  taskId?: string;
  conceptTitle: string;
  domain: RetentionItem['domain'];
  syllabusMaterialId?: string;
  questions?: RetentionItem['questions'];
}): RetentionItem {
  const today = toLocalDateKey();
  return {
    id: params.id,
    taskId: params.taskId,
    conceptTitle: params.conceptTitle,
    domain: params.domain,
    intervalDays: 7,
    easeFactor: 2.5,
    reps: 1,
    nextReviewDate: addDays(today, 7),
    syllabusMaterialId: params.syllabusMaterialId,
    questions: params.questions || [],
  };
}
