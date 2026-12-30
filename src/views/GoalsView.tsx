import React, { useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Lock,
  Pause,
  Play,
  Plus,
  Send,
  Trash2,
} from 'lucide-react';
import { makeId } from '../lib/dateUtils';
import { GOAL_COLORS } from '../lib/goalGenerator';
import type {
  Goal,
  GoalLevel,
  GoalPriority,
  GoalType,
  SkillNode,
} from '../types/models';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';

interface GoalsViewProps {
  goals: Goal[];
  skillNodes: SkillNode[];
  onAddGoal: (goal: Goal) => Promise<void>;
  onUpdateGoal: (id: string, patch: Partial<Goal>) => Promise<void>;
  onDeleteGoal: (id: string) => Promise<void>;
  onSendNodeToToday: (node: SkillNode, goal: Goal) => Promise<void>;
  onToggleNodeStatus: (node: SkillNode) => Promise<void>;
  onAddCustomNode: (node: SkillNode) => Promise<void>;
  onUpdateNodeTitle: (nodeId: string, title: string) => Promise<void>;
  onDeleteNode: (nodeId: string) => Promise<void>;
}

const TIER_NAMES: Record<number, string> = {
  1: 'Tier 1 · Fundamentals',
  2: 'Tier 2 · Applied Foundations',
  3: 'Tier 3 · Intermediate Practice',
  4: 'Tier 4 · Advanced Mastery',
};

export const GoalsView: React.FC<GoalsViewProps> = ({
  goals,
  skillNodes,
  onAddGoal,
  onUpdateGoal,
  onDeleteGoal,
  onSendNodeToToday,
  onToggleNodeStatus,
  onAddCustomNode,
  onUpdateNodeTitle,
  onDeleteNode,
}) => {
  const [selectedGoalId, setSelectedGoalId] = useState<string | null>(goals[0]?.id || null);
  const [showNewForm, setShowNewForm] = useState(false);
  const [title, setTitle] = useState('');
  const [type, setType] = useState<GoalType>('long_term');
  const [level, setLevel] = useState<GoalLevel>('beginner');
  const [priority, setPriority] = useState<GoalPriority>('medium');
  const [targetDate, setTargetDate] = useState('');

  const [newNodeTitle, setNewNodeTitle] = useState('');
  const [newNodeTier, setNewNodeTier] = useState<1 | 2 | 3 | 4>(1);
  const [editingNodeId, setEditingNodeId] = useState<string | null>(null);
  const [editingNodeTitle, setEditingNodeTitle] = useState('');
  const [confirmDeleteGoal, setConfirmDeleteGoal] = useState<Goal | null>(null);

  const selectedGoal = goals.find((g) => g.id === selectedGoalId) || goals[0] || null;
  const nodesForGoal = selectedGoal
    ? skillNodes.filter((n) => n.goalId === selectedGoal.id).sort((a, b) => a.order - b.order)
    : [];

  const handleCreateGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const goal: Goal = {
      id: makeId('goal'),
      title: title.trim(),
      type,
      startingLevel: level,
      priority,
      targetDate: targetDate || undefined,
      status: 'active',
      color: GOAL_COLORS[goals.length % GOAL_COLORS.length],
      createdAt: new Date().toISOString(),
    };
    await onAddGoal(goal);
    setSelectedGoalId(goal.id);
    setTitle('');
    setTargetDate('');
    setShowNewForm(false);
  };

  const handleAddNode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGoal || !newNodeTitle.trim()) return;
    await onAddCustomNode({
      id: makeId('node'),
      goalId: selectedGoal.id,
      tier: newNodeTier,
      title: newNodeTitle.trim(),
      description: 'Custom roadmap step.',
      prerequisites: [],
      status: 'unlocked',
      order: nodesForGoal.length,
    });
    setNewNodeTitle('');
  };

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-secondary">
          Add, pause, edit, or delete goals and customize each 4-tier skill roadmap.
        </p>
        <button
          type="button"
          onClick={() => setShowNewForm((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-white hover:opacity-90"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Goal
        </button>
      </div>

      {/* Add Goal Form */}
      {showNewForm && (
        <form
          onSubmit={(e) => void handleCreateGoal(e)}
          className="space-y-3 rounded-lg border border-subtle bg-surface p-4"
        >
          <input
            autoFocus
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Goal title (e.g., PLC / SCADA, System Design, Finance)"
            className="w-full rounded-md border px-3 py-2 text-sm"
          />
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <select
              value={type}
              onChange={(e) => setType(e.target.value as GoalType)}
              className="rounded-md border px-2 py-1.5 text-xs"
            >
              <option value="long_term">Long-Term Track</option>
              <option value="short_term">Short-Term Deadline</option>
            </select>
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value as GoalLevel)}
              className="rounded-md border px-2 py-1.5 text-xs"
            >
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as GoalPriority)}
              className="rounded-md border px-2 py-1.5 text-xs"
            >
              <option value="high">High priority</option>
              <option value="medium">Medium priority</option>
              <option value="low">Low priority</option>
            </select>
            <input
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="rounded-md border px-2 py-1.5 text-xs"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowNewForm(false)}
              className="rounded-md border border-subtle px-3 py-1.5 text-xs text-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-md bg-accent px-3.5 py-1.5 text-xs font-medium text-white"
            >
              Create Goal
            </button>
          </div>
        </form>
      )}

      {goals.length === 0 ? (
        <div className="rounded-lg border border-dashed border-subtle bg-surface/50 px-6 py-12 text-center">
          <p className="text-sm font-medium text-primary">No goals yet</p>
          <p className="mt-1 text-xs text-muted">
            Click <strong>+ Add Goal</strong> to generate a 4-tier skill roadmap.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[270px_1fr]">
          {/* Goal List */}
          <div className="space-y-2">
            {goals.map((goal) => {
              const gNodes = skillNodes.filter((n) => n.goalId === goal.id);
              const doneCount = gNodes.filter((n) => n.status === 'completed').length;
              const pct = gNodes.length > 0 ? Math.round((doneCount / gNodes.length) * 100) : 0;
              const active = selectedGoal?.id === goal.id;
              return (
                <button
                  key={goal.id}
                  type="button"
                  onClick={() => setSelectedGoalId(goal.id)}
                  className={`w-full rounded-lg border p-3.5 text-left transition-colors ${
                    active
                      ? 'border-accent bg-surface'
                      : 'border-subtle bg-surface/60 hover:bg-surface'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-2 text-sm font-medium text-primary">
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: goal.color }}
                      />
                      <span className="truncate">{goal.title}</span>
                    </span>
                    {goal.status === 'paused' && (
                      <span className="shrink-0 rounded bg-canvas px-1.5 py-0.5 text-[10px] text-muted">
                        Paused
                      </span>
                    )}
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-muted tabular">
                    <span>
                      {doneCount}/{gNodes.length} completed
                    </span>
                    <span>{pct}%</span>
                  </div>
                  <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-canvas">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${pct}%`, backgroundColor: goal.color }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected Goal Roadmap */}
          {selectedGoal && (
            <div className="min-w-0 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-subtle bg-surface p-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: selectedGoal.color }}
                    />
                    <h2 className="truncate text-base font-semibold text-primary">
                      {selectedGoal.title}
                    </h2>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-2 text-[11px] text-muted">
                    <span>{selectedGoal.type === 'short_term' ? 'Short-term' : 'Long-term'}</span>
                    <span>·</span>
                    <span className="capitalize">{selectedGoal.priority} priority</span>
                    {selectedGoal.targetDate && (
                      <>
                        <span>·</span>
                        <span>Due {selectedGoal.targetDate}</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      void onUpdateGoal(selectedGoal.id, {
                        status: selectedGoal.status === 'active' ? 'paused' : 'active',
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-md border border-subtle px-2.5 py-1.5 text-xs text-secondary hover:bg-surface-hover hover:text-primary"
                  >
                    {selectedGoal.status === 'active' ? (
                      <>
                        <Pause className="h-3.5 w-3.5" /> Pause
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5" /> Resume
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteGoal(selectedGoal)}
                    className="inline-flex items-center gap-1 rounded-md border border-subtle px-2.5 py-1.5 text-xs text-p1 hover:bg-p1/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </div>
              </div>

              {/* 4-Tier Clean List */}
              <div className="space-y-4">
                {([1, 2, 3, 4] as const).map((tier) => {
                  const tierNodes = nodesForGoal.filter((n) => n.tier === tier);
                  if (tierNodes.length === 0) return null;
                  return (
                    <div key={tier} className="space-y-2">
                      <h3 className="px-0.5 text-xs font-semibold text-secondary">
                        {TIER_NAMES[tier]}
                      </h3>
                      <div className="space-y-1.5">
                        {tierNodes.map((node) => {
                          const isEditing = editingNodeId === node.id;
                          return (
                            <div
                              key={node.id}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-subtle bg-surface px-3.5 py-2.5"
                            >
                              <div className="flex min-w-0 flex-1 items-center gap-2.5">
                                <button
                                  type="button"
                                  onClick={() => void onToggleNodeStatus(node)}
                                  aria-label="Toggle node status"
                                  className="shrink-0"
                                >
                                  {node.status === 'completed' ? (
                                    <CheckCircle2 className="h-4 w-4 text-success" />
                                  ) : node.status === 'locked' ? (
                                    <Lock className="h-4 w-4 text-muted" />
                                  ) : (
                                    <Circle className="h-4 w-4 text-accent" />
                                  )}
                                </button>

                                {isEditing ? (
                                  <input
                                    autoFocus
                                    value={editingNodeTitle}
                                    onChange={(e) => setEditingNodeTitle(e.target.value)}
                                    onBlur={() => {
                                      if (editingNodeTitle.trim()) {
                                        void onUpdateNodeTitle(node.id, editingNodeTitle.trim());
                                      }
                                      setEditingNodeId(null);
                                    }}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') {
                                        if (editingNodeTitle.trim()) {
                                          void onUpdateNodeTitle(node.id, editingNodeTitle.trim());
                                        }
                                        setEditingNodeId(null);
                                      }
                                    }}
                                    className="min-w-0 flex-1 rounded border px-2 py-0.5 text-xs"
                                  />
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingNodeId(node.id);
                                      setEditingNodeTitle(node.title);
                                    }}
                                    className={`min-w-0 flex-1 truncate text-left text-xs font-medium ${
                                      node.status === 'completed'
                                        ? 'text-muted line-through'
                                        : node.status === 'locked'
                                          ? 'text-muted'
                                          : 'text-primary'
                                    }`}
                                    title="Click to rename"
                                  >
                                    {node.title}
                                  </button>
                                )}
                              </div>

                              <div className="flex shrink-0 items-center gap-1.5">
                                {node.status === 'unlocked' && (
                                  <button
                                    type="button"
                                    onClick={() => void onSendNodeToToday(node, selectedGoal)}
                                    className="inline-flex items-center gap-1 rounded-md bg-accent/12 px-2 py-1 text-[11px] font-medium text-accent hover:bg-accent/20"
                                  >
                                    <Send className="h-3 w-3" />
                                    Send to Today
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => void onDeleteNode(node.id)}
                                  className="rounded p-1 text-muted hover:text-p1"
                                  aria-label="Delete node"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Add custom roadmap node */}
              <form
                onSubmit={(e) => void handleAddNode(e)}
                className="flex flex-wrap gap-2 rounded-lg border border-subtle bg-surface p-3"
              >
                <select
                  value={newNodeTier}
                  onChange={(e) => setNewNodeTier(Number(e.target.value) as 1 | 2 | 3 | 4)}
                  className="rounded-md border px-2 py-1.5 text-xs"
                >
                  <option value={1}>Tier 1</option>
                  <option value={2}>Tier 2</option>
                  <option value={3}>Tier 3</option>
                  <option value={4}>Tier 4</option>
                </select>
                <input
                  value={newNodeTitle}
                  onChange={(e) => setNewNodeTitle(e.target.value)}
                  placeholder="Add custom roadmap step…"
                  className="min-w-[160px] flex-1 rounded-md border px-3 py-1.5 text-xs"
                />
                <button
                  type="submit"
                  className="rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-white hover:opacity-90"
                >
                  Add Step
                </button>
              </form>
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={confirmDeleteGoal !== null}
        title={`Delete "${confirmDeleteGoal?.title}"?`}
        description="This removes its roadmap nodes, linked Drive folders, syllabus modules, reviews, and tasks from local storage."
        confirmLabel="Delete Goal"
        onCancel={() => setConfirmDeleteGoal(null)}
        onConfirm={() => {
          if (confirmDeleteGoal) {
            void onDeleteGoal(confirmDeleteGoal.id);
            setConfirmDeleteGoal(null);
            setSelectedGoalId(null);
          }
        }}
      />
    </div>
  );
};
