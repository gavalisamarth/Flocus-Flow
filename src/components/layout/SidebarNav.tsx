import React from 'react';
import {
  BookOpen,
  CheckCircle2,
  FolderKanban,
  Settings,
  Target,
  type LucideIcon,
} from 'lucide-react';
import type { NavView } from '../../types/models';

export const NAV_ITEMS: Array<{
  id: NavView;
  label: string;
  short: string;
  icon: LucideIcon;
}> = [
  { id: 'today', label: 'Today', short: 'Today', icon: CheckCircle2 },
  { id: 'goals', label: 'Goals', short: 'Goals', icon: Target },
  { id: 'study', label: 'Study Hub', short: 'Study', icon: BookOpen },
  { id: 'projects', label: 'Projects', short: 'Projects', icon: FolderKanban },
  { id: 'settings', label: 'Settings', short: 'Settings', icon: Settings },
];

interface SidebarNavProps {
  activeView: NavView;
  onSelect: (view: NavView) => void;
  activeTaskCount: number;
  dueReviewCount: number;
  userName: string;
}

export const SidebarNav: React.FC<SidebarNavProps> = ({
  activeView,
  onSelect,
  activeTaskCount,
  dueReviewCount,
  userName,
}) => {
  return (
    <aside className="hidden w-[220px] shrink-0 flex-col justify-between border-r border-subtle bg-surface md:flex">
      <div>
        <div className="flex h-14 items-center gap-2.5 border-b border-subtle px-5">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-accent text-xs font-bold text-white">
            F
          </div>
          <span className="text-sm font-semibold tracking-tight text-primary">FocusFlow</span>
        </div>

        <nav className="space-y-0.5 p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            const badge =
              item.id === 'today' && activeTaskCount > 0
                ? activeTaskCount
                : item.id === 'study' && dueReviewCount > 0
                  ? dueReviewCount
                  : null;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelect(item.id)}
                className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-[13px] font-medium transition-colors ${
                  active
                    ? 'bg-surface-hover text-primary'
                    : 'text-secondary hover:bg-surface-hover/60 hover:text-primary'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon
                    className={`h-4 w-4 ${active ? 'text-accent' : 'text-muted'}`}
                    strokeWidth={1.75}
                  />
                  <span>{item.label}</span>
                </span>
                {badge !== null && (
                  <span
                    className={`font-mono text-[11px] tabular ${
                      item.id === 'study' ? 'text-p1' : 'text-muted'
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-subtle px-4 py-3">
        <div className="truncate text-xs font-medium text-primary">{userName}</div>
        <div className="mt-0.5 font-mono text-[10px] text-muted">
          Keys: J/K · Space · S · N
        </div>
      </div>
    </aside>
  );
};
