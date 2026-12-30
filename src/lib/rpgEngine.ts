import type {
  CapacityMode,
  Domain,
  HunterRank,
  HunterStats,
  LevelUpEvent,
  Priority,
  TaskType,
  UserProfile,
} from '../types/models';

export function xpForNextLevel(level: number): number {
  return Math.round(150 * Math.pow(Math.max(1, level), 1.35));
}

export const RANK_ORDER: HunterRank[] = [
  'E-Rank',
  'D-Rank',
  'C-Rank',
  'B-Rank',
  'A-Rank',
  'S-Rank',
  'NATIONAL LEVEL',
];

export function getRankForLevel(level: number): HunterRank {
  if (level >= 90) return 'NATIONAL LEVEL';
  if (level >= 70) return 'S-Rank';
  if (level >= 50) return 'A-Rank';
  if (level >= 35) return 'B-Rank';
  if (level >= 20) return 'C-Rank';
  if (level >= 10) return 'D-Rank';
  return 'E-Rank';
}

export const RANK_STYLES: Record<
  HunterRank,
  { color: string; bg: string; border: string; glow: string; label: string }
> = {
  'E-Rank': {
    color: '#7B8FA6',
    bg: 'rgba(123, 143, 166, 0.14)',
    border: 'rgba(123, 143, 166, 0.45)',
    glow: 'none',
    label: 'E-RANK',
  },
  'D-Rank': {
    color: '#00F5A0',
    bg: 'rgba(0, 245, 160, 0.14)',
    border: 'rgba(0, 245, 160, 0.5)',
    glow: '0 0 12px rgba(0, 245, 160, 0.28)',
    label: 'D-RANK',
  },
  'C-Rank': {
    color: '#00E5FF',
    bg: 'rgba(0, 229, 255, 0.14)',
    border: 'rgba(0, 229, 255, 0.55)',
    glow: '0 0 12px rgba(0, 229, 255, 0.3)',
    label: 'C-RANK',
  },
  'B-Rank': {
    color: '#3B82F6',
    bg: 'rgba(59, 130, 246, 0.16)',
    border: 'rgba(59, 130, 246, 0.6)',
    glow: '0 0 14px rgba(59, 130, 246, 0.35)',
    label: 'B-RANK',
  },
  'A-Rank': {
    color: '#9D4EDD',
    bg: 'rgba(157, 78, 221, 0.18)',
    border: 'rgba(157, 78, 221, 0.6)',
    glow: '0 0 14px rgba(157, 78, 221, 0.38)',
    label: 'A-RANK',
  },
  'S-Rank': {
    color: '#FF2A5F',
    bg: 'rgba(255, 42, 95, 0.18)',
    border: 'rgba(255, 183, 3, 0.75)',
    glow: '0 0 16px rgba(255, 42, 95, 0.45)',
    label: 'S-RANK',
  },
  'NATIONAL LEVEL': {
    color: '#04060C',
    bg: 'transparent',
    border: 'rgba(0, 229, 255, 0.9)',
    glow: '0 0 20px rgba(0, 229, 255, 0.55)',
    label: 'NATIONAL LEVEL',
  },
};

export const DOMAIN_META: Record<
  Domain,
  { label: string; short: string; color: string; bg: string; border: string; stat: keyof HunterStats }
> = {
  GATE: {
    label: 'GATE IN',
    short: 'GATE',
    color: '#00E5FF',
    bg: 'rgba(0, 229, 255, 0.12)',
    border: 'rgba(0, 229, 255, 0.42)',
    stat: 'INT',
  },
  SEM: {
    label: 'SEMESTER',
    short: 'SEM',
    color: '#FFB703',
    bg: 'rgba(255, 183, 3, 0.12)',
    border: 'rgba(255, 183, 3, 0.42)',
    stat: 'INT',
  },
  CYBER: {
    label: 'CYBERSECURITY',
    short: 'CYBER',
    color: '#00F5A0',
    bg: 'rgba(0, 245, 160, 0.12)',
    border: 'rgba(0, 245, 160, 0.42)',
    stat: 'SEC',
  },
  AI: {
    label: 'AI / ML',
    short: 'AI',
    color: '#9D4EDD',
    bg: 'rgba(157, 78, 221, 0.14)',
    border: 'rgba(157, 78, 221, 0.46)',
    stat: 'ARC',
  },
};

export const PRIORITY_MULTIPLIER: Record<Priority, number> = {
  P1: 1.5,
  P2: 1.0,
  P3: 0.6,
};

export const TYPE_MULTIPLIER: Record<TaskType, number> = {
  study: 1.0,
  qa: 1.0,
  quiz: 1.4,
  project: 1.25,
};

export function calculateQuestXp(
  estimatedMin: number,
  priority: Priority,
  taskType: TaskType,
  quizScorePct?: number
): number {
  const baseXp = Math.max(10, Math.round(estimatedMin * 1.2));
  let total = Math.round(baseXp * PRIORITY_MULTIPLIER[priority] * TYPE_MULTIPLIER[taskType]);
  if (taskType === 'quiz' && typeof quizScorePct === 'number' && quizScorePct >= 80) {
    total += 25;
  }
  return total;
}

export function getStatForDomain(domain: Domain): keyof HunterStats {
  return DOMAIN_META[domain].stat;
}

export function getDailyXpTarget(mode: CapacityMode): number {
  if (mode === 'EXAM') return 120;
  if (mode === 'HEAVY') return 180;
  return 250;
}

export function applyXpGain(
  profile: UserProfile,
  xpGain: number,
  domain?: Domain,
  bonusStats?: Partial<HunterStats>
): { updatedProfile: UserProfile; levelUpEvent: LevelUpEvent | null; statGains: Partial<HunterStats> } {
  const statGains: Partial<HunterStats> = { ...bonusStats };
  if (domain) {
    const primaryStat = getStatForDomain(domain);
    statGains[primaryStat] = (statGains[primaryStat] || 0) + 1;
  }

  let level = profile.level;
  let currentXp = profile.currentXp + xpGain;
  const oldLevel = profile.level;
  const oldRank = profile.rank;
  let leveledUp = false;

  while (currentXp >= xpForNextLevel(level)) {
    currentXp -= xpForNextLevel(level);
    level += 1;
    leveledUp = true;
    statGains.INT = (statGains.INT || 0) + 1;
    statGains.FOR = (statGains.FOR || 0) + 1;
  }

  const computedRank = getRankForLevel(level);
  const newRank =
    RANK_ORDER.indexOf(computedRank) >= RANK_ORDER.indexOf(profile.rank)
      ? computedRank
      : profile.rank;
  const newStats: HunterStats = {
    INT: profile.stats.INT + (statGains.INT || 0),
    SEC: profile.stats.SEC + (statGains.SEC || 0),
    ARC: profile.stats.ARC + (statGains.ARC || 0),
    FOR: profile.stats.FOR + (statGains.FOR || 0),
    VIT: profile.stats.VIT + (statGains.VIT || 0),
  };

  const updatedProfile: UserProfile = {
    ...profile,
    level,
    currentXp,
    rank: newRank,
    stats: newStats,
  };

  const levelUpEvent: LevelUpEvent | null = leveledUp
    ? {
        oldLevel,
        newLevel: level,
        oldRank,
        newRank,
        statGains,
        xpOverflow: currentXp,
      }
    : null;

  return { updatedProfile, levelUpEvent, statGains };
}

export function formatStatGains(gains: Partial<HunterStats>): string {
  return (Object.entries(gains) as Array<[keyof HunterStats, number]>)
    .filter(([, val]) => val && val > 0)
    .map(([key, val]) => `+${val} ${key}`)
    .join(' | ');
}
