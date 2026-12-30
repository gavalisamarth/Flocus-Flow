import type { ReactNode } from 'react';

export type Domain = 'GATE' | 'CYBER' | 'AI' | 'SEM';
export type SkillDomain = 'GATE' | 'CYBER' | 'AI';
export type Priority = 'P1' | 'P2' | 'P3';
export type TaskType = 'study' | 'qa' | 'quiz' | 'project';
export type CapacityMode = 'NORMAL' | 'HEAVY' | 'EXAM';
export type SkillNodeStatus = 'locked' | 'unlocked' | 'completed';
export type FrictionReason = 'CLEAN' | 'DISTRACTED' | 'SCOPE' | 'ENERGY';
export type NotificationTone = 'SYSTEM' | 'COACHING' | 'CALM';
export type NavView = 'QUESTS' | 'STATUS' | 'SKILL_TREE' | 'ARCHIVE' | 'FORGE';

export type HunterRank =
  | 'E-Rank'
  | 'D-Rank'
  | 'C-Rank'
  | 'B-Rank'
  | 'A-Rank'
  | 'S-Rank'
  | 'NATIONAL LEVEL';

export interface HunterStats {
  INT: number;
  SEC: number;
  ARC: number;
  FOR: number;
  VIT: number;
}

export interface NotificationPrefs {
  enabled: boolean;
  tone: NotificationTone;
  intervalMin: number;
  eveningCheckTime: string; // e.g., "21:00"
  snoozedUntil?: string | null; // ISO timestamp
}

export interface UiPrefs {
  crtEnabled: boolean;
  sfxEnabled: boolean;
}

export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  level: number;
  currentXp: number;
  rank: HunterRank;
  stats: HunterStats;
  streakDays: number;
  lastActiveDate: string; // YYYY-MM-DD
  onboardingCompleted: boolean;
  branch: string;
  capacityMode: CapacityMode;
  dailyCapacityMin: number;
  collegeHours: { start: string; end: string };
  quietHours: { start: string; end: string };
  notificationPrefs: NotificationPrefs;
  uiPrefs: UiPrefs;
  lastCalibrationDate?: string;
}

export interface LinkedFolder {
  id: string;
  domainId: Domain;
  driveFolderId: string;
  folderName: string;
  lastPageToken: string;
  lastSyncedAt: string;
  syncEnabled: boolean;
  status: 'SYNCED' | 'PENDING' | 'ERROR';
  fileCount: number;
}

export interface Goal {
  id: string;
  type: 'LONG_TERM' | 'SHORT_TERM';
  domain: Domain;
  title: string;
  targetDate: string; // YYYY-MM-DD
  priorityWeight: number; // 1-5
  startingLevel: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
}

export interface SkillNode {
  id: string;
  domain: SkillDomain;
  tier: 1 | 2 | 3 | 4;
  title: string;
  description: string;
  prerequisites: string[];
  status: SkillNodeStatus;
  xpReward: number;
  completedAt?: string;
}

export interface QAItem {
  id: string;
  question: string;
  answer: string;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
  keyFormula?: string;
  options?: string[];
  correctIndex?: number;
}

export interface SyllabusMaterial {
  id: string;
  driveFileId: string;
  subject: string;
  moduleName: string;
  domain: Domain;
  rawText: string;
  generatedQA: QAItem[];
  updatedAt: string;
}

export interface Project {
  id: string;
  title: string;
  description: string;
  skillTags: string[];
  status: 'ACTIVE' | 'PAUSED' | 'SHIPPED';
  domain: Domain;
}

export interface ArtifactEntry {
  id: string;
  label: string;
  ref: string;
  addedAt: string;
}

export interface Milestone {
  id: string;
  projectId: string;
  title: string;
  skillTags: string[];
  progressPct: number;
  targetCount: number;
  completedCount: number;
  artifacts: ArtifactEntry[];
}

export interface Task {
  id: string;
  title: string;
  microDeliverable?: string;
  priority: Priority;
  domain: Domain;
  skillNodeId?: string;
  projectMilestoneId?: string;
  retentionId?: string;
  syllabusMaterialId?: string;
  taskType: TaskType;
  xpReward: number;
  estimatedMin: number;
  actualMin: number;
  frictionReason?: FrictionReason;
  completed: boolean;
  completedAt?: string;
  createdAt: string;
  dueDate: string; // YYYY-MM-DD
  tags?: string[];
  parentTaskId?: string;
}

export interface RetentionItem {
  id: string;
  taskId?: string;
  conceptTitle: string;
  domain: Domain;
  intervalDays: number;
  easeFactor: number;
  reps: number;
  nextReviewDate: string; // YYYY-MM-DD
  lastScore?: number;
  syllabusMaterialId?: string;
  questions: QAItem[];
}

export interface FixedBlock {
  label: string;
  hours: number;
  active: boolean;
}

export interface UpcomingExam {
  subject: string;
  daysUntil: number;
  urgency: 'LOW' | 'MEDIUM' | 'HIGH';
}

export interface PreflightLog {
  id: string;
  date: string; // YYYY-MM-DD
  fixedBlocks: FixedBlock[];
  upcomingExams: UpcomingExam[];
  socialPlans: string[];
  calculatedMode: CapacityMode;
  notes: string;
  createdAt: string;
}

export interface XpHistoryEntry {
  id: string;
  date: string; // YYYY-MM-DD
  xpEarned: number;
  domain: Domain;
  taskId?: string;
  estimatedMin?: number;
  actualMin?: number;
  frictionReason?: FrictionReason;
  label?: string;
}

export interface LevelUpEvent {
  oldLevel: number;
  newLevel: number;
  oldRank: HunterRank;
  newRank: HunterRank;
  statGains: Partial<HunterStats>;
  xpOverflow: number;
}

export interface ToastMessage {
  id: string;
  title: string;
  body: string;
  tone: 'cyan' | 'emerald' | 'crimson' | 'amber' | 'violet';
  icon?: ReactNode;
}

export interface DomainCalibration {
  domain: Domain;
  ratio: number; // clamped 0.7 - 2.0
  week0Ratio: number;
  week1Ratio: number;
  week2Ratio: number;
  sampleCount: number;
  avgEstimatedMin: number;
  avgActualMin: number;
  topFriction: FrictionReason;
}

export interface FloatingXpPopup {
  id: string;
  text: string;
  x: number;
  y: number;
  tone: 'emerald' | 'cyan' | 'violet';
}
