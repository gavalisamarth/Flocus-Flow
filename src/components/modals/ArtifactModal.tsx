import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Link2, X } from 'lucide-react';
import type { Milestone, Project } from '../../types/models';
import { CornerBracket } from '../hud/CornerBracket';
import { GlowButton } from '../hud/GlowButton';

interface ArtifactModalProps {
  open: boolean;
  project?: Project;
  milestone?: Milestone;
  taskTitle: string;
  onSkip: () => void;
  onSave: (label: string, ref: string) => Promise<void>;
}

export const ArtifactModal: React.FC<ArtifactModalProps> = ({
  open,
  project,
  milestone,
  taskTitle,
  onSkip,
  onSave,
}) => {
  const [label, setLabel] = useState('');
  const [ref, setRef] = useState('');

  if (!open || !project || !milestone) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSave(label.trim() || taskTitle, ref.trim() || 'completed-step');
    setLabel('');
    setRef('');
  };

  return (
    <div
      className="fixed inset-0 z-[76] flex items-center justify-center bg-[#04060C]/80 p-4 backdrop-blur-sm"
      onClick={onSkip}
    >
      <motion.form
        onSubmit={handleSubmit}
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        onClick={(e) => e.stopPropagation()}
        className="hud-glass-elevated relative w-full max-w-md border border-[#9D4EDD]/65 p-5 shadow-[0_0_28px_rgba(157,78,221,0.25)]"
      >
        <CornerBracket color="#9D4EDD" size={12} />

        <div className="mb-3 flex items-center justify-between border-b border-[#9D4EDD]/30 pb-2.5">
          <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#D8B4FE]">
            <Link2 className="h-3.5 w-3.5" />
            <span>LOG FORGE ARTIFACT</span>
          </div>
          <button type="button" onClick={onSkip} className="text-[#7B8FA6] hover:text-[#E6F1FF]">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="mb-4 font-mono text-[11px] text-[#7B8FA6]">
          Milestone advanced:{' '}
          <span className="font-bold text-[#E6F1FF]">
            {project.title} → {milestone.title}
          </span>
        </div>

        <div className="space-y-3">
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.1em] text-[#7B8FA6]">
              Artifact Label
            </label>
            <input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder={taskTitle}
              className="w-full border border-[#41536B] bg-[#04060C] px-3 py-1.5 font-mono text-xs text-[#E6F1FF] placeholder-[#41536B] focus:border-[#9D4EDD] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.1em] text-[#7B8FA6]">
              Commit / Script / Note Ref
            </label>
            <input
              value={ref}
              onChange={(e) => setRef(e.target.value)}
              placeholder="e.g., git:a82f9c1 or scripts/filter.py"
              className="w-full border border-[#41536B] bg-[#04060C] px-3 py-1.5 font-mono text-xs text-[#E6F1FF] placeholder-[#41536B] focus:border-[#9D4EDD] focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-4 flex justify-end gap-2">
          <GlowButton tone="muted" size="xs" onClick={onSkip}>
            SKIP
          </GlowButton>
          <GlowButton type="submit" tone="violet" size="xs" brackets>
            ATTACH ARTIFACT
          </GlowButton>
        </div>
      </motion.form>
    </div>
  );
};
