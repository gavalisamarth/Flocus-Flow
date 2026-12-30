import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Moon, Plus, Trash2, X } from 'lucide-react';
import { CAPACITY_META, evaluateCapacityMode } from '../../lib/capacityEngine';
import { toLocalDateKey } from '../../lib/dateUtils';
import type { FixedBlock, PreflightLog, UpcomingExam } from '../../types/models';
import { CornerBracket } from '../hud/CornerBracket';
import { GlowButton } from '../hud/GlowButton';

interface EveningPreflightModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (log: PreflightLog) => Promise<void>;
}

const SOCIAL_CHIPS = ['Gym', 'Going Out', 'Friends', 'Low Energy', 'Club / Event'];

export const EveningPreflightModal: React.FC<EveningPreflightModalProps> = ({
  open,
  onClose,
  onSave,
}) => {
  const [fixedBlocks, setFixedBlocks] = useState<FixedBlock[]>([
    { label: 'College Lectures', hours: 5, active: true },
    { label: 'Instrumentation Lab', hours: 2, active: true },
    { label: 'Commute / Travel', hours: 1.5, active: false },
  ]);
  const [exams, setExams] = useState<UpcomingExam[]>([
    { subject: 'Sensors & Transducers Test', daysUntil: 28, urgency: 'MEDIUM' },
  ]);
  const [newExamSubject, setNewExamSubject] = useState('');
  const [newExamDays, setNewExamDays] = useState(14);
  const [newExamUrgency, setNewExamUrgency] = useState<UpcomingExam['urgency']>('MEDIUM');
  const [socialPlans, setSocialPlans] = useState<string[]>([]);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const evaluation = useMemo(
    () => evaluateCapacityMode(fixedBlocks, exams, socialPlans),
    [fixedBlocks, exams, socialPlans]
  );

  if (!open) return null;

  const toggleBlock = (idx: number) => {
    setFixedBlocks((prev) =>
      prev.map((b, i) => (i === idx ? { ...b, active: !b.active } : b))
    );
  };

  const updateBlockHours = (idx: number, hours: number) => {
    setFixedBlocks((prev) =>
      prev.map((b, i) => (i === idx ? { ...b, hours: Math.max(0.5, hours) } : b))
    );
  };

  const addExam = () => {
    if (!newExamSubject.trim()) return;
    setExams((prev) => [
      ...prev,
      { subject: newExamSubject.trim(), daysUntil: Math.max(0, newExamDays), urgency: newExamUrgency },
    ]);
    setNewExamSubject('');
  };

  const toggleSocial = (chip: string) => {
    setSocialPlans((prev) =>
      prev.includes(chip) ? prev.filter((c) => c !== chip) : [...prev, chip]
    );
  };

  const handleConfirm = async () => {
    setSaving(true);
    try {
      await onSave({
        id: `pf_${Date.now()}`,
        date: toLocalDateKey(),
        fixedBlocks,
        upcomingExams: exams,
        socialPlans,
        calculatedMode: evaluation.mode,
        notes: notes.trim(),
        createdAt: new Date().toISOString(),
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const meta = CAPACITY_META[evaluation.mode];

  return (
    <div
      className="fixed inset-0 z-[74] flex items-center justify-center overflow-y-auto bg-[#04060C]/82 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.18 }}
        onClick={(e) => e.stopPropagation()}
        className="hud-glass-elevated relative my-auto w-full max-w-xl border border-[#00E5FF]/55 p-5 shadow-[0_0_38px_rgba(0,229,255,0.2)]"
      >
        <CornerBracket color="#00E5FF" size={14} />

        <div className="mb-4 flex items-start justify-between border-b border-[#00E5FF]/25 pb-3">
          <div>
            <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#00E5FF]">
              <Moon className="h-3.5 w-3.5" />
              <span>EVENING PRE-FLIGHT // 60s BURNOUT GUARDRAIL</span>
            </div>
            <h2 className="mt-1 font-display text-base font-bold tracking-[0.08em] text-[#E6F1FF]">
              CALIBRATE TOMORROW&apos;S CAPACITY
            </h2>
          </div>
          <button
            onClick={onClose}
            className="border border-[#41536B] p-1 text-[#7B8FA6] hover:border-[#00E5FF] hover:text-[#00E5FF]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="space-y-4">
          {/* 1. Fixed Load */}
          <div>
            <div className="mb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#00E5FF]">
              01 · Tomorrow&apos;s Fixed Load
            </div>
            <div className="space-y-2">
              {fixedBlocks.map((block, idx) => (
                <div
                  key={block.label}
                  className={`flex items-center justify-between gap-2 border px-3 py-2 ${
                    block.active
                      ? 'border-[#00E5FF]/45 bg-[#00E5FF]/8'
                      : 'border-[#41536B]/50 bg-[#04060C]/60 opacity-65'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleBlock(idx)}
                    className="flex items-center gap-2 text-left font-mono text-xs text-[#E6F1FF]"
                  >
                    <span className={block.active ? 'text-[#00F5A0]' : 'text-[#41536B]'}>
                      {block.active ? '[✓]' : '[ ]'}
                    </span>
                    <span>{block.label}</span>
                  </button>
                  <div className="flex items-center gap-1.5 font-mono text-xs tabular">
                    <input
                      type="number"
                      min={0.5}
                      max={12}
                      step={0.5}
                      value={block.hours}
                      onChange={(e) => updateBlockHours(idx, Number(e.target.value))}
                      className="w-16 border border-[#41536B] bg-[#04060C] px-1.5 py-0.5 text-right text-[#E6F1FF]"
                    />
                    <span className="text-[#7B8FA6]">h</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 2. Upcoming Exams */}
          <div>
            <div className="mb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#FF2A5F]">
              02 · Upcoming Exams / Hard Deadlines
            </div>
            <div className="space-y-1.5">
              {exams.map((ex, i) => (
                <div
                  key={`${ex.subject}_${i}`}
                  className="flex items-center justify-between border border-[#41536B]/60 bg-[#090F1E]/70 px-3 py-1.5 font-mono text-xs"
                >
                  <span className="truncate text-[#E6F1FF]">{ex.subject}</span>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-[#7B8FA6] tabular">{ex.daysUntil}d</span>
                    <span
                      className={`border px-1.5 py-0.5 text-[9px] font-bold ${
                        ex.urgency === 'HIGH'
                          ? 'border-[#FF2A5F]/70 text-[#FF2A5F]'
                          : ex.urgency === 'MEDIUM'
                            ? 'border-[#FFB703]/70 text-[#FFB703]'
                            : 'border-[#00E5FF]/50 text-[#00E5FF]'
                      }`}
                    >
                      {ex.urgency}
                    </span>
                    <button
                      type="button"
                      onClick={() => setExams((prev) => prev.filter((_, idx) => idx !== i))}
                      className="text-[#7B8FA6] hover:text-[#FF2A5F]"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-2 flex flex-wrap gap-1.5">
              <input
                value={newExamSubject}
                onChange={(e) => setNewExamSubject(e.target.value)}
                placeholder="Add exam/deadline..."
                className="min-w-[140px] flex-1 border border-[#41536B] bg-[#04060C] px-2.5 py-1 font-mono text-xs text-[#E6F1FF] placeholder-[#41536B]"
              />
              <input
                type="number"
                min={0}
                max={365}
                value={newExamDays}
                onChange={(e) => setNewExamDays(Number(e.target.value))}
                className="w-16 border border-[#41536B] bg-[#04060C] px-2 py-1 font-mono text-xs text-[#E6F1FF]"
                title="Days until exam"
              />
              <select
                value={newExamUrgency}
                onChange={(e) => setNewExamUrgency(e.target.value as UpcomingExam['urgency'])}
                className="border border-[#41536B] bg-[#04060C] px-2 py-1 font-mono text-xs text-[#E6F1FF]"
              >
                <option value="LOW">LOW</option>
                <option value="MEDIUM">MED</option>
                <option value="HIGH">HIGH</option>
              </select>
              <GlowButton tone="muted" size="xs" onClick={addExam}>
                <Plus className="h-3 w-3" />
              </GlowButton>
            </div>
          </div>

          {/* 3. Personal / Social Plans */}
          <div>
            <div className="mb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#9D4EDD]">
              03 · Personal / Energy Flags
            </div>
            <div className="flex flex-wrap gap-1.5">
              {SOCIAL_CHIPS.map((chip) => {
                const active = socialPlans.includes(chip);
                return (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => toggleSocial(chip)}
                    className={`border px-2.5 py-1 font-mono text-[10px] font-bold uppercase transition-colors ${
                      active
                        ? chip === 'Low Energy'
                          ? 'border-[#FF2A5F] bg-[#FF2A5F]/20 text-[#FF2A5F]'
                          : 'border-[#9D4EDD] bg-[#9D4EDD]/20 text-[#D8B4FE]'
                        : 'border-[#41536B] bg-[#04060C] text-[#7B8FA6] hover:text-[#E6F1FF]'
                    }`}
                  >
                    {chip}
                  </button>
                );
              })}
            </div>
          </div>

          <input
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional one-line log note..."
            className="w-full border border-[#41536B] bg-[#04060C] px-3 py-1.5 font-mono text-xs text-[#E6F1FF] placeholder-[#41536B]"
          />

          {/* Computed Guardrail Result */}
          <div
            className="border p-3.5"
            style={{
              borderColor: meta.border,
              backgroundColor: meta.bg,
            }}
          >
            <div className="flex items-center justify-between font-mono">
              <span className="text-[10px] uppercase tracking-[0.14em] text-[#E6F1FF]">
                COMPUTED GUARDRAIL
              </span>
              <span className="text-xs font-bold" style={{ color: meta.color }}>
                {meta.badgeText}
              </span>
            </div>
            <p className="mt-1 font-mono text-[11px] leading-snug text-[#E6F1FF]/90">
              {evaluation.reason}
            </p>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-[#00E5FF]/20 pt-3">
          <span className="font-mono text-[11px] text-[#00F5A0]">REWARD: +1 VIT · +15 XP</span>
          <div className="flex gap-2">
            <GlowButton tone="muted" size="sm" onClick={onClose}>
              CANCEL
            </GlowButton>
            <GlowButton
              tone="emerald"
              size="sm"
              brackets
              disabled={saving}
              onClick={handleConfirm}
            >
              LOCK MODE
            </GlowButton>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
