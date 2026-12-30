import type { LinkedFolder, SyllabusModule } from '../types/models';
import { makeId } from '../lib/dateUtils';
import { aiAdapter } from './aiAdapter';

export interface SyncFolderResult {
  newPageToken: string;
  syncedAt: string;
  status: 'synced' | 'error';
  message: string;
  newModules: SyllabusModule[];
}

export interface DriveAdapter {
  mode: 'mock' | 'live';
  syncFolder(folder: LinkedFolder): Promise<SyncFolderResult>;
}

class MockDriveAdapter implements DriveAdapter {
  public readonly mode = 'mock' as const;

  public async syncFolder(folder: LinkedFolder): Promise<SyncFolderResult> {
    await new Promise((r) => setTimeout(r, 420));
    const currentNum = parseInt(folder.lastPageToken.replace(/\D/g, ''), 10) || 100;
    const newPageToken = `tok_${currentNum + 1}`;
    const shouldAddSample = currentNum === 100;
    const newModules: SyllabusModule[] = [];

    if (shouldAddSample) {
      const rawText = `Key concepts extracted from ${folder.folderName}. Review definitions, core principles, and practical applications. Test your recall with active questions and spaced repetition.`;
      const qaItems = await aiAdapter.generateQA({
        subject: folder.folderName,
        moduleName: 'Module 1: Core Overview',
        rawText,
      });
      newModules.push({
        id: makeId('mod'),
        goalId: folder.goalId,
        subject: folder.folderName,
        moduleName: 'Module 1: Core Overview',
        rawText,
        qaItems,
        updatedAt: new Date().toISOString(),
      });
    }

    return {
      newPageToken,
      syncedAt: new Date().toISOString(),
      status: 'synced',
      message: shouldAddSample
        ? `Synced ${folder.folderName} (1 module parsed).`
        : `${folder.folderName} is up to date.`,
      newModules,
    };
  }
}

class GoogleDriveAdapter implements DriveAdapter {
  public readonly mode = 'live' as const;

  public async syncFolder(folder: LinkedFolder): Promise<SyncFolderResult> {
    try {
      const token = sessionStorage.getItem('ff_google_token');
      if (!token) {
        return new MockDriveAdapter().syncFolder(folder);
      }
      const res = await fetch(
        `https://www.googleapis.com/drive/v3/changes?pageToken=${encodeURIComponent(folder.lastPageToken)}&fields=newStartPageToken,changes(fileId,file(name,parents))`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as {
        newStartPageToken?: string;
        changes?: Array<{ file?: { parents?: string[] } }>;
      };
      const count = (data.changes || []).filter((c) =>
        c.file?.parents?.includes(folder.driveFolderId)
      ).length;
      return {
        newPageToken: data.newStartPageToken || folder.lastPageToken,
        syncedAt: new Date().toISOString(),
        status: 'synced',
        message: `${count} file change(s) detected in ${folder.folderName}.`,
        newModules: [],
      };
    } catch (err) {
      return {
        newPageToken: folder.lastPageToken,
        syncedAt: new Date().toISOString(),
        status: 'error',
        message: err instanceof Error ? err.message : 'Sync failed.',
        newModules: [],
      };
    }
  }
}

export const driveAdapter: DriveAdapter =
  import.meta.env.VITE_DRIVE_MODE === 'live'
    ? new GoogleDriveAdapter()
    : new MockDriveAdapter();
