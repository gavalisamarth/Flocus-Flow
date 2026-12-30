import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Link2, X } from 'lucide-react';
import { toLocalDateKey } from '../../lib/dateUtils';
import { buildMicroDeliverable, findBestMilestoneMatch } from '../../lib/projectLinker';
import { calculateQuestXp, DOMAIN_META } from '../../lib/rpgEngine';
import type { Domain, Milestone, Priority, Project, Task, TaskType } from '../../types/models';
import { CornerBracket } from '../hud/CornerBracket';
import { GlowButton } from '../hud/GlowButton';

interface AddQuestModalProps {
  open: boolean;
  onClose: () => void;
  projects: Project[];
  milestones: Milestone[];
  onCreate: (task: Task) => Promise<void>;
}

export const AddQuestModal: React.FC<AddQuestModalProps> = ({
  open,
  onClose,
  projects,
  milestones,
  onCreate,
}) => {
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<Priority>('P2');
  const [domain, setDomain] = useState<Domain>('GATE');
  const [taskType, setTaskType] = useState<TaskType>('study');
  const [estimatedMin, setEstimatedMin] = useState(35);
  const [tagInput, setTagInput] = useState('');
  const [customMicro, setCustomMicro] = useState('');

  const parsedTags = useMemo(
    () =>
      tagInput
        .split(',')
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean),
    [tagInput]
  );

  const match = useMemo(() => {
    if (!title.trim() && parsedTags.length === 0) return null;
    return findBestMilestoneMatch(title, parsedTags, projects, milestones);
  }, [title, parsedTags, projects, milestones]);

  const xpPreview = calculateQuestXp(estimatedMin, priority, taskType);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const microDeliverable =
      customMicro.trim() ||
      (match
        ? buildMicroDeliverable(match.project.title, match.milestone.title, match.matchedTags)
        : undefined);

    const newTask: Task = {
      id: `task_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: title.trim(),
      microDeliverable,
      priority,
      domain,
      taskType,
      estimatedMin: Math.max(5, estimatedMin),
      actualMin: 0,
      xpReward: xpPreview,
      projectMilestoneId: match?.milestone.id,
      completed: false,
      createdAt: new Date().toISOString(),
      dueDate: toLocalDateKey(),
      tags: parsedTags,
    };

    await onCreate(newTask);
    setTitle('');
    setTagInput('');
    setCustomMicro('');
    setEstimatedMin(35);
    setPriority('P2');
    setTaskType('study');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[72] flex items-center justify-center bg-[#04060C]/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.form
        onSubmit={handleSubmit}
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.16 }}
        onClick={(e) => e.stopPropagation()}
        className="hud-glass-elevated relative w-full max-w-lg border border-[#00E5FF]/55 p-5 shadow-[0_0_32px_rgba(0,229,255,0.22)]"
      >
        <CornerBracket color="#00E5FF" size={12} />

        <div className="mb-4 flex items-center justify-between border-b border-[#00E5FF]/25 pb-3">
          <div className="font-display text-sm font-bold uppercase tracking-[0.14em] text-[#00E5FF]">
            [ + REGISTER NEW QUEST ]
          </div>
          <button
            type="button"
            onClick={onClose}
            className="border border-[#41536B] p-1 text-[#7B8FA6] hover:border-[#00E5FF] hover:text-[#00E5FF]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.12em] text-[#7B8FA6]">
              Atomic Quest Directive
            </label>
            <input
              autoFocus
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Solve 10 PID tuning numericals or Build nmap enum script"
              className="w-full border border-[#00E5FF]/40 bg-[#04060C]/90 px-3 py-2 text-sm text-[#E6F1FF] placeholder-[#41536B] focus:border-[#00E5FF] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.12em] text-[#7B8FA6]">
                Priority
              </label>
              <div className="grid grid-cols-3 gap-1">
                {(['P1', 'P2', 'P3'] as Priority[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPriority(p)}
                    className={`border py-1.5 font-mono text-[11px] font-bold transition-colors ${
                      priority === p
                        ? p === 'P1'
                          ? 'border-[#FF2A5F] bg-[#FF2A5F]/20 text-[#FF2A5F]'
                          : p === 'P2'
                            ? 'border-[#00E5FF] bg-[#00E5FF]/20 text-[#00E5FF]'
                            : 'border-[#00F5A0] bg-[#00F5A0]/15 text-[#00F5A0]'
                        : 'border-[#41536B]/70 bg-[#04060C] text-[#7B8FA6]'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.12em] text-[#7B8FA6]">
                Domain
              </label>
              <select
                value={domain}
                onChange={(e) => setDomain(e.target.value as Domain)}
                className="w-full border border-[#41536B] bg-[#04060C] px-2 py-1.5 font-mono text-[11px] text-[#E6F1FF] focus:border-[#00E5FF] focus:outline-none"
              >
                {(['GATE', 'SEM', 'CYBER', 'AI'] as Domain[]).map((d) => (
                  <option key={d} value={d}>
                    {DOMAIN_META[d].label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.12em] text-[#7B8FA6]">
                Type
              </label>
              <select
                value={taskType}
                onChange={(e) => setTaskType(e.target.value as TaskType)}
                className="w-full border border-[#41536B] bg-[#04060C] px-2 py-1.5 font-mono text-[11px] text-[#E6F1FF] focus:border-[#00E5FF] focus:outline-none"
              >
                <option value="study">STUDY (1.0x)</option>
                <option value="qa">Q&A (1.0x)</option>
                <option value="project">PROJECT (1.25x)</option>
                <option value="quiz">QUIZ (1.4x)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.12em] text-[#7B8FA6]">
                <span>Estimated Duration</span>
                <span className="font-bold text-[#00E5FF] tabular">~{estimatedMin}m</span>
              </label>
              <input
                type="range"
                min={10}
                max={150}
                step={5}
                value={estimatedMin}
                onChange={(e) => setEstimatedMin(Number(e.target.value))}
                className="hud-slider mt-2 w-full"
              />
            </div>

            <div>
              <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.12em] text-[#7B8FA6]">
                Skill Tags (comma-separated)
              </label>
              <input
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                placeholder="sensors, python, linux, n8n..."
                className="w-full border border-[#41536B] bg-[#04060C] px-2.5 py-1.5 font-mono text-[11px] text-[#E6F1FF] placeholder-[#41536B] focus:border-[#00E5FF] focus:outline-none"
              />
            </div>
          </div>

          {/* Live Bi-Directional Project Match */}
          {match && (
            <div className="border border-[#9D4EDD]/60 bg-[#9D4EDD]/12 px-3 py-2 font-mono text-[11px]">
              <div className="flex items-center gap-1.5 font-bold text-[#D8B4FE]">
                <Link2 className="h-3.5 w-3.5" />
                AUTO-LINKED: {match.project.title} → {match.milestone.title}
              </div>
              <div className="mt-0.5 text-[10px] text-[#7B8FA6]">
                Matched tags: {match.matchedTags.join(', ')}
              </div>
            </div>
          )}

          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.12em] text-[#7B8FA6]">
              Optional Micro-Deliverable Note
            </label>
            <input
              value={customMicro}
              onChange={(e) => setCustomMicro(e.target.value)}
              placeholder="Override auto-generated 15m deliverable..."
              className="w-full border border-[#41536B] bg-[#04060C] px-2.5 py-1.5 font-mono text-[11px] text-[#E6F1FF] placeholder-[#41536B] focus:border-[#00E5FF] focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-[#00E5FF]/20 pt-4">
          <div className="font-mono text-xs tabular">
            <span className="text-[#7B8FA6]">REWARD: </span>
            <span className="font-bold text-[#00F5A0]">+{xpPreview} XP</span>
          </div>
          <div className="flex gap-2">
            <GlowButton tone="muted" size="sm" onClick={onClose}>
              CANCEL
            </GlowButton>
            <GlowButton type="submit" tone="cyan" size="sm" brackets>
              DEPLOY QUEST
            </GlowButton>
          </div>
        </div>
      </motion.form>
    </div>
  );
};
