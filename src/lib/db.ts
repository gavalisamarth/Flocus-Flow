import Dexie, { type Table } from 'dexie';
import type {
  Goal,
  LinkedFolder,
  Milestone,
  PreflightLog,
  Project,
  RetentionItem,
  SessionRecord,
  SkillNode,
  SyllabusModule,
  Task,
  UserProfile,
} from '../types/models';

export class FocusFlowDatabase extends Dexie {
  session!: Table<SessionRecord, string>;
  profile!: Table<UserProfile, string>;
  goals!: Table<Goal, string>;
  skillNodes!: Table<SkillNode, string>;
  linkedFolders!: Table<LinkedFolder, string>;
  syllabusModules!: Table<SyllabusModule, string>;
  projects!: Table<Project, string>;
  milestones!: Table<Milestone, string>;
  tasks!: Table<Task, string>;
  retentionLedger!: Table<RetentionItem, string>;
  preflightLogs!: Table<PreflightLog, string>;

  constructor() {
    super('FocusFlowCleanDB');
    this.version(1).stores({
      session: 'id',
      profile: 'id',
      goals: 'id, status, type, priority',
      skillNodes: 'id, goalId, tier, status, order',
      linkedFolders: 'id, goalId, status',
      syllabusModules: 'id, goalId, subject',
      projects: 'id, status',
      milestones: 'id, projectId',
      tasks: 'id, goalId, priority, completed, dueDate, skillNodeId, projectMilestoneId, retentionId',
      retentionLedger: 'id, goalId, nextReviewDate, taskId',
      preflightLogs: 'id, date',
    });
  }
}

export const db = new FocusFlowDatabase();

export const DEFAULT_PROFILE: UserProfile = {
  id: 'primary',
  currentRole: '',
  examWindow: '',
  onboardingCompleted: false,
  theme: 'dark',
  capacityMode: 'normal',
  collegeHours: { start: '09:00', end: '17:00', days: 'Mon–Fri' },
  preflightTime: '21:00',
  quietHours: { start: '22:00', end: '07:00' },
  notificationsEnabled: false,
  notificationIntervalMin: 60,
  dailyCapacityMin: 210,
  snoozedUntil: null,
};

export async function ensureDefaultProfile(): Promise<UserProfile> {
  try {
    const existing = await db.profile.get('primary');
    if (existing) return existing;
    await db.profile.put(DEFAULT_PROFILE);
    return DEFAULT_PROFILE;
  } catch {
    return DEFAULT_PROFILE;
  }
}

export async function clearAllLocalData(): Promise<void> {
  await db.transaction(
    'rw',
    [
      db.session,
      db.profile,
      db.goals,
      db.skillNodes,
      db.linkedFolders,
      db.syllabusModules,
      db.projects,
      db.milestones,
      db.tasks,
      db.retentionLedger,
      db.preflightLogs,
    ],
    async () => {
      await Promise.all([
        db.session.clear(),
        db.profile.clear(),
        db.goals.clear(),
        db.skillNodes.clear(),
        db.linkedFolders.clear(),
        db.syllabusModules.clear(),
        db.projects.clear(),
        db.milestones.clear(),
        db.tasks.clear(),
        db.retentionLedger.clear(),
        db.preflightLogs.clear(),
      ]);
      await db.profile.put(DEFAULT_PROFILE);
    }
  );
}

export async function deleteGoalAndCleanup(goalId: string): Promise<void> {
  await db.transaction(
    'rw',
    [db.goals, db.skillNodes, db.linkedFolders, db.syllabusModules, db.tasks, db.retentionLedger],
    async () => {
      await db.goals.delete(goalId);
      await db.skillNodes.where('goalId').equals(goalId).delete();
      await db.linkedFolders.where('goalId').equals(goalId).delete();
      await db.syllabusModules.where('goalId').equals(goalId).delete();
      await db.retentionLedger.where('goalId').equals(goalId).delete();
      await db.tasks.where('goalId').equals(goalId).delete();
    }
  );
}

export async function exportDatabaseSnapshot(): Promise<string> {
  const payload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    session: await db.session.toArray(),
    profile: await db.profile.toArray(),
    goals: await db.goals.toArray(),
    skillNodes: await db.skillNodes.toArray(),
    linkedFolders: await db.linkedFolders.toArray(),
    syllabusModules: await db.syllabusModules.toArray(),
    projects: await db.projects.toArray(),
    milestones: await db.milestones.toArray(),
    tasks: await db.tasks.toArray(),
    retentionLedger: await db.retentionLedger.toArray(),
    preflightLogs: await db.preflightLogs.toArray(),
  };
  return JSON.stringify(payload, null, 2);
}

export async function importDatabaseSnapshot(jsonText: string): Promise<void> {
  const parsed = JSON.parse(jsonText) as Record<string, unknown[]>;
  await db.transaction(
    'rw',
    [
      db.profile,
      db.goals,
      db.skillNodes,
      db.linkedFolders,
      db.syllabusModules,
      db.projects,
      db.milestones,
      db.tasks,
      db.retentionLedger,
      db.preflightLogs,
    ],
    async () => {
      if (Array.isArray(parsed.profile)) {
        await db.profile.clear();
        await db.profile.bulkPut(parsed.profile as UserProfile[]);
      }
      if (Array.isArray(parsed.goals)) {
        await db.goals.clear();
        await db.goals.bulkPut(parsed.goals as Goal[]);
      }
      if (Array.isArray(parsed.skillNodes)) {
        await db.skillNodes.clear();
        await db.skillNodes.bulkPut(parsed.skillNodes as SkillNode[]);
      }
      if (Array.isArray(parsed.linkedFolders)) {
        await db.linkedFolders.clear();
        await db.linkedFolders.bulkPut(parsed.linkedFolders as LinkedFolder[]);
      }
      if (Array.isArray(parsed.syllabusModules)) {
        await db.syllabusModules.clear();
        await db.syllabusModules.bulkPut(parsed.syllabusModules as SyllabusModule[]);
      }
      if (Array.isArray(parsed.projects)) {
        await db.projects.clear();
        await db.projects.bulkPut(parsed.projects as Project[]);
      }
      if (Array.isArray(parsed.milestones)) {
        await db.milestones.clear();
        await db.milestones.bulkPut(parsed.milestones as Milestone[]);
      }
      if (Array.isArray(parsed.tasks)) {
        await db.tasks.clear();
        await db.tasks.bulkPut(parsed.tasks as Task[]);
      }
      if (Array.isArray(parsed.retentionLedger)) {
        await db.retentionLedger.clear();
        await db.retentionLedger.bulkPut(parsed.retentionLedger as RetentionItem[]);
      }
      if (Array.isArray(parsed.preflightLogs)) {
        await db.preflightLogs.clear();
        await db.preflightLogs.bulkPut(parsed.preflightLogs as PreflightLog[]);
      }
    }
  );
}
