import React, { useMemo, useState } from 'react';
import {
  AlertOctagon,
  BookOpen,
  ChevronDown,
  ChevronUp,
  FolderSync,
  Plus,
  RefreshCw,
  Upload,
} from 'lucide-react';
import { formatShortDate } from '../lib/dateUtils';
import { DOMAIN_META } from '../lib/rpgEngine';
import { isDueTodayOrPast } from '../lib/sm2';
import { aiAdapter } from '../services/aiAdapter';
import { driveAdapter } from '../services/driveAdapter';
import type {
  Domain,
  LinkedFolder,
  RetentionItem,
  SyllabusMaterial,
} from '../types/models';
import { GlowButton } from '../components/hud/GlowButton';
import { SystemPanel } from '../components/hud/SystemPanel';

interface ArchiveViewProps {
  folders: LinkedFolder[];
  materials: SyllabusMaterial[];
  retentionItems: RetentionItem[];
  onFolderSynced: (folderId: string, patch: Partial<LinkedFolder>, newMaterials: SyllabusMaterial[]) => Promise<void>;
  onAddMaterial: (mat: SyllabusMaterial) => Promise<void>;
  onInjectModuleQuest: (mat: SyllabusMaterial) => Promise<void>;
  onOpenQuiz: (item: RetentionItem) => void;
  onNotify: (title: string, body: string, tone: 'cyan' | 'emerald' | 'amber' | 'crimson') => void;
}

export const ArchiveView: React.FC<ArchiveViewProps> = ({
  folders,
  materials,
  retentionItems,
  onFolderSynced,
  onAddMaterial,
  onInjectModuleQuest,
  onOpenQuiz,
  onNotify,
}) => {
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const [expandedMatId, setExpandedMatId] = useState<string | null>(materials[0]?.id || null);
  const [showIntake, setShowIntake] = useState(false);

  // Offline syllabus intake form
  const [intakeSubject, setIntakeSubject] = useState('');
  const [intakeModule, setIntakeModule] = useState('');
  const [intakeDomain, setIntakeDomain] = useState<Domain>('GATE');
  const [intakeText, setIntakeText] = useState('');
  const [parsing, setParsing] = useState(false);

  const groupedBySubject = useMemo(() => {
    const map = new Map<string, SyllabusMaterial[]>();
    for (const m of materials) {
      const list = map.get(m.subject) || [];
      list.push(m);
      map.set(m.subject, list);
    }
    return Array.from(map.entries());
  }, [materials]);

  const handleSync = async (folder: LinkedFolder) => {
    setSyncingId(folder.id);
    try {
      const result = await driveAdapter.syncFolder(folder);
      await onFolderSynced(
        folder.id,
        {
          lastPageToken: result.newPageToken,
          lastSyncedAt: result.syncedAt,
          status: result.status,
          fileCount: folder.fileCount + result.filesProcessed,
        },
        result.newMaterials
      );
      onNotify(
        result.status === 'SYNCED' ? 'PORTAL SYNC OK' : 'SYNC ERROR',
        `${folder.folderName}: ${result.message}`,
        result.status === 'SYNCED' ? 'emerald' : 'crimson'
      );
    } finally {
      setSyncingId(null);
    }
  };

  const handleSyncAll = async () => {
    for (const f of folders.filter((fl) => fl.syncEnabled)) {
      await handleSync(f);
    }
  };

  const handleParseIntake = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!intakeSubject.trim() || !intakeModule.trim() || !intakeText.trim()) return;
    setParsing(true);
    try {
      const qa = await aiAdapter.generateQAFromText({
        subject: intakeSubject.trim(),
        moduleName: intakeModule.trim(),
        domain: intakeDomain,
        rawText: intakeText.trim(),
      });
      const mat: SyllabusMaterial = {
        id: `mat_${Date.now()}`,
        driveFileId: `local_${Date.now()}`,
        subject: intakeSubject.trim(),
        moduleName: intakeModule.trim(),
        domain: intakeDomain,
        rawText: intakeText.trim(),
        generatedQA: qa,
        updatedAt: new Date().toISOString(),
      };
      await onAddMaterial(mat);
      setExpandedMatId(mat.id);
      setIntakeSubject('');
      setIntakeModule('');
      setIntakeText('');
      setShowIntake(false);
      onNotify('MODULE PARSED', `${qa.length} Q&A cards generated via ${aiAdapter.mode.toUpperCase()} adapter.`, 'cyan');
    } finally {
      setParsing(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Drive Delta Sync Portal */}
      <SystemPanel
        tone="cyan"
        header={
          <div className="flex w-full flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#00E5FF]">
              <FolderSync className="h-3.5 w-3.5" />
              <span>// DRIVE DELTA SYNC PORTAL ({driveAdapter.mode.toUpperCase()} ADAPTER)</span>
            </div>
            <div className="flex flex-wrap gap-2">
              <GlowButton tone="violet" size="xs" brackets onClick={() => setShowIntake((v) => !v)}>
                <Upload className="h-3 w-3" />
                PASTE SYLLABUS
              </GlowButton>
              <GlowButton
                tone="cyan"
                size="xs"
                brackets
                disabled={syncingId !== null}
                onClick={handleSyncAll}
              >
                <RefreshCw className={`h-3 w-3 ${syncingId ? 'animate-spin' : ''}`} />
                SYNC PORTAL
              </GlowButton>
            </div>
          </div>
        }
      >
        <div className="grid grid-cols-1 gap-2.5 p-4 sm:grid-cols-2 xl:grid-cols-5">
          {folders.map((folder) => {
            const isSyncing = syncingId === folder.id;
            const statusColor =
              folder.status === 'SYNCED'
                ? '#00F5A0'
                : folder.status === 'PENDING'
                  ? '#FFB703'
                  : '#FF2A5F';
            return (
              <div
                key={folder.id}
                className="flex flex-col justify-between border border-[#41536B]/60 bg-[#04060C]/75 p-3 font-mono"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-[#00E5FF]">{folder.domainId}</span>
                    <span
                      className="text-[9px] font-bold"
                      style={{ color: statusColor }}
                    >
                      {isSyncing ? 'SYNCING...' : folder.status}
                    </span>
                  </div>
                  <div className="mt-1 truncate text-xs font-bold text-[#E6F1FF]">
                    /{folder.folderName}
                  </div>
                  <div className="mt-1.5 space-y-0.5 text-[9px] text-[#7B8FA6] tabular">
                    <div>TOKEN: {folder.lastPageToken}</div>
                    <div>FILES: {folder.fileCount}</div>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isSyncing}
                  onClick={() => handleSync(folder)}
                  className="mt-2.5 border border-[#00E5FF]/35 bg-[#00E5FF]/8 py-1 text-[9px] font-bold uppercase tracking-[0.1em] text-[#00E5FF] transition-colors hover:bg-[#00E5FF]/18 disabled:opacity-40"
                >
                  {isSyncing ? 'READING...' : '[ SYNC ]'}
                </button>
              </div>
            );
          })}
        </div>
      </SystemPanel>

      {/* Offline Syllabus Intake Form */}
      {showIntake && (
        <SystemPanel tone="violet" className="p-4">
          <form onSubmit={handleParseIntake} className="space-y-3">
            <div className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#D8B4FE]">
              // LOCAL SYLLABUS PARSER ({aiAdapter.mode.toUpperCase()} MODE)
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <input
                required
                value={intakeSubject}
                onChange={(e) => setIntakeSubject(e.target.value)}
                placeholder="Subject (e.g., Digital Electronics)"
                className="border border-[#41536B] bg-[#04060C] px-2.5 py-1.5 font-mono text-xs text-[#E6F1FF] placeholder-[#41536B]"
              />
              <input
                required
                value={intakeModule}
                onChange={(e) => setIntakeModule(e.target.value)}
                placeholder="Module (e.g., Module 2: K-Maps & Counters)"
                className="border border-[#41536B] bg-[#04060C] px-2.5 py-1.5 font-mono text-xs text-[#E6F1FF] placeholder-[#41536B]"
              />
              <select
                value={intakeDomain}
                onChange={(e) => setIntakeDomain(e.target.value as Domain)}
                className="border border-[#41536B] bg-[#04060C] px-2.5 py-1.5 font-mono text-xs text-[#E6F1FF]"
              >
                <option value="GATE">GATE IN</option>
                <option value="SEM">SEMESTER</option>
                <option value="CYBER">CYBERSECURITY</option>
                <option value="AI">AI / ML</option>
              </select>
            </div>
            <textarea
              required
              rows={4}
              value={intakeText}
              onChange={(e) => setIntakeText(e.target.value)}
              placeholder="Paste lecture notes, PDF excerpt, or key formulas here. The parser extracts structured Q&A flashcards + formula hints offline."
              className="w-full border border-[#41536B] bg-[#04060C] p-2.5 font-mono text-xs text-[#E6F1FF] placeholder-[#41536B]"
            />
            <div className="flex justify-end gap-2">
              <GlowButton tone="muted" size="xs" onClick={() => setShowIntake(false)}>
                CANCEL
              </GlowButton>
              <GlowButton type="submit" tone="violet" size="xs" brackets disabled={parsing}>
                {parsing ? 'PARSING...' : 'GENERATE Q&A DECK'}
              </GlowButton>
            </div>
          </form>
        </SystemPanel>
      )}

      {/* Retention Dungeon (SM-2 Ledger) */}
      <SystemPanel
        tone="crimson"
        header={
          <div className="flex w-full items-center justify-between font-mono text-[10px] font-bold uppercase tracking-[0.16em]">
            <span className="flex items-center gap-1.5 text-[#FF2A5F]">
              <AlertOctagon className="h-3.5 w-3.5" />
              // RETENTION DUNGEON (SM-2 SPACED REPETITION)
            </span>
            <span className="text-[#7B8FA6] tabular">{retentionItems.length} CONCEPTS</span>
          </div>
        }
      >
        <div className="divide-y divide-[#FF2A5F]/15">
          {retentionItems.map((item) => {
            const due = isDueTodayOrPast(item.nextReviewDate);
            const domMeta = DOMAIN_META[item.domain];
            return (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="border px-1.5 py-0.5 font-mono text-[9px] font-bold"
                      style={{
                        color: domMeta.color,
                        borderColor: domMeta.border,
                        backgroundColor: domMeta.bg,
                      }}
                    >
                      {domMeta.short}
                    </span>
                    <span className="text-sm font-semibold text-[#E6F1FF]">
                      {item.conceptTitle}
                    </span>
                    {due && (
                      <span className="border border-[#FF2A5F]/70 bg-[#FF2A5F]/15 px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#FF2A5F]">
                        BOSS DUE TODAY
                      </span>
                    )}
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 font-mono text-[10px] text-[#7B8FA6] tabular">
                    <span>INTERVAL: {item.intervalDays}d</span>
                    <span>EASE: {item.easeFactor.toFixed(2)}</span>
                    <span>REPS: {item.reps}</span>
                    <span>NEXT: {formatShortDate(item.nextReviewDate)}</span>
                    {typeof item.lastScore === 'number' && <span>LAST: {item.lastScore}%</span>}
                  </div>
                </div>

                <GlowButton
                  tone={due ? 'crimson' : 'cyan'}
                  size="xs"
                  brackets
                  onClick={() => onOpenQuiz(item)}
                >
                  {due ? 'CHALLENGE BOSS' : 'REVIEW NOW'}
                </GlowButton>
              </div>
            );
          })}
        </div>
      </SystemPanel>

      {/* Subject -> Module Syllabus Archive */}
      <SystemPanel
        tone="cyan"
        header={
          <div className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#00E5FF]">
            <BookOpen className="h-3.5 w-3.5" />
            <span>// PARSED SYLLABUS MODULES &amp; Q&amp;A SETS</span>
          </div>
        }
      >
        <div className="space-y-4 p-4">
          {groupedBySubject.map(([subject, mods]) => (
            <div key={subject} className="space-y-2">
              <div className="font-display text-xs font-bold uppercase tracking-[0.12em] text-[#E6F1FF]">
                {subject}
              </div>
              {mods.map((mod) => {
                const open = expandedMatId === mod.id;
                const domMeta = DOMAIN_META[mod.domain];
                return (
                  <div
                    key={mod.id}
                    className="border border-[#41536B]/70 bg-[#04060C]/75"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5">
                      <button
                        type="button"
                        onClick={() => setExpandedMatId(open ? null : mod.id)}
                        className="flex min-w-0 flex-1 items-center gap-2 text-left"
                      >
                        {open ? (
                          <ChevronUp className="h-3.5 w-3.5 shrink-0 text-[#00E5FF]" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#7B8FA6]" />
                        )}
                        <span
                          className="shrink-0 border px-1.5 py-0.5 font-mono text-[9px] font-bold"
                          style={{
                            color: domMeta.color,
                            borderColor: domMeta.border,
                            backgroundColor: domMeta.bg,
                          }}
                        >
                          {domMeta.short}
                        </span>
                        <span className="truncate text-xs font-semibold text-[#E6F1FF]">
                          {mod.moduleName}
                        </span>
                        <span className="shrink-0 font-mono text-[10px] text-[#7B8FA6]">
                          ({mod.generatedQA.length} Qs)
                        </span>
                      </button>

                      <GlowButton
                        tone="emerald"
                        size="xs"
                        onClick={() => onInjectModuleQuest(mod)}
                      >
                        <Plus className="h-3 w-3" />
                        INJECT TO QUEST BOARD
                      </GlowButton>
                    </div>

                    {open && (
                      <div className="space-y-2 border-t border-[#00E5FF]/20 bg-[#090F1E]/60 p-3.5">
                        {mod.generatedQA.map((qa, idx) => (
                          <div
                            key={qa.id}
                            className="border border-[#41536B]/55 bg-[#04060C]/80 p-3"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="font-mono text-[11px] font-bold text-[#00E5FF]">
                                Q{idx + 1}. {qa.question}
                              </div>
                              <span className="shrink-0 border border-[#9D4EDD]/50 bg-[#9D4EDD]/15 px-1.5 py-0.5 font-mono text-[9px] text-[#D8B4FE]">
                                {qa.difficulty}
                              </span>
                            </div>
                            <p className="mt-1.5 text-xs leading-relaxed text-[#E6F1FF]/90">
                              {qa.answer}
                            </p>
                            {qa.keyFormula && (
                              <div className="mt-2 inline-block border border-[#00F5A0]/40 bg-[#00F5A0]/10 px-2 py-0.5 font-mono text-[10px] text-[#00F5A0]">
                                {qa.keyFormula}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </SystemPanel>
    </div>
  );
};
