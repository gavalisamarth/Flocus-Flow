import React, { useEffect, useMemo, useState } from 'react';
import { Link2, X } from 'lucide-react';
import { makeId, toLocalDateKey } from '../../lib/dateUtils';
import { buildMicroDeliverable, matchTaskToMilestone } from '../../lib/projectLinker';
import type { Goal, Milestone, Priority, Project, Task, TaskType } from '../../types/models';

interface TaskModalProps {
  open: boolean;
  editingTask: Task | null;
  goals: Goal[];
  projects: Project[];
  milestones: Milestone[];
  onClose: () => void;
  onSave: (task: Task, isEdit: boolean) => Promise<void>;
}

export const TaskModal: React.FC<TaskModalProps> = ({
  open,
  editingTask,
  goals,
  projects,
  milestones,
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [priority, setPriority] = useState<Priority>('P2');
  const [goalId, setGoalId] = useState<string>('');
  const [taskType, setTaskType] = useState<TaskType>('study');
  const [estimatedMin, setEstimatedMin] = useState(30);
  const [tagInput, setTagInput] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editingTask) {
      setTitle(editingTask.title);
      setNotes(editingTask.notes || '');
      setPriority(editingTask.priority);
      setGoalId(editingTask.goalId || '');
      setTaskType(editingTask.taskType);
      setEstimatedMin(editingTask.estimatedMin);
      setTagInput((editingTask.tags || []).join(', '));
    } else {
      setTitle('');
      setNotes('');
      setPriority('P2');
      setGoalId(goals.find((g) => g.status === 'active')?.id || '');
      setTaskType('study');
      setEstimatedMin(30);
      setTagInput('');
    }
  }, [open, editingTask, goals]);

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
    return matchTaskToMilestone(title, parsedTags, projects, milestones);
  }, [title, parsedTags, projects, milestones]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const micro =
      editingTask?.microDeliverable ||
      (match ? buildMicroDeliverable(match.project.title, match.milestone.title) : undefined);

    const task: Task = editingTask
      ? {
          ...editingTask,
          title: title.trim(),
          notes: notes.trim() || undefined,
          priority,
          goalId: goalId || undefined,
          taskType,
          estimatedMin: Math.max(5, estimatedMin),
          tags: parsedTags,
          projectMilestoneId: editingTask.projectMilestoneId || match?.milestone.id,
          microDeliverable: micro,
        }
      : {
          id: makeId('task'),
          goalId: goalId || undefined,
          title: title.trim(),
          notes: notes.trim() || undefined,
          microDeliverable: micro,
          priority,
          taskType,
          projectMilestoneId: match?.milestone.id,
          estimatedMin: Math.max(5, estimatedMin),
          actualMin: 0,
          completed: false,
          createdAt: new Date().toISOString(),
          dueDate: toLocalDateKey(),
          tags: parsedTags,
        };

    await onSave(task, Boolean(editingTask));
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
      onClick={onClose}
    >
      <form
        onSubmit={(e) => void handleSubmit(e)}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-lg border border-subtle bg-surface p-5"
      >
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-primary">
            {editingTask ? 'Edit Task' : 'New Task'}
          </h3>
          <button type="button" onClick={onClose} className="text-muted hover:text-primary">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3.5">
          <input
            autoFocus
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Task title"
            className="w-full rounded-md border px-3 py-2 text-sm"
          />

          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Notes (optional)"
            className="w-full rounded-md border px-3 py-2 text-xs"
          />

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="mb-1 block text-[11px] text-secondary">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as Priority)}
                className="w-full rounded-md border px-2 py-1.5 text-xs"
              >
                <option value="P1">P1 Must Do</option>
                <option value="P2">P2 Core Focus</option>
                <option value="P3">P3 Quick Win</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-secondary">Type</label>
              <select
                value={taskType}
                onChange={(e) => setTaskType(e.target.value as TaskType)}
                className="w-full rounded-md border px-2 py-1.5 text-xs"
              >
                <option value="study">Study</option>
                <option value="qa">Q&amp;A</option>
                <option value="project">Project</option>
                <option value="review">Review</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-secondary">Est. (min)</label>
              <input
                type="number"
                min={5}
                max={240}
                step={5}
                value={estimatedMin}
                onChange={(e) => setEstimatedMin(Number(e.target.value) || 30)}
                className="w-full rounded-md border px-2 py-1.5 font-mono text-xs tabular"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] text-secondary">Goal</label>
              <select
                value={goalId}
                onChange={(e) => setGoalId(e.target.value)}
                className="w-full rounded-md border px-2 py-1.5 text-xs"
              >
                <option value="">None</option>
                {goals.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-secondary">Tags</label>
              <input
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                placeholder="python, sensors…"
                className="w-full rounded-md border px-2.5 py-1.5 text-xs"
              />
            </div>
          </div>

          {match && (
            <div className="flex items-center gap-2 rounded-md border border-accent/30 bg-accent/10 px-3 py-2 text-xs text-primary">
              <Link2 className="h-3.5 w-3.5 shrink-0 text-accent" />
              <span className="truncate">
                Linked to <strong>{match.project.title}</strong>: {match.milestone.title}
              </span>
            </div>
          )}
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
            type="submit"
            className="rounded-md bg-accent px-4 py-1.5 text-xs font-medium text-white hover:opacity-90"
          >
            {editingTask ? 'Save' : 'Add Task'}
          </button>
        </div>
      </form>
    </div>
  );
};
