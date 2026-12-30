import React, { useMemo, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { CAPACITY_META, evaluateCapacityMode } from '../../lib/capacityEngine';
import { makeId, toLocalDateKey } from '../../lib/dateUtils';
import type { FixedBlock, PreflightLog, UpcomingExam } from '../../types/models';

const PERSONAL_OPTIONS = ['Gym', 'Going Out', 'Friends', 'Low Energy'];

interface PreFlightModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (log: PreflightLog) => Promise<void>;
}

export const PreFlightModal: React.FC<PreFlightModalProps> = ({ open, onClose, onSave }) => {
  const [blocks, setBlocks] = useState<FixedBlock[]>([
    { label: 'Classes / Work', hours: 5, active: true },
    { label: 'Lab / Meetings', hours: 2, active: false },
    { label: 'Commute', hours: 1, active: false },
  ]);
  const [exams, setExams] = useState<UpcomingExam[]>([]);
  const [examName, setExamName] = useState('');
  const [examDays, setExamDays] = useState(14);
  const [examUrgency, setExamUrgency] = useState<UpcomingExam['urgency']>('medium');
  const [personalPlans, setPersonalPlans] = useState<string[]>([]);
  const [notes, setNotes] = useState('');

  const result = useMemo(
    () => evaluateCapacityMode(blocks, exams, personalPlans),
    [blocks, exams, personalPlans]
  );

  if (!open) return null;

  const meta = CAPACITY_META[result.mode];

  const handleSave = async () => {
    await onSave({
      id: makeId('pf'),
      date: toLocalDateKey(),
      fixedBlocks: blocks,
      upcomingExams: exams,
      personalPlans,
      calculatedMode: result.mode,
      notes: notes.trim(),
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/55 p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="my-auto w-full max-w-md rounded-lg border border-subtle bg-surface p-5"
      >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-primary">Evening Pre-Flight</h3>
            <p className="text-[11px] text-muted">Plan tomorrow&apos;s load in 60 seconds.</p>
          </div>
          <button type="button" onClick={onClose} className="text-muted hover:text-primary">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4">
          {/* 1. Tomorrow's schedule */}
          <div>
            <div className="mb-2 text-xs font-medium text-secondary">1. Tomorrow&apos;s Schedule</div>
            <div className="space-y-1.5">
              {blocks.map((b, i) => (
                <div
                  key={b.label}
                  className="flex items-center justify-between rounded-md border border-subtle bg-canvas px-3 py-2"
                >
                  <label className="flex cursor-pointer items-center gap-2 text-xs text-primary">
                    <input
                      type="checkbox"
                      checked={b.active}
                      onChange={() =>
                        setBlocks((prev) =>
                          prev.map((x, idx) => (idx === i ? { ...x, active: !x.active } : x))
                        )
                      }
                      className="accent-accent"
                    />
                    <span>{b.label}</span>
                  </label>
                  <div className="flex items-center gap-1 font-mono text-xs">
                    <input
                      type="number"
                      min={0.5}
                      max={14}
                      step={0.5}
                      value={b.hours}
                      onChange={(e) =>
                        setBlocks((prev) =>
                          prev.map((x, idx) =>
                            idx === i ? { ...x, hours: Number(e.target.value) || 1 } : x
                          )
                        )
                      }
                      className="w-14 rounded border px-1.5 py-0.5 text-right tabular"
                    />
                    <span className="text-muted">h</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 2. Upcoming exams / deadlines */}
          <div>
            <div className="mb-2 text-xs font-medium text-secondary">
              2. Upcoming Exams / Deadlines
            </div>
            {exams.length > 0 && (
              <div className="mb-2 space-y-1">
                {exams.map((ex, i) => (
                  <div
                    key={`${ex.subject}_${i}`}
                    className="flex items-center justify-between rounded border border-subtle bg-canvas px-2.5 py-1.5 text-xs"
                  >
                    <span className="truncate text-primary">
                      {ex.subject} · {ex.daysUntil}d ({ex.urgency})
                    </span>
                    <button
                      type="button"
                      onClick={() => setExams((prev) => prev.filter((_, idx) => idx !== i))}
                      className="text-muted hover:text-p1"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <div className="flex flex-wrap gap-1.5">
              <input
                value={examName}
                onChange={(e) => setExamName(e.target.value)}
                placeholder="Add exam or deadline"
                className="min-w-[140px] flex-1 rounded border px-2.5 py-1.5 text-xs"
              />
              <input
                type="number"
                min={0}
                max={365}
                value={examDays}
                onChange={(e) => setExamDays(Number(e.target.value) || 0)}
                className="w-14 rounded border px-2 py-1.5 font-mono text-xs tabular"
                title="Days away"
              />
              <select
                value={examUrgency}
                onChange={(e) => setExamUrgency(e.target.value as UpcomingExam['urgency'])}
                className="rounded border px-2 py-1.5 text-xs"
              >
                <option value="low">Low</option>
                <option value="medium">Med</option>
                <option value="high">High</option>
              </select>
              <button
                type="button"
                onClick={() => {
                  if (!examName.trim()) return;
                  setExams((prev) => [
                    ...prev,
                    { subject: examName.trim(), daysUntil: examDays, urgency: examUrgency },
                  ]);
                  setExamName('');
                }}
                className="rounded border border-subtle px-2 py-1.5 text-secondary hover:bg-surface-hover"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* 3. Personal plans / energy */}
          <div>
            <div className="mb-2 text-xs font-medium text-secondary">
              3. Personal Plans / Energy
            </div>
            <div className="flex flex-wrap gap-1.5">
              {PERSONAL_OPTIONS.map((opt) => {
                const active = personalPlans.includes(opt);
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() =>
                      setPersonalPlans((prev) =>
                        prev.includes(opt) ? prev.filter((x) => x !== opt) : [...prev, opt]
                      )
                    }
                    className={`rounded-md border px-2.5 py-1 text-xs transition-colors ${
                      active
                        ? 'border-accent bg-accent/15 text-accent'
                        : 'border-subtle text-secondary hover:bg-surface-hover'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>

          <input
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Quick note (optional)"
            className="w-full rounded-md border px-3 py-1.5 text-xs"
          />

          <div className="rounded-md border border-subtle bg-canvas p-3">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-secondary">Recommended mode</span>
              <span style={{ color: meta.color }}>{meta.label}</span>
            </div>
            <p className="mt-1 text-[11px] text-muted">{result.reason}</p>
          </div>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-subtle px-3.5 py-1.5 text-xs font-medium text-secondary hover:bg-surface-hover"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void handleSave()}
            className="rounded-md bg-accent px-4 py-1.5 text-xs font-medium text-white hover:opacity-90"
          >
            Apply {meta.label}
          </button>
        </div>
      </div>
    </div>
  );
};
