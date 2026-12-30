import React from 'react';

interface XpBarProps {
  current: number;
  max: number;
  label?: string;
  compact?: boolean;
  color?: string;
  showNumbers?: boolean;
}

export const XpBar: React.FC<XpBarProps> = ({
  current,
  max,
  label,
  compact = false,
  color = '#00E5FF',
  showNumbers = true,
}) => {
  const safeMax = Math.max(1, max);
  const pct = Math.min(100, Math.max(0, (current / safeMax) * 100));

  return (
    <div className="w-full">
      {(label || showNumbers) && (
        <div className={`flex items-center justify-between font-mono tabular ${compact ? 'mb-1 text-[10px]' : 'mb-1.5 text-[11px]'}`}>
          <span className="uppercase tracking-[0.12em] text-[#7B8FA6]">{label || 'SYSTEM XP'}</span>
          {showNumbers && (
            <span className="font-semibold text-[#E6F1FF]">
              {Math.round(current)} <span className="text-[#41536B]">/</span>{' '}
              <span style={{ color }}>{safeMax} XP</span>
            </span>
          )}
        </div>
      )}
      <div
        className={`relative w-full overflow-hidden border border-[#00E5FF]/35 bg-[#04060C]/90 ${
          compact ? 'h-2' : 'h-2.5'
        }`}
      >
        <div
          className="h-full transition-all duration-300 ease-out"
          style={{
            width: `${pct}%`,
            background: `linear-gradient(90deg, ${color}B8, ${color})`,
            boxShadow: `0 0 12px ${color}88`,
          }}
        />
        {/* Segmented HUD ticks */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              'repeating-linear-gradient(to right, transparent 0px, transparent 19%, rgba(4, 6, 12, 0.55) 19%, rgba(4, 6, 12, 0.55) 20%)',
          }}
        />
      </div>
    </div>
  );
};
