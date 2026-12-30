export type ThemeMode = 'dark' | 'light';
export type CapacityMode = 'normal' | 'heavy' | 'exam';
export type Priority = 'P1' | 'P2' | 'P3';
export type TaskType = 'study' | 'qa' | 'review' | 'project';
export type GoalType = 'long_term' | 'short_term';
export type GoalPriority = 'high' | 'medium' | 'low';
export type GoalLevel = 'beginner' | 'intermediate' | 'advanced';
export type GoalStatus = 'active' | 'paused';
export type SkillNodeStatus = 'locked' | 'unlocked' | 'completed';
export type FrictionReason = 'on_track' | 'distracted' | 'harder' | 'low_energy';
export type NavView = 'today' | 'goals' | 'study' | 'projects' | 'settings';

export interface SessionRecord {
  id: string; // 'active'
  provider: 'google' | 'local';
  email: string;
  displayName: string;
  avatarUrl?: string;
  createdAt: string;
}

export interface UserProfile {
  id: string; // 'primary'
  currentRole: string;
  examWindow?: string;
  onboardingCompleted: boolean;
  theme: ThemeMode;
  capacityMode: CapacityMode;
  collegeHours: { start: string; end: string; days: string };
  preflightTime: string; // HH:MM
  quietHours: { start: string; end: string };
  notificationsEnabled: boolean;
  notificationIntervalMin: number;
  dailyCapacityMin: number;
  lastPreflightDate?: string;
  snoozedUntil?: string | null;
}

export interface Goal {
  id: string;
  title: string;
  type: GoalType;
  startingLevel: GoalLevel;
  priority: GoalPriority;
  targetDate?: string; // YYYY-MM-DD
  status: GoalStatus;
  color: string;
  createdAt: string;
}

export interface SkillNode {
  id: string;
  goalId: string;
  tier: 1 | 2 | 3 | 4;
  title: string;
  description: string;
  prerequisites: string[];
  status: SkillNodeStatus;
  order: number;
}

export interface LinkedFolder {
  id: string;
  goalId: string;
  driveFolderId: string;
  folderName: string;
  lastPageToken: string;
  lastSyncedAt?: string;
  status: 'synced' | 'pending' | 'error';
}

export interface QAItem {
  id: string;
  question: string;
  answer: string;
  difficulty: 'easy' | 'medium' | 'hard';
  options?: string[];
  correctIndex?: number;
}

export interface SyllabusModule {
  id: string;
  goalId: string;
  subject: string;
  moduleName: string;
  rawText: string;
  qaItems: QAItem[];
  updatedAt: string;
}

export interface Project {
  id: string;
  title: string;
  description: string;
  skillTags: string[];
  status: 'active' | 'archived';
  createdAt: string;
}

export interface Artifact {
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
  artifacts: Artifact[];
}

export interface Task {
  id: string;
  goalId?: string;
  title: string;
  notes?: string;
  microDeliverable?: string;
  priority: Priority;
  taskType: TaskType;
  skillNodeId?: string;
  projectMilestoneId?: string;
  retentionId?: string;
  syllabusModuleId?: string;
  estimatedMin: number;
  actualMin: number;
  frictionReason?: FrictionReason;
  completed: boolean;
  completedAt?: string;
  createdAt: string;
  dueDate: string; // YYYY-MM-DD
  tags?: string[];
}

export interface RetentionItem {
  id: string;
  taskId?: string;
  goalId?: string;
  conceptTitle: string;
  intervalDays: number;
  easeFactor: number;
  reps: number;
  nextReviewDate: string; // YYYY-MM-DD
  lastScore?: number;
  questions?: QAItem[];
}

export interface FixedBlock {
  label: string;
  hours: number;
  active: boolean;
}

export interface UpcomingExam {
  subject: string;
  daysUntil: number;
  urgency: 'low' | 'medium' | 'high';
}

export interface PreflightLog {
  id: string;
  date: string; // YYYY-MM-DD
  fixedBlocks: FixedBlock[];
  upcomingExams: UpcomingExam[];
  personalPlans: string[];
  calculatedMode: CapacityMode;
  notes: string;
}

export interface GoalCalibration {
  goalId: string;
  goalTitle: string;
  color: string;
  ratio: number; // clamped 0.7 - 2.0
  week0Ratio: number;
  week1Ratio: number;
  week2Ratio: number;
  sampleCount: number;
  avgEstimatedMin: number;
  avgActualMin: number;
}

export interface ToastItem {
  id: string;
  message: string;
  tone?: 'default' | 'success' | 'warning' | 'danger';
}
