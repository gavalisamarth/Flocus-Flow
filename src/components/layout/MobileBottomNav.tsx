import React from 'react';
import { sfx } from '../../lib/sfx';
import type { NavView } from '../../types/models';
import { NAV_ITEMS } from './SidebarNav';

interface MobileBottomNavProps {
  activeView: NavView;
  onSelect: (view: NavView) => void;
  dueRetentionCount: number;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeView,
  onSelect,
  dueRetentionCount,
}) => {
  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 flex items-center justify-around border-t border-[#00E5FF]/35 bg-[#04060C]/95 px-1 backdrop-blur-md md:hidden"
      style={{
        minHeight: '4rem',
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
      }}
    >
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = activeView === item.id;
        return (
          <button
            key={item.id}
            onClick={() => {
              sfx.unlock();
              sfx.playTick();
              onSelect(item.id);
            }}
            className={`relative flex flex-1 flex-col items-center justify-center gap-1 py-1.5 transition-colors ${
              active ? 'text-[#00E5FF]' : 'text-[#7B8FA6]'
            }`}
          >
            {active && (
              <span
                className="absolute top-0 h-[2px] w-10 bg-[#00E5FF]"
                style={{ boxShadow: '0 0 8px #00E5FF' }}
              />
            )}
            <div className="relative flex h-7 w-7 items-center justify-center rounded-[2px] border border-current/40 bg-[#090F1E]/80">
              <Icon className="h-3.5 w-3.5" />
              {item.id === 'ARCHIVE' && dueRetentionCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-3.5 w-3.5 items-center justify-center bg-[#FF2A5F] font-mono text-[8px] font-bold text-[#E6F1FF]">
                  {dueRetentionCount}
                </span>
              )}
            </div>
            <span className="font-mono text-[9px] font-semibold uppercase tracking-[0.06em]">
              {item.shortLabel}
            </span>
          </button>
        );
      })}
    </nav>
  );
};
