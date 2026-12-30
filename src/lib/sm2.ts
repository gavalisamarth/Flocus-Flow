import type { RetentionItem } from '../types/models';
import { addDays, toLocalDateKey } from './dateUtils';

export type RecallQuality = 'again' | 'hard' | 'good' | 'easy';

export interface SM2Update {
  intervalDays: number;
  easeFactor: number;
  reps: number;
  nextReviewDate: string;
  lastScore: number;
}

/**
 * SM-2 Spaced Repetition engine.
 * Initial interval: 7d -> 30d -> 60d (ease factor clamped 1.3 - 2.5).
 */
export function reviewSM2(item: RetentionItem, rating: RecallQuality, scorePct?: number): SM2Update {
  const today = toLocalDateKey();
  const qualityMap: Record<RecallQuality, number> = {
    again: 1,
    hard: 3,
    good: 4,
    easy: 5,
  };
  const q = qualityMap[rating];

  let ease = item.easeFactor;
  let reps = item.reps;
  let interval = item.intervalDays;

  if (q < 3) {
    reps = 0;
    interval = 1;
    ease = Math.max(1.3, ease - 0.2);
  } else {
    reps += 1;
    if (reps === 1) {
      interval = 7;
    } else if (reps === 2) {
      interval = rating === 'hard' ? 18 : rating === 'easy' ? 35 : 30;
    } else if (reps === 3) {
      interval = rating === 'hard' ? 42 : rating === 'easy' ? 72 : 60;
    } else {
      interval = Math.round(interval * ease);
    }

    ease = ease + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
    ease = Math.max(1.3, Math.min(2.5, Number(ease.toFixed(2))));

    if (rating === 'easy') interval = Math.round(interval * 1.15);
    if (rating === 'hard') interval = Math.max(3, Math.round(interval * 0.8));
  }

  const lastScore =
    typeof scorePct === 'number'
      ? Math.round(scorePct)
      : rating === 'again'
        ? 30
        : rating === 'hard'
          ? 65
          : rating === 'good'
            ? 85
            : 100;

  return {
    intervalDays: interval,
    easeFactor: ease,
    reps,
    nextReviewDate: addDays(today, interval),
    lastScore,
  };
}

export function isDueTodayOrPast(nextReviewDate: string, today: string = toLocalDateKey()): boolean {
  return nextReviewDate <= today;
}
