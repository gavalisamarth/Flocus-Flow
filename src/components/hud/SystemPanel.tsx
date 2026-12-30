import React from 'react';
import { CornerBracket } from './CornerBracket';

export type HudTone = 'cyan' | 'crimson' | 'violet' | 'emerald' | 'amber' | 'muted';

const TONE_MAP: Record<HudTone, { border: string; accent: string; shadow: string }> = {
  cyan: {
    border: 'rgba(0, 229, 255, 0.35)',
    accent: '#00E5FF',
    shadow: '0 0 14px rgba(0, 229, 255, 0.16), inset 0 0 8px rgba(0, 229, 255, 0.05)',
  },
  crimson: {
    border: 'rgba(255, 42, 95, 0.42)',
    accent: '#FF2A5F',
    shadow: '0 0 14px rgba(255, 42, 95, 0.18), inset 0 0 8px rgba(255, 42, 95, 0.06)',
  },
  violet: {
    border: 'rgba(157, 78, 221, 0.42)',
    accent: '#9D4EDD',
    shadow: '0 0 14px rgba(157, 78, 221, 0.2), inset 0 0 8px rgba(157, 78, 221, 0.06)',
  },
  emerald: {
    border: 'rgba(0, 245, 160, 0.38)',
    accent: '#00F5A0',
    shadow: '0 0 14px rgba(0, 245, 160, 0.16), inset 0 0 8px rgba(0, 245, 160, 0.05)',
  },
  amber: {
    border: 'rgba(255, 183, 3, 0.42)',
    accent: '#FFB703',
    shadow: '0 0 14px rgba(255, 183, 3, 0.16), inset 0 0 8px rgba(255, 183, 3, 0.05)',
  },
  muted: {
    border: 'rgba(65, 83, 107, 0.45)',
    accent: '#41536B',
    shadow: 'none',
  },
};

interface SystemPanelProps {
  children: React.ReactNode;
  tone?: HudTone;
  brackets?: boolean;
  chamfer?: boolean;
  elevated?: boolean;
  className?: string;
  header?: React.ReactNode;
  onClick?: () => void;
}

export const SystemPanel: React.FC<SystemPanelProps> = ({
  children,
  tone = 'cyan',
  brackets = true,
  chamfer = false,
  elevated = false,
  className = '',
  header,
  onClick,
}) => {
  const styles = TONE_MAP[tone];
  return (
    <div
      onClick={onClick}
      className={`relative border transition-colors duration-150 ${
        elevated ? 'hud-glass-elevated' : 'hud-glass'
      } ${chamfer ? 'panel-chamfer' : 'rounded-[2px]'} ${className}`}
      style={{
        borderColor: styles.border,
        boxShadow: styles.shadow,
      }}
    >
      {brackets && !chamfer && <CornerBracket color={styles.accent} size={8} />}
      {header && (
        <div
          className="flex items-center justify-between border-b px-4 py-2.5"
          style={{ borderColor: styles.border }}
        >
          {header}
        </div>
      )}
      {children}
    </div>
  );
};
