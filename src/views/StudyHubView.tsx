import React, { useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  FolderSync,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import { formatShortDate, makeId } from '../lib/dateUtils';
import { isDueTodayOrPast } from '../lib/sm2';
import { aiAdapter } from '../services/aiAdapter';
import { driveAdapter } from '../services/driveAdapter';
import type {
  Goal,
  LinkedFolder,
  RetentionItem,
  SyllabusModule,
} from '../types/models';

interface StudyHubViewProps {
  goals: Goal[];
  folders: LinkedFolder[];
  modules: SyllabusModule[];
  reviews: RetentionItem[];
  onAddFolder: (folder: LinkedFolder) => Promise<void>;
  onDeleteFolder: (id: string) => Promise<void>;
  onFolderSynced: (
    folderId: string,
    patch: Partial<LinkedFolder>,
    newModules: SyllabusModule[]
  ) => Promise<void>;
  onAddModule: (mod: SyllabusModule) => Promise<void>;
  onDeleteModule: (id: string) => Promise<void>;
  onAddModuleToToday: (mod: SyllabusModule) => Promise<void>;
  onOpenQuiz: (item: RetentionItem) => void;
  onAddReview: (item: RetentionItem) => Promise<void>;
  onNotify: (msg: string, tone?: 'default' | 'success' | 'warning' | 'danger') => void;
}

export const StudyHubView: React.FC<StudyHubViewProps> = ({
  goals,
  folders,
  modules,
  reviews,
  onAddFolder,
  onDeleteFolder,
  onFolderSynced,
  onAddModule,
  onDeleteModule,
  onAddModuleToToday,
  onOpenQuiz,
  onAddReview,
  onNotify,
}) => {
  const [tab, setTab] = useState<'syllabus' | 'reviews'>('syllabus');
  const [syncing, setSyncing] = useState(false);
  const [showFolderForm, setShowFolderForm] = useState(false);
  const [folderName, setFolderName] = useState('');
  const [folderGoalId, setFolderGoalId] = useState(goals[0]?.id || '');

  const [showPaste, setShowPaste] = useState(false);
  const [subject, setSubject] = useState('');
  const [moduleName, setModuleName] = useState('');
  const [modGoalId, setModGoalId] = useState(goals[0]?.id || '');
  const [rawText, setRawText] = useState('');
  const [parsing, setParsing] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [newReviewTitle, setNewReviewTitle] = useState('');
  const fileRef = useRef<HTMLInputElement | null>(null);

  const grouped = useMemo(() => {
    const map = new Map<string, SyllabusModule[]>();
    for (const m of modules) {
      const list = map.get(m.subject) || [];
      list.push(m);
      map.set(m.subject, list);
    }
    return Array.from(map.entries());
  }, [modules]);

  const handleSyncAll = async () => {
    if (folders.length === 0) {
      onNotify('Link a folder first to sync.', 'warning');
      return;
    }
    setSyncing(true);
    try {
      let added = 0;
      for (const f of folders) {
        const res = await driveAdapter.syncFolder(f);
        await onFolderSynced(
          f.id,
          { lastPageToken: res.newPageToken, lastSyncedAt: res.syncedAt, status: res.status },
          res.newModules
        );
        added += res.newModules.length;
      }
      onNotify(
        added > 0 ? `Synced ${added} new module(s).` : 'All folders up to date.',
        'success'
      );
    } finally {
      setSyncing(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      setSubject(file.name.replace(/\.[^.]+$/, ''));
      setModuleName('Imported Notes');
      setRawText(text.slice(0, 6000));
      setShowPaste(true);
    } catch {
      onNotify('Could not read file text.', 'danger');
    } finally {
      e.target.value = '';
    }
  };

  const handleParse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !moduleName.trim() || !rawText.trim()) return;
    setParsing(true);
    try {
      const qaItems = await aiAdapter.generateQA({
        subject: subject.trim(),
        moduleName: moduleName.trim(),
        rawText: rawText.trim(),
      });
      const mod: SyllabusModule = {
        id: makeId('mod'),
        goalId: modGoalId || goals[0]?.id || '',
        subject: subject.trim(),
        moduleName: moduleName.trim(),
        rawText: rawText.trim(),
        qaItems,
        updatedAt: new Date().toISOString(),
      };
      await onAddModule(mod);
      setExpandedId(mod.id);
      setSubject('');
      setModuleName('');
      setRawText('');
      setShowPaste(false);
      onNotify(`Generated ${qaItems.length} flashcards.`, 'success');
    } finally {
      setParsing(false);
    }
  };

  const dueCount = reviews.filter((r) => isDueTodayOrPast(r.nextReviewDate)).length;

  return (
    <div className="space-y-5">
      {/* Sub-tab switch */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1.5 rounded-md border border-subtle bg-surface p-1">
          <button
            type="button"
            onClick={() => setTab('syllabus')}
            className={`rounded px-3 py-1.5 text-xs font-medium transition-colors ${
              tab === 'syllabus' ? 'bg-accent text-white' : 'text-secondary hover:text-primary'
            }`}
          >
            Syllabus &amp; Drive
          </button>
          <button
            type="button"
            onClick={() => setTab('reviews')}
            className={`rounded px-3 py-1.5 text-xs font-medium transition-colors ${
              tab === 'reviews' ? 'bg-accent text-white' : 'text-secondary hover:text-primary'
            }`}
          >
            Reviews {dueCount > 0 ? `(${dueCount})` : ''}
          </button>
        </div>

        {tab === 'syllabus' && (
          <div className="flex flex-wrap gap-1.5">
            <input
              ref={fileRef}
              type="file"
              accept=".txt,.md,.pdf"
              onChange={(e) => void handleFileUpload(e)}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1 rounded-md border border-subtle bg-surface px-2.5 py-1.5 text-xs font-medium text-secondary hover:text-primary"
            >
              <Upload className="h-3.5 w-3.5" />
              Import File
            </button>
            <button
              type="button"
              onClick={() => setShowPaste((v) => !v)}
              className="inline-flex items-center gap-1 rounded-md border border-subtle bg-surface px-2.5 py-1.5 text-xs font-medium text-secondary hover:text-primary"
            >
              <Plus className="h-3.5 w-3.5" />
              Paste Notes
            </button>
          </div>
        )}
      </div>

      {tab === 'syllabus' ? (
        <div className="space-y-4">
          {/* Drive Sync Panel */}
          <div className="rounded-lg border border-subtle bg-surface p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-primary">
                <FolderSync className="h-4 w-4 text-accent" />
                <span>Linked Drive Folders ({folders.length})</span>
              </div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowFolderForm((v) => !v)}
                  className="rounded-md border border-subtle px-2.5 py-1 text-xs text-secondary hover:bg-surface-hover"
                >
                  + Link Folder
                </button>
                <button
                  type="button"
                  disabled={syncing}
                  onClick={() => void handleSyncAll()}
                  className="inline-flex items-center gap-1 rounded-md bg-accent px-2.5 py-1 text-xs font-medium text-white disabled:opacity-50"
                >
                  <RefreshCw className={`h-3 w-3 ${syncing ? 'animate-spin' : ''}`} />
                  Sync Now
                </button>
              </div>
            </div>

            {showFolderForm && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!folderName.trim()) return;
                  void onAddFolder({
                    id: makeId('fld'),
                    goalId: folderGoalId || goals[0]?.id || '',
                    driveFolderId: `drv_${Date.now()}`,
                    folderName: folderName.trim(),
                    lastPageToken: 'tok_100',
                    status: 'pending',
                  });
                  setFolderName('');
                  setShowFolderForm(false);
                }}
                className="mt-3 flex flex-wrap gap-2"
              >
                <input
                  required
                  value={folderName}
                  onChange={(e) => setFolderName(e.target.value)}
                  placeholder="Folder name (e.g., GATE_IN)"
                  className="min-w-[140px] flex-1 rounded-md border px-2.5 py-1.5 text-xs"
                />
                <select
                  value={folderGoalId}
                  onChange={(e) => setFolderGoalId(e.target.value)}
                  className="rounded-md border px-2 py-1.5 text-xs"
                >
                  <option value="">No goal</option>
                  {goals.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.title}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-white"
                >
                  Link
                </button>
              </form>
            )}

            {folders.length > 0 && (
              <div className="mt-3 divide-y divide-subtle border-t border-subtle">
                {folders.map((f) => (
                  <div key={f.id} className="flex items-center justify-between gap-2 py-2 text-xs">
                    <div className="min-w-0">
                      <span className="font-medium text-primary">{f.folderName}</span>
                      <span className="ml-2 text-[11px] text-muted">
                        {f.lastSyncedAt ? `Synced ${formatShortDate(f.lastSyncedAt.slice(0, 10))}` : 'Pending sync'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => void onDeleteFolder(f.id)}
                      className="text-muted hover:text-p1"
                      aria-label="Unlink folder"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Paste Syllabus Form */}
          {showPaste && (
            <form
              onSubmit={(e) => void handleParse(e)}
              className="space-y-2.5 rounded-lg border border-subtle bg-surface p-4"
            >
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <input
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Subject"
                  className="rounded-md border px-2.5 py-1.5 text-xs"
                />
                <input
                  required
                  value={moduleName}
                  onChange={(e) => setModuleName(e.target.value)}
                  placeholder="Module name"
                  className="rounded-md border px-2.5 py-1.5 text-xs"
                />
                <select
                  value={modGoalId}
                  onChange={(e) => setModGoalId(e.target.value)}
                  className="rounded-md border px-2 py-1.5 text-xs"
                >
                  <option value="">No goal</option>
                  {goals.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.title}
                    </option>
                  ))}
                </select>
              </div>
              <textarea
                required
                rows={4}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder="Paste syllabus notes or text to generate module-wise Q&A flashcards…"
                className="w-full rounded-md border p-2.5 text-xs"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowPaste(false)}
                  className="rounded-md border border-subtle px-3 py-1.5 text-xs text-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={parsing}
                  className="rounded-md bg-accent px-3.5 py-1.5 text-xs font-medium text-white disabled:opacity-50"
                >
                  {parsing ? 'Generating…' : 'Generate Q&A'}
                </button>
              </div>
            </form>
          )}

          {/* Modules list */}
          {grouped.length === 0 ? (
            <div className="rounded-lg border border-dashed border-subtle bg-surface/50 px-6 py-10 text-center text-xs text-muted">
              No syllabus modules yet. Paste notes, import a file, or sync a linked Drive folder.
            </div>
          ) : (
            <div className="space-y-4">
              {grouped.map(([subj, mods]) => (
                <div key={subj} className="space-y-2">
                  <h3 className="px-0.5 text-xs font-semibold text-secondary">{subj}</h3>
                  {mods.map((mod) => {
                    const open = expandedId === mod.id;
                    return (
                      <div key={mod.id} className="rounded-lg border border-subtle bg-surface">
                        <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
                          <button
                            type="button"
                            onClick={() => setExpandedId(open ? null : mod.id)}
                            className="flex min-w-0 flex-1 items-center gap-2 text-left"
                          >
                            {open ? (
                              <ChevronUp className="h-4 w-4 shrink-0 text-muted" />
                            ) : (
                              <ChevronDown className="h-4 w-4 shrink-0 text-muted" />
                            )}
                            <span className="truncate text-xs font-medium text-primary">
                              {mod.moduleName}
                            </span>
                            <span className="shrink-0 font-mono text-[10px] text-muted tabular">
                              {mod.qaItems.length} Qs
                            </span>
                          </button>
                          <div className="flex shrink-0 items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => void onAddModuleToToday(mod)}
                              className="rounded-md bg-accent/12 px-2 py-1 text-[11px] font-medium text-accent hover:bg-accent/20"
                            >
                              Add to Today
                            </button>
                            <button
                              type="button"
                              onClick={() => void onDeleteModule(mod.id)}
                              className="rounded p-1 text-muted hover:text-p1"
                              aria-label="Delete module"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        {open && (
                          <div className="space-y-2.5 border-t border-subtle p-3.5">
                            {mod.qaItems.map((qa, i) => (
                              <div key={qa.id} className="space-y-1">
                                <div className="text-xs font-medium text-primary">
                                  {i + 1}. {qa.question}
                                </div>
                                <div className="text-xs leading-relaxed text-secondary">
                                  {qa.answer}
                                </div>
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
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {/* Quick add review concept */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newReviewTitle.trim()) return;
              void onAddReview({
                id: makeId('ret'),
                goalId: goals[0]?.id,
                conceptTitle: newReviewTitle.trim(),
                intervalDays: 7,
                easeFactor: 2.5,
                reps: 0,
                nextReviewDate: formatISOOffset(0),
              });
              setNewReviewTitle('');
            }}
            className="flex gap-2"
          >
            <input
              value={newReviewTitle}
              onChange={(e) => setNewReviewTitle(e.target.value)}
              placeholder="Add concept for spaced repetition…"
              className="min-w-0 flex-1 rounded-md border px-3 py-2 text-xs"
            />
            <button
              type="submit"
              className="shrink-0 rounded-md bg-accent px-3 py-2 text-xs font-medium text-white"
            >
              Add Review
            </button>
          </form>

          {reviews.length === 0 ? (
            <div className="rounded-lg border border-dashed border-subtle bg-surface/50 px-6 py-10 text-center text-xs text-muted">
              No spaced repetition reviews yet. Complete study tasks or add concepts above.
            </div>
          ) : (
            <div className="divide-y divide-subtle rounded-lg border border-subtle bg-surface">
              {reviews.map((item) => {
                const due = isDueTodayOrPast(item.nextReviewDate);
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 px-4 py-3"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-xs font-medium text-primary">
                        {item.conceptTitle}
                      </div>
                      <div className="mt-0.5 text-[11px] text-muted tabular">
                        {due ? (
                          <span className="text-p1">Due today</span>
                        ) : (
                          `Next ${formatShortDate(item.nextReviewDate)}`
                        )}{' '}
                        · {item.intervalDays}d interval · ease {item.easeFactor.toFixed(2)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenQuiz(item)}
                      className={`shrink-0 rounded-md px-3 py-1.5 text-xs font-medium ${
                        due
                          ? 'bg-accent text-white'
                          : 'border border-subtle text-secondary hover:text-primary'
                      }`}
                    >
                      {due ? 'Review' : 'Practice'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

function formatISOOffset(delta: number): string {
  const dt = new Date();
  dt.setDate(dt.getDate() + delta);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
