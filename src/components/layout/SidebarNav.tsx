import React from 'react';
import {
  Activity,
  Archive,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  GitBranch,
  Wrench,
} from 'lucide-react';
import { sfx } from '../../lib/sfx';
import type { NavView } from '../../types/models';

export const NAV_ITEMS: Array<{
  id: NavView;
  label: string;
  shortLabel: string;
  code: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'QUESTS', label: 'QUESTS', shortLabel: 'Quests', code: '01', icon: CheckSquare },
  { id: 'STATUS', label: 'STATUS', shortLabel: 'Status', code: '02', icon: Activity },
  { id: 'SKILL_TREE', label: 'SKILL TREE', shortLabel: 'Tree', code: '03', icon: GitBranch },
  { id: 'ARCHIVE', label: 'ARCHIVE', shortLabel: 'Archive', code: '04', icon: Archive },
  { id: 'FORGE', label: 'FORGE', shortLabel: 'Forge', code: '05', icon: Wrench },
];

interface SidebarNavProps {
  activeView: NavView;
  onSelect: (view: NavView) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  dueRetentionCount: number;
  activeQuestCount: number;
}

export const SidebarNav: React.FC<SidebarNavProps> = ({
  activeView,
  onSelect,
  collapsed,
  onToggleCollapse,
  dueRetentionCount,
  activeQuestCount,
}) => {
  return (
    <aside
      className={`hidden shrink-0 flex-col justify-between border-r border-[#00E5FF]/25 bg-[#04060C]/80 backdrop-blur-md transition-all duration-200 md:flex ${
        collapsed ? 'w-[68px]' : 'w-[220px]'
      }`}
    >
      <div className="flex flex-col gap-1 p-2.5">
        {!collapsed && (
          <div className="mb-2 flex items-center justify-between px-2 font-mono text-[9px] uppercase tracking-[0.18em] text-[#41536B]">
            <span>// MODULES</span>
            <span>V1.0</span>
          </div>
        )}

        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          const badge =
            item.id === 'QUESTS'
              ? activeQuestCount
              : item.id === 'ARCHIVE' && dueRetentionCount > 0
                ? dueRetentionCount
                : null;

          return (
            <button
              key={item.id}
              onMouseEnter={() => sfx.playHover()}
              onClick={() => {
                sfx.unlock();
                sfx.playTick();
                onSelect(item.id);
              }}
              className={`group relative flex items-center gap-3 rounded-[2px] border px-2 py-2.5 text-left transition-all duration-150 ${
                active
                  ? 'border-[#00E5FF]/45 bg-[#00E5FF]/12 text-[#E6F1FF] shadow-[0_0_12px_rgba(0,229,255,0.16)]'
                  : 'border-transparent text-[#7B8FA6] hover:border-[#00E5FF]/20 hover:bg-[#090F1E]/70 hover:text-[#E6F1FF]'
              }`}
              title={collapsed ? item.label : undefined}
            >
              {/* Active left glowing cyan bar */}
              {active && (
                <span
                  className="absolute bottom-1 left-0 top-1 w-[3px] bg-[#00E5FF]"
                  style={{ boxShadow: '0 0 10px #00E5FF' }}
                />
              )}

              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-[2px] border transition-colors ${
                  active
                    ? 'border-[#00E5FF]/70 bg-[#00E5FF]/15 text-[#00E5FF]'
                    : 'border-[#41536B]/70 bg-[#090F1E]/80 text-[#7B8FA6] group-hover:border-[#00E5FF]/45 group-hover:text-[#00E5FF]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
              </span>

              {!collapsed && (
                <>
                  <div className="flex min-w-0 flex-1 flex-col leading-none">
                    <span className="font-display text-[11px] font-bold tracking-[0.12em]">
                      {item.label}
                    </span>
                    <span className="mt-1 font-mono text-[9px] text-[#41536B]">
                      SYS.{item.code}
                    </span>
                  </div>
                  {badge !== null && badge > 0 && (
                    <span
                      className={`rounded-[2px] border px-1.5 py-0.5 font-mono text-[10px] font-bold tabular ${
                        item.id === 'ARCHIVE'
                          ? 'border-[#FF2A5F]/60 bg-[#FF2A5F]/15 text-[#FF2A5F]'
                          : 'border-[#00E5FF]/45 bg-[#00E5FF]/10 text-[#00E5FF]'
                      }`}
                    >
                      {badge}
                    </span>
                  )}
                </>
              )}
            </button>
          );
        })}
      </div>

      <div className="border-t border-[#00E5FF]/15 p-2.5">
        {!collapsed && (
          <div className="mb-2 border border-[#00E5FF]/15 bg-[#090F1E]/60 px-2.5 py-2 font-mono text-[9px] leading-relaxed text-[#7B8FA6]">
            <div className="text-[#00E5FF]">KEYS:</div>
            <div>J/K MOVE · SPC CLEAR</div>
            <div>S TIMER · N NEW</div>
          </div>
        )}
        <button
          onClick={() => {
            sfx.playTick();
            onToggleCollapse();
          }}
          className="flex w-full items-center justify-center gap-1.5 rounded-[2px] border border-[#41536B]/60 bg-[#090F1E]/60 py-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-[#7B8FA6] transition-colors hover:border-[#00E5FF]/50 hover:text-[#00E5FF]"
        >
          {collapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronLeft className="h-3.5 w-3.5" />}
          {!collapsed && <span>COLLAPSE</span>}
        </button>
      </div>
    </aside>
  );
};
