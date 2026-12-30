import React from 'react';
import { RANK_STYLES } from '../../lib/rpgEngine';
import type { HunterRank } from '../../types/models';

interface RankBadgeProps {
  rank: HunterRank;
  level?: number;
  size?: 'sm' | 'md' | 'lg';
}

export const RankBadge: React.FC<RankBadgeProps> = ({ rank, level, size = 'sm' }) => {
  const style = RANK_STYLES[rank];
  const isNational = rank === 'NATIONAL LEVEL';

  const pad =
    size === 'lg'
      ? 'px-3.5 py-1.5 text-xs tracking-[0.14em]'
      : size === 'md'
        ? 'px-2.5 py-1 text-[11px] tracking-[0.12em]'
        : 'px-2 py-0.5 text-[10px] tracking-[0.1em]';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-[2px] border font-mono font-bold uppercase tabular ${pad} ${
        isNational ? 'badge-national text-[#04060C]' : ''
      }`}
      style={
        isNational
          ? { borderColor: style.border, boxShadow: style.glow }
          : {
              color: style.color,
              backgroundColor: style.bg,
              borderColor: style.border,
              boxShadow: style.glow,
            }
      }
    >
      {typeof level === 'number' && (
        <>
          <span className={isNational ? 'text-[#04060C]' : 'text-[#E6F1FF]'}>LV.{level}</span>
          <span className="opacity-45">|</span>
        </>
      )}
      <span>{style.label}</span>
    </span>
  );
};
