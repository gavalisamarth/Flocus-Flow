import React from 'react';
import { sfx } from '../../lib/sfx';
import type { HudTone } from './SystemPanel';

const BTN_TONES: Record<HudTone | 'ghost', string> = {
  cyan: 'border-[#00E5FF]/65 bg-[#00E5FF]/10 text-[#00E5FF] hover:bg-[#00E5FF]/20 hover:shadow-[0_0_12px_rgba(0,229,255,0.35)]',
  crimson:
    'border-[#FF2A5F]/65 bg-[#FF2A5F]/12 text-[#FF2A5F] hover:bg-[#FF2A5F]/22 hover:shadow-[0_0_12px_rgba(255,42,95,0.35)]',
  emerald:
    'border-[#00F5A0]/65 bg-[#00F5A0]/12 text-[#00F5A0] hover:bg-[#00F5A0]/22 hover:shadow-[0_0_12px_rgba(0,245,160,0.32)]',
  violet:
    'border-[#9D4EDD]/65 bg-[#9D4EDD]/14 text-[#D8B4FE] hover:bg-[#9D4EDD]/24 hover:shadow-[0_0_12px_rgba(157,78,221,0.35)]',
  amber:
    'border-[#FFB703]/65 bg-[#FFB703]/12 text-[#FFB703] hover:bg-[#FFB703]/22 hover:shadow-[0_0_12px_rgba(255,183,3,0.32)]',
  muted: 'border-[#41536B] bg-[#090F1E]/70 text-[#7B8FA6] hover:border-[#7B8FA6] hover:text-[#E6F1FF]',
  ghost: 'border-transparent bg-transparent text-[#7B8FA6] hover:bg-[#00E5FF]/10 hover:text-[#00E5FF]',
};

interface GlowButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: HudTone | 'ghost';
  size?: 'xs' | 'sm' | 'md' | 'lg';
  brackets?: boolean;
  fullWidth?: boolean;
  silent?: boolean;
}

export const GlowButton: React.FC<GlowButtonProps> = ({
  children,
  tone = 'cyan',
  size = 'sm',
  brackets = false,
  fullWidth = false,
  silent = false,
  className = '',
  onMouseEnter,
  onClick,
  disabled,
  type = 'button',
  ...rest
}) => {
  const sizeClass =
    size === 'xs'
      ? 'px-2 py-1 text-[10px] tracking-[0.1em]'
      : size === 'sm'
        ? 'px-3 py-1.5 text-[11px] tracking-[0.1em]'
        : size === 'lg'
          ? 'px-5 py-2.5 text-xs tracking-[0.14em]'
          : 'px-4 py-2 text-xs tracking-[0.12em]';

  return (
    <button
      type={type}
      disabled={disabled}
      onMouseEnter={(e) => {
        if (!disabled && !silent) sfx.playHover();
        onMouseEnter?.(e);
      }}
      onClick={(e) => {
        sfx.unlock();
        if (!disabled && !silent) sfx.playTick();
        onClick?.(e);
      }}
      className={`glow-btn-sheen inline-flex items-center justify-center gap-1.5 rounded-[2px] border font-mono font-semibold uppercase transition-all duration-150 active:translate-y-[1px] disabled:cursor-not-allowed disabled:opacity-45 ${
        BTN_TONES[tone]
      } ${sizeClass} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...rest}
    >
      {brackets && <span className="opacity-70">[</span>}
      {children}
      {brackets && <span className="opacity-70">]</span>}
    </button>
  );
};
