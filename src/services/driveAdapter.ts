import type { Domain, LinkedFolder, SyllabusMaterial } from '../types/models';
import { aiAdapter } from './aiAdapter';

export interface DriveSyncResult {
  folderId: string;
  newPageToken: string;
  syncedAt: string;
  filesProcessed: number;
  newMaterials: SyllabusMaterial[];
  status: 'SYNCED' | 'ERROR';
  message: string;
}

export interface DriveAdapter {
  mode: 'mock' | 'live';
  syncFolder(folder: LinkedFolder): Promise<DriveSyncResult>;
}

const MOCK_DELTA_SNIPPETS: Record<Domain, { subject: string; moduleName: string; rawText: string }> = {
  GATE: {
    subject: 'Process Control & Signals',
    moduleName: 'Module 4: Bode Plot & Gain/Phase Margin',
    rawText:
      'Gain Margin (GM) is 1/|G(jw_pc)H(jw_pc)| where w_pc is the phase crossover frequency (phase = -180 deg). Phase Margin (PM) is 180 + angle(G(jw_gc)H(jw_gc)) at gain crossover frequency w_gc where |GH| = 1. For closed-loop stability both GM > 0 dB and PM > 0 deg are required for minimum-phase systems. Adding a lag compensator increases low-frequency gain without significantly shifting w_gc.',
  },
  SEM: {
    subject: 'Industrial Instrumentation',
    moduleName: 'Module 3: Orifice & Venturi Flowmeters',
    rawText:
      'Differential pressure flowmeters obey Bernoulli relation Q proportional to sqrt(DeltaP). Discharge coefficient Cd is ~0.61 for sharp-edged orifice plates (higher permanent pressure loss) and ~0.98 for Venturi tubes (low head loss, higher cost). Reynolds number must remain high for constant Cd. Square-root extractor relays linearize the 4-20 mA DP transmitter output.',
  },
  CYBER: {
    subject: 'Web & Network Security',
    moduleName: 'Module 2: OWASP Top 10 & SQLi Defense',
    rawText:
      'SQL Injection occurs when untrusted input alters SQL query AST structure. Primary defense is parameterized queries / prepared statements separating data from code. XSS is mitigated with context-aware output encoding and strict Content-Security-Policy (CSP). Broken Access Control (A01) requires server-side RBAC enforcement on every endpoint rather than client-side hiding.',
  },
  AI: {
    subject: 'Deep Learning & RAG',
    moduleName: 'Module 3: Embeddings & Vector Retrieval',
    rawText:
      'RAG pipelines chunk documents with overlap (e.g., 512 tokens, 64 overlap), compute dense embeddings, and retrieve top-k passages by cosine similarity. Hybrid search combines BM25 lexical matching with dense vectors via Reciprocal Rank Fusion (RRF). Re-ranking cross-encoders improve precision@k before injecting context into the LLM prompt to curb hallucination.',
  },
};

class MockDriveAdapter implements DriveAdapter {
  public readonly mode = 'mock' as const;

  public async syncFolder(folder: LinkedFolder): Promise<DriveSyncResult> {
    await new Promise((r) => setTimeout(r, 650));
    const tokenNum = parseInt(folder.lastPageToken.replace(/\D/g, ''), 10) || 100;
    const newPageToken = `delta_${tokenNum + 1}`;
    const snippet = MOCK_DELTA_SNIPPETS[folder.domainId];

    // On first manual sync (even token count), simulate discovering 1 new syllabus file
    const shouldAddMaterial = tokenNum % 2 === 0;
    let newMaterials: SyllabusMaterial[] = [];

    if (shouldAddMaterial && snippet) {
      const qa = await aiAdapter.generateQAFromText({
        subject: snippet.subject,
        moduleName: snippet.moduleName,
        domain: folder.domainId,
        rawText: snippet.rawText,
      });
      newMaterials = [
        {
          id: `mat_${folder.domainId.toLowerCase()}_${Date.now()}`,
          driveFileId: `drv_${folder.domainId.toLowerCase()}_${tokenNum + 1}`,
          subject: snippet.subject,
          moduleName: snippet.moduleName,
          domain: folder.domainId,
          rawText: snippet.rawText,
          generatedQA: qa,
          updatedAt: new Date().toISOString(),
        },
      ];
    }

    return {
      folderId: folder.id,
      newPageToken,
      syncedAt: new Date().toISOString(),
      filesProcessed: shouldAddMaterial ? 1 : 0,
      newMaterials,
      status: 'SYNCED',
      message: shouldAddMaterial
        ? `Delta synced: 1 new module parsed (${snippet.moduleName}).`
        : `Delta verified at ${newPageToken}. No new remote changes.`,
    };
  }
}

/**
 * Live Google Drive Changes API v3 adapter.
 * Activate via VITE_DRIVE_MODE=live with an OAuth access token in sessionStorage ('ff_google_token').
 */
class GoogleDriveAdapter implements DriveAdapter {
  public readonly mode = 'live' as const;

  public async syncFolder(folder: LinkedFolder): Promise<DriveSyncResult> {
    const token = sessionStorage.getItem('ff_google_token');
    if (!token) {
      return new MockDriveAdapter().syncFolder(folder);
    }

    try {
      const res = await fetch(
        `https://www.googleapis.com/drive/v3/changes?pageToken=${encodeURIComponent(folder.lastPageToken)}&fields=newStartPageToken,changes(fileId,file(name,mimeType,parents))`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      if (!res.ok) {
        throw new Error(`Drive API returned HTTP ${res.status}`);
      }
      const data = (await res.json()) as {
        newStartPageToken?: string;
        changes?: Array<{ fileId?: string; file?: { name?: string; parents?: string[] } }>;
      };
      const matching = (data.changes || []).filter((c) =>
        c.file?.parents?.includes(folder.driveFolderId)
      );

      return {
        folderId: folder.id,
        newPageToken: data.newStartPageToken || folder.lastPageToken,
        syncedAt: new Date().toISOString(),
        filesProcessed: matching.length,
        newMaterials: [],
        status: 'SYNCED',
        message: `Live Drive sync OK. ${matching.length} changed file(s) detected.`,
      };
    } catch (err) {
      return {
        folderId: folder.id,
        newPageToken: folder.lastPageToken,
        syncedAt: new Date().toISOString(),
        filesProcessed: 0,
        newMaterials: [],
        status: 'ERROR',
        message: err instanceof Error ? err.message : 'Drive sync failed.',
      };
    }
  }
}

export function createDriveAdapter(): DriveAdapter {
  const mode = import.meta.env.VITE_DRIVE_MODE;
  if (mode === 'live') {
    return new GoogleDriveAdapter();
  }
  return new MockDriveAdapter();
}

export const driveAdapter = createDriveAdapter();
