import React from 'react';
import { Moon, Plus } from 'lucide-react';
import { CAPACITY_META } from '../../lib/capacityEngine';
import { formatHeaderDate } from '../../lib/dateUtils';
import type { CapacityMode, NavView } from '../../types/models';

const VIEW_TITLES: Record<NavView, string> = {
  today: 'Today',
  goals: 'Goals',
  study: 'Study Hub',
  projects: 'Projects',
  settings: 'Settings',
};

interface AppHeaderProps {
  activeView: NavView;
  capacityMode: CapacityMode;
  onCycleCapacity: () => void;
  onOpenPreflight: () => void;
  onOpenAddTask: () => void;
}

export const AppHeader: React.FC<AppHeaderProps> = ({
  activeView,
  capacityMode,
  onCycleCapacity,
  onOpenPreflight,
  onOpenAddTask,
}) => {
  const cap = CAPACITY_META[capacityMode];

  return (
    <header
      className="sticky top-0 z-30 flex w-full items-center justify-between gap-2 border-b border-subtle bg-canvas/95 px-4 backdrop-blur-sm md:px-6"
      style={{ minHeight: '3.5rem', paddingTop: 'env(safe-area-inset-top, 0px)' }}
    >
      <div className="flex min-w-0 items-baseline gap-2.5">
        <h1 className="truncate text-[15px] font-semibold text-primary md:text-base">
          {VIEW_TITLES[activeView]}
        </h1>
        {activeView === 'today' && (
          <span className="hidden font-mono text-xs text-muted sm:inline">
            {formatHeaderDate()}
          </span>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={onCycleCapacity}
          title={`Capacity: ${cap.label}. Tap to switch.`}
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-subtle bg-surface px-2.5 text-xs font-medium text-secondary hover:bg-surface-hover hover:text-primary"
        >
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: cap.color }}
          />
          <span className="hidden sm:inline">{cap.label}</span>
          <span className="sm:hidden">{cap.short}</span>
        </button>

        <button
          type="button"
          onClick={onOpenPreflight}
          aria-label="Pre-Flight check"
          title="Evening Pre-Flight"
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-subtle bg-surface px-2.5 text-xs font-medium text-secondary hover:bg-surface-hover hover:text-primary"
        >
          <Moon className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span className="hidden sm:inline">Pre-Flight</span>
        </button>

        <button
          type="button"
          onClick={onOpenAddTask}
          className="inline-flex h-8 items-center gap-1 rounded-md bg-accent px-2.5 text-xs font-medium text-white hover:opacity-90 sm:px-3"
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={2} />
          <span className="hidden sm:inline">Add Task</span>
        </button>
      </div>
    </header>
  );
};
