import React, { useMemo, useState } from 'react';
import { CheckCircle2, Lock, Plus, Sparkles } from 'lucide-react';
import { formatShortDate } from '../lib/dateUtils';
import type { SkillDomain, SkillNode } from '../types/models';
import { GlowButton } from '../components/hud/GlowButton';
import { SystemPanel } from '../components/hud/SystemPanel';

interface SkillTreeViewProps {
  nodes: SkillNode[];
  onAddNodeAsQuest: (node: SkillNode) => Promise<void>;
  onCompleteNode: (node: SkillNode) => Promise<void>;
}

const DOMAIN_TABS: Array<{ id: SkillDomain; label: string; color: string }> = [
  { id: 'GATE', label: 'GATE IN', color: '#00E5FF' },
  { id: 'CYBER', label: 'CYBERSECURITY', color: '#00F5A0' },
  { id: 'AI', label: 'AI / ML', color: '#9D4EDD' },
];

const TIER_LABELS: Record<number, string> = {
  1: 'TIER I · CORE FUNDAMENTALS',
  2: 'TIER II · APPLIED FOUNDATIONS',
  3: 'TIER III · INTERMEDIATE MASTERY',
  4: 'TIER IV · S-RANK MASTERY',
};

export const SkillTreeView: React.FC<SkillTreeViewProps> = ({
  nodes,
  onAddNodeAsQuest,
  onCompleteNode,
}) => {
  const [domain, setDomain] = useState<SkillDomain>('GATE');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  const domainNodes = useMemo(
    () => nodes.filter((n) => n.domain === domain),
    [nodes, domain]
  );

  const tiers = useMemo(
    () =>
      ([1, 2, 3, 4] as const).map((tier) => ({
        tier,
        items: domainNodes.filter((n) => n.tier === tier),
      })),
    [domainNodes]
  );

  // Compute deterministic coordinates inside SVG viewBox (900 x 560)
  const positions = useMemo(() => {
    const map = new Map<string, { x: number; y: number }>();
    const rowY = [78, 212, 346, 480];
    tiers.forEach((t, rIdx) => {
      const count = t.items.length;
      t.items.forEach((node, idx) => {
        const x = (900 / (count + 1)) * (idx + 1);
        map.set(node.id, { x, y: rowY[rIdx] });
      });
    });
    return map;
  }, [tiers]);

  const edges = useMemo(() => {
    const list: Array<{ from: string; to: string; active: boolean; completed: boolean }> = [];
    for (const node of domainNodes) {
      for (const preId of node.prerequisites) {
        const pre = domainNodes.find((n) => n.id === preId);
        if (!pre) continue;
        list.push({
          from: preId,
          to: node.id,
          active: pre.status === 'completed' && node.status !== 'locked',
          completed: pre.status === 'completed' && node.status === 'completed',
        });
      }
    }
    return list;
  }, [domainNodes]);

  const selectedNode =
    domainNodes.find((n) => n.id === selectedNodeId) ||
    domainNodes.find((n) => n.status === 'unlocked') ||
    domainNodes[0];

  const completedCount = domainNodes.filter((n) => n.status === 'completed').length;
  const tabMeta = DOMAIN_TABS.find((d) => d.id === domain)!;

  return (
    <div className="space-y-4">
      {/* Header & Domain Tabs */}
      <SystemPanel tone="cyan" className="p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#00E5FF]">
              [ ABILITY TREE // PREREQUISITE GRAPH ]
            </div>
            <div className="mt-1 font-mono text-xs text-[#7B8FA6]">
              MASTERED:{' '}
              <span className="font-bold text-[#00F5A0] tabular">
                {completedCount} / {domainNodes.length}
              </span>{' '}
              NODES
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {DOMAIN_TABS.map((tab) => {
              const active = domain === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setDomain(tab.id);
                    setSelectedNodeId(null);
                  }}
                  className="border px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.12em] transition-all"
                  style={{
                    borderColor: active ? tab.color : 'rgba(65, 83, 107, 0.7)',
                    backgroundColor: active ? `${tab.color}20` : 'rgba(4, 6, 12, 0.7)',
                    color: active ? tab.color : '#7B8FA6',
                    boxShadow: active ? `0 0 12px ${tab.color}40` : 'none',
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </SystemPanel>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_320px]">
        {/* Interactive Graph */}
        <SystemPanel tone="cyan" className="overflow-x-auto p-3">
          {/* Desktop / Tablet SVG Graph */}
          <div className="hidden min-w-[680px] sm:block">
            <svg viewBox="0 0 900 560" className="w-full">
              {/* Tier bands & labels */}
              {[1, 2, 3, 4].map((t, idx) => {
                const y = 78 + idx * 134;
                return (
                  <g key={t}>
                    <line
                      x1={16}
                      y1={y}
                      x2={884}
                      y2={y}
                      stroke="rgba(0, 229, 255, 0.08)"
                      strokeDasharray="4 6"
                    />
                    <text
                      x={18}
                      y={y - 44}
                      fill="#41536B"
                      fontSize="10"
                      fontFamily="JetBrains Mono, monospace"
                      letterSpacing="1.6"
                    >
                      {TIER_LABELS[t]}
                    </text>
                  </g>
                );
              })}

              {/* Glowing Prerequisite Edges */}
              {edges.map((edge) => {
                const p1 = positions.get(edge.from);
                const p2 = positions.get(edge.to);
                if (!p1 || !p2) return null;
                const midY = (p1.y + p2.y) / 2;
                const d = `M ${p1.x} ${p1.y + 30} C ${p1.x} ${midY}, ${p2.x} ${midY}, ${p2.x} ${p2.y - 30}`;
                const stroke = edge.completed
                  ? '#00F5A0'
                  : edge.active
                    ? tabMeta.color
                    : '#41536B';
                return (
                  <path
                    key={`${edge.from}_${edge.to}`}
                    d={d}
                    fill="none"
                    stroke={stroke}
                    strokeWidth={edge.completed || edge.active ? 2.2 : 1.3}
                    strokeDasharray={edge.completed || edge.active ? undefined : '5 5'}
                    opacity={edge.completed || edge.active ? 0.85 : 0.45}
                  />
                );
              })}

              {/* Nodes */}
              {domainNodes.map((node) => {
                const pos = positions.get(node.id);
                if (!pos) return null;
                const selected = selectedNode?.id === node.id;
                const isLocked = node.status === 'locked';
                const isCompleted = node.status === 'completed';
                const stroke = isCompleted
                  ? '#00F5A0'
                  : isLocked
                    ? '#41536B'
                    : '#00E5FF';
                const fill = isCompleted
                  ? 'rgba(0, 245, 160, 0.14)'
                  : isLocked
                    ? 'rgba(9, 15, 30, 0.72)'
                    : 'rgba(0, 229, 255, 0.14)';

                return (
                  <g
                    key={node.id}
                    transform={`translate(${pos.x - 102}, ${pos.y - 30})`}
                    onClick={() => setSelectedNodeId(node.id)}
                    className="cursor-pointer"
                  >
                    <rect
                      width={204}
                      height={60}
                      rx={2}
                      fill={fill}
                      stroke={selected ? '#E6F1FF' : stroke}
                      strokeWidth={selected ? 2.2 : 1.5}
                      strokeDasharray={isLocked ? '5 3' : undefined}
                    />
                    <text
                      x={12}
                      y={20}
                      fill={stroke}
                      fontSize="9"
                      fontFamily="JetBrains Mono, monospace"
                      fontWeight="700"
                    >
                      {isCompleted ? '[✓] COMPLETED' : isLocked ? '[x] LOCKED' : '[◉] UNLOCKED'} · +{node.xpReward}XP
                    </text>
                    <text
                      x={12}
                      y={42}
                      fill={isLocked ? '#7B8FA6' : '#E6F1FF'}
                      fontSize="11.5"
                      fontFamily="Space Grotesk, sans-serif"
                      fontWeight="600"
                    >
                      {node.title.length > 26 ? `${node.title.slice(0, 25)}…` : node.title}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Mobile Compact Tiered List */}
          <div className="space-y-4 sm:hidden">
            {tiers.map(({ tier, items }) => (
              <div key={tier} className="space-y-2">
                <div className="font-mono text-[10px] tracking-[0.12em] text-[#7B8FA6]">
                  {TIER_LABELS[tier]}
                </div>
                <div className="space-y-1.5">
                  {items.map((node) => {
                    const selected = selectedNode?.id === node.id;
                    return (
                      <button
                        key={node.id}
                        type="button"
                        onClick={() => setSelectedNodeId(node.id)}
                        className={`flex w-full items-center justify-between border px-3 py-2 text-left ${
                          node.status === 'completed'
                            ? 'border-[#00F5A0]/60 bg-[#00F5A0]/10 text-[#00F5A0]'
                            : node.status === 'unlocked'
                              ? 'border-[#00E5FF]/60 bg-[#00E5FF]/10 text-[#00E5FF]'
                              : 'border-dashed border-[#41536B] bg-[#04060C]/70 text-[#7B8FA6]'
                        } ${selected ? 'ring-1 ring-[#E6F1FF]' : ''}`}
                      >
                        <span className="text-xs font-semibold text-[#E6F1FF]">{node.title}</span>
                        <span className="font-mono text-[9px] uppercase">{node.status}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </SystemPanel>

        {/* Node Inspector Panel */}
        <SystemPanel
          tone={
            selectedNode?.status === 'completed'
              ? 'emerald'
              : selectedNode?.status === 'locked'
                ? 'muted'
                : 'cyan'
          }
          header={
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#00E5FF]">
              // NODE INSPECTOR
            </span>
          }
          className="h-fit"
        >
          {selectedNode && (
            <div className="space-y-4 p-4">
              <div>
                <div className="flex items-center justify-between font-mono text-[10px]">
                  <span className="text-[#7B8FA6]">TIER {selectedNode.tier} · {selectedNode.domain}</span>
                  <span
                    className={`font-bold uppercase ${
                      selectedNode.status === 'completed'
                        ? 'text-[#00F5A0]'
                        : selectedNode.status === 'unlocked'
                          ? 'text-[#00E5FF]'
                          : 'text-[#7B8FA6]'
                    }`}
                  >
                    {selectedNode.status}
                  </span>
                </div>
                <h3 className="mt-1.5 font-display text-base font-bold tracking-[0.06em] text-[#E6F1FF]">
                  {selectedNode.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#7B8FA6]">
                  {selectedNode.description}
                </p>
              </div>

              <div className="border border-[#00E5FF]/20 bg-[#04060C]/75 p-3 font-mono text-[11px]">
                <div className="flex justify-between">
                  <span className="text-[#7B8FA6]">XP REWARD</span>
                  <span className="font-bold text-[#00F5A0]">+{selectedNode.xpReward} XP</span>
                </div>
                {selectedNode.completedAt && (
                  <div className="mt-1 flex justify-between">
                    <span className="text-[#7B8FA6]">CLEARED ON</span>
                    <span className="text-[#E6F1FF]">{formatShortDate(selectedNode.completedAt)}</span>
                  </div>
                )}
              </div>

              {selectedNode.prerequisites.length > 0 && (
                <div>
                  <div className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#7B8FA6]">
                    PREREQUISITES
                  </div>
                  <div className="space-y-1.5">
                    {selectedNode.prerequisites.map((preId) => {
                      const pre = nodes.find((n) => n.id === preId);
                      if (!pre) return null;
                      const done = pre.status === 'completed';
                      return (
                        <button
                          key={preId}
                          type="button"
                          onClick={() => setSelectedNodeId(preId)}
                          className={`flex w-full items-center gap-2 border px-2.5 py-1.5 text-left font-mono text-[10px] ${
                            done
                              ? 'border-[#00F5A0]/45 bg-[#00F5A0]/10 text-[#00F5A0]'
                              : 'border-[#41536B] bg-[#04060C] text-[#7B8FA6]'
                          }`}
                        >
                          {done ? (
                            <CheckCircle2 className="h-3 w-3 shrink-0" />
                          ) : (
                            <Lock className="h-3 w-3 shrink-0" />
                          )}
                          <span className="truncate">{pre.title}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="space-y-2 pt-1">
                {selectedNode.status === 'unlocked' && (
                  <>
                    <GlowButton
                      tone="cyan"
                      size="md"
                      fullWidth
                      brackets
                      onClick={() => onAddNodeAsQuest(selectedNode)}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      ADD AS QUEST
                    </GlowButton>
                    <GlowButton
                      tone="emerald"
                      size="sm"
                      fullWidth
                      onClick={() => onCompleteNode(selectedNode)}
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      MARK MASTERED
                    </GlowButton>
                  </>
                )}

                {selectedNode.status === 'locked' && (
                  <div className="border border-dashed border-[#41536B] bg-[#04060C]/70 px-3 py-2 font-mono text-[10px] text-[#7B8FA6]">
                    [x] Clear prerequisite nodes above to unlock this ability.
                  </div>
                )}

                {selectedNode.status === 'completed' && (
                  <div className="border border-[#00F5A0]/45 bg-[#00F5A0]/10 px-3 py-2 font-mono text-[10px] text-[#00F5A0]">
                    [✓] Ability mastered. Downstream nodes unlocked automatically.
                  </div>
                )}
              </div>
            </div>
          )}
        </SystemPanel>
      </div>
    </div>
  );
};
