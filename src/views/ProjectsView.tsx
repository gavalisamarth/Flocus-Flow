import React, { useState } from 'react';
import { Archive, Plus, Trash2 } from 'lucide-react';
import { makeId } from '../lib/dateUtils';
import type { Milestone, Project } from '../types/models';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';

interface ProjectsViewProps {
  projects: Project[];
  milestones: Milestone[];
  onAddProject: (project: Project) => Promise<void>;
  onUpdateProject: (id: string, patch: Partial<Project>) => Promise<void>;
  onDeleteProject: (id: string) => Promise<void>;
  onAddMilestone: (ms: Milestone) => Promise<void>;
  onIncrementMilestone: (ms: Milestone) => Promise<void>;
  onDeleteMilestone: (id: string) => Promise<void>;
}

export const ProjectsView: React.FC<ProjectsViewProps> = ({
  projects,
  milestones,
  onAddProject,
  onUpdateProject,
  onDeleteProject,
  onAddMilestone,
  onIncrementMilestone,
  onDeleteMilestone,
}) => {
  const [showNew, setShowNew] = useState(false);
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [tags, setTags] = useState('');
  const [addingMsFor, setAddingMsFor] = useState<string | null>(null);
  const [msTitle, setMsTitle] = useState('');
  const [msTags, setMsTags] = useState('');
  const [msTarget, setMsTarget] = useState(4);
  const [confirmDelete, setConfirmDelete] = useState<Project | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await onAddProject({
      id: makeId('proj'),
      title: title.trim(),
      description: desc.trim(),
      skillTags: tags
        .split(',')
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean),
      status: 'active',
      createdAt: new Date().toISOString(),
    });
    setTitle('');
    setDesc('');
    setTags('');
    setShowNew(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-secondary">
          Link applied projects so matching study tasks auto-suggest practical deliverables.
        </p>
        <button
          type="button"
          onClick={() => setShowNew((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-white hover:opacity-90"
        >
          <Plus className="h-3.5 w-3.5" />
          New Project
        </button>
      </div>

      {showNew && (
        <form
          onSubmit={(e) => void handleCreate(e)}
          className="space-y-2.5 rounded-lg border border-subtle bg-surface p-4"
        >
          <input
            autoFocus
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Project name (e.g., RoadGuard, Flowmate, CTF Lab)"
            className="w-full rounded-md border px-3 py-2 text-sm"
          />
          <input
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            placeholder="Short description"
            className="w-full rounded-md border px-3 py-2 text-xs"
          />
          <input
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder="Skill tags (comma-separated: python, esp32, networking)"
            className="w-full rounded-md border px-3 py-2 text-xs"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowNew(false)}
              className="rounded-md border border-subtle px-3 py-1.5 text-xs text-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-md bg-accent px-3.5 py-1.5 text-xs font-medium text-white"
            >
              Create
            </button>
          </div>
        </form>
      )}

      {projects.length === 0 ? (
        <div className="rounded-lg border border-dashed border-subtle bg-surface/50 px-6 py-12 text-center text-xs text-muted">
          No projects added yet. Create one to link milestones with your daily checklist.
        </div>
      ) : (
        <div className="space-y-4">
          {projects.map((proj) => {
            const pMilestones = milestones.filter((m) => m.projectId === proj.id);
            return (
              <div key={proj.id} className="rounded-lg border border-subtle bg-surface p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="truncate text-sm font-semibold text-primary">{proj.title}</h3>
                      {proj.status === 'archived' && (
                        <span className="rounded bg-canvas px-1.5 py-0.5 text-[10px] text-muted">
                          Archived
                        </span>
                      )}
                    </div>
                    {proj.description && (
                      <p className="mt-0.5 text-xs text-secondary">{proj.description}</p>
                    )}
                    {proj.skillTags.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {proj.skillTags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded bg-canvas px-1.5 py-0.5 font-mono text-[10px] text-muted"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setAddingMsFor(addingMsFor === proj.id ? null : proj.id)}
                      className="rounded-md border border-subtle px-2 py-1 text-[11px] font-medium text-secondary hover:text-primary"
                    >
                      + Milestone
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void onUpdateProject(proj.id, {
                          status: proj.status === 'active' ? 'archived' : 'active',
                        })
                      }
                      aria-label="Archive project"
                      className="rounded p-1.5 text-muted hover:text-primary"
                    >
                      <Archive className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(proj)}
                      aria-label="Delete project"
                      className="rounded p-1.5 text-muted hover:text-p1"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {addingMsFor === proj.id && (
                  <div className="mt-3 space-y-2 rounded-md border border-subtle bg-canvas p-3">
                    <input
                      value={msTitle}
                      onChange={(e) => setMsTitle(e.target.value)}
                      placeholder="Milestone title"
                      className="w-full rounded border px-2.5 py-1.5 text-xs"
                    />
                    <div className="flex flex-wrap gap-2">
                      <input
                        value={msTags}
                        onChange={(e) => setMsTags(e.target.value)}
                        placeholder="Tags (sensors, api…)"
                        className="min-w-[120px] flex-1 rounded border px-2.5 py-1.5 text-xs"
                      />
                      <input
                        type="number"
                        min={1}
                        max={20}
                        value={msTarget}
                        onChange={(e) => setMsTarget(Number(e.target.value) || 4)}
                        className="w-16 rounded border px-2 py-1.5 font-mono text-xs tabular"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!msTitle.trim()) return;
                          void onAddMilestone({
                            id: makeId('ms'),
                            projectId: proj.id,
                            title: msTitle.trim(),
                            skillTags: msTags
                              .split(',')
                              .map((t) => t.trim().toLowerCase())
                              .filter(Boolean),
                            progressPct: 0,
                            targetCount: Math.max(1, msTarget),
                            completedCount: 0,
                            artifacts: [],
                          });
                          setMsTitle('');
                          setMsTags('');
                          setAddingMsFor(null);
                        }}
                        className="rounded bg-accent px-3 py-1.5 text-xs font-medium text-white"
                      >
                        Add
                      </button>
                    </div>
                  </div>
                )}

                {pMilestones.length > 0 && (
                  <div className="mt-4 space-y-3 border-t border-subtle pt-3">
                    {pMilestones.map((ms) => (
                      <div key={ms.id} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="truncate font-medium text-primary">{ms.title}</span>
                          <div className="flex shrink-0 items-center gap-2 font-mono text-[11px] tabular">
                            <span className="text-muted">
                              {ms.completedCount}/{ms.targetCount}
                            </span>
                            <button
                              type="button"
                              disabled={ms.progressPct >= 100}
                              onClick={() => void onIncrementMilestone(ms)}
                              className="rounded border border-subtle px-1.5 py-0.5 text-[10px] text-primary hover:bg-surface-hover disabled:opacity-40"
                            >
                              +1
                            </button>
                            <button
                              type="button"
                              onClick={() => void onDeleteMilestone(ms.id)}
                              className="text-muted hover:text-p1"
                              aria-label="Delete milestone"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-canvas">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${ms.progressPct}%`,
                              backgroundColor:
                                ms.progressPct >= 100
                                  ? 'var(--accent-success)'
                                  : 'var(--accent-primary)',
                            }}
                          />
                        </div>
                        {ms.artifacts.length > 0 && (
                          <div className="space-y-0.5 pt-1 text-[11px] text-muted">
                            {ms.artifacts.map((art) => (
                              <div key={art.id} className="flex justify-between gap-2">
                                <span className="truncate">{art.label}</span>
                                <span className="shrink-0 font-mono text-[10px] text-accent">
                                  {art.ref}
                                </span>
                              </div>
                            ))}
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
      )}

      <ConfirmDialog
        open={confirmDelete !== null}
        title={`Delete "${confirmDelete?.title}"?`}
        description="All milestones and attached artifacts for this project will be removed."
        confirmLabel="Delete Project"
        onCancel={() => setConfirmDelete(null)}
        onConfirm={() => {
          if (confirmDelete) {
            void onDeleteProject(confirmDelete.id);
            setConfirmDelete(null);
          }
        }}
      />
    </div>
  );
};
