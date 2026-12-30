import React from 'react';
import type { NavView } from '../../types/models';
import { NAV_ITEMS } from './SidebarNav';

interface MobileBottomNavProps {
  activeView: NavView;
  onSelect: (view: NavView) => void;
  dueReviewCount: number;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeView,
  onSelect,
  dueReviewCount,
}) => {
  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-30 flex items-center justify-around border-t border-subtle bg-surface/95 backdrop-blur-sm md:hidden"
      style={{ minHeight: '3.75rem', paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = activeView === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelect(item.id)}
            className={`relative flex flex-1 flex-col items-center justify-center gap-1 py-2 text-[10px] font-medium transition-colors ${
              active ? 'text-accent' : 'text-muted'
            }`}
          >
            <div className="relative">
              <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
              {item.id === 'study' && dueReviewCount > 0 && (
                <span className="absolute -right-2 -top-1 flex h-3.5 min-w-[14px] items-center justify-center rounded-full bg-p1 px-1 text-[9px] font-semibold text-white">
                  {dueReviewCount}
                </span>
              )}
            </div>
            <span>{item.short}</span>
          </button>
        );
      })}
    </nav>
  );
};
