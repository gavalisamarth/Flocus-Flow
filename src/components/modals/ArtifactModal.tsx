import React, { useState } from 'react';
import { X } from 'lucide-react';
import type { Milestone, Project } from '../../types/models';

interface ArtifactModalProps {
  open: boolean;
  project?: Project;
  milestone?: Milestone;
  defaultLabel: string;
  onSkip: () => void;
  onSave: (label: string, ref: string) => Promise<void>;
}

export const ArtifactModal: React.FC<ArtifactModalProps> = ({
  open,
  project,
  milestone,
  defaultLabel,
  onSkip,
  onSave,
}) => {
  const [label, setLabel] = useState('');
  const [ref, setRef] = useState('');

  if (!open || !project || !milestone) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSave(label.trim() || defaultLabel, ref.trim() || 'completed');
    setLabel('');
    setRef('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
      onClick={onSkip}
    >
      <form
        onSubmit={(e) => void submit(e)}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-lg border border-subtle bg-surface p-5"
      >
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-primary">Attach Artifact</h3>
          <button type="button" onClick={onSkip} className="text-muted hover:text-primary">
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="mb-4 text-xs text-secondary">
          Progress updated on <strong>{project.title}</strong> — {milestone.title}.
        </p>
        <div className="space-y-2.5">
          <input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder={defaultLabel}
            className="w-full rounded-md border px-3 py-2 text-xs"
          />
          <input
            value={ref}
            onChange={(e) => setRef(e.target.value)}
            placeholder="URL, commit hash, or filename"
            className="w-full rounded-md border px-3 py-2 text-xs"
          />
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={onSkip}
            className="rounded-md border border-subtle px-3 py-1.5 text-xs text-secondary"
          >
            Skip
          </button>
          <button
            type="submit"
            className="rounded-md bg-accent px-3.5 py-1.5 text-xs font-medium text-white"
          >
            Save
          </button>
        </div>
      </form>
    </div>
  );
};
