import React from 'react';
import { Flame, Moon, Volume2, VolumeX, Zap } from 'lucide-react';
import { CAPACITY_META } from '../../lib/capacityEngine';
import { xpForNextLevel } from '../../lib/rpgEngine';
import type { UserProfile } from '../../types/models';
import { GlowButton } from '../hud/GlowButton';
import { RankBadge } from '../hud/RankBadge';
import { XpBar } from '../hud/XpBar';

interface TopHudBarProps {
  profile: UserProfile;
  onCycleCapacity: () => void;
  onToggleSfx: () => void;
  onOpenPreflight: () => void;
  activeTimerRunning?: boolean;
}

export const TopHudBar: React.FC<TopHudBarProps> = ({
  profile,
  onCycleCapacity,
  onToggleSfx,
  onOpenPreflight,
  activeTimerRunning = false,
}) => {
  const nextXp = xpForNextLevel(profile.level);
  const capMeta = CAPACITY_META[profile.capacityMode];

  return (
    <header
      className="sticky top-0 z-40 flex w-full items-center justify-between gap-2 border-b border-[#00E5FF]/30 bg-[#04060C]/90 px-3 backdrop-blur-md md:px-4"
      style={{
        minHeight: '3.5rem',
        paddingTop: 'env(safe-area-inset-top, 0px)',
      }}
    >
      {/* Left: Emblem + Rank */}
      <div className="flex min-w-0 items-center gap-2.5">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center border border-[#00E5FF]/60 bg-[#00E5FF]/12 text-[#00E5FF] shadow-[0_0_12px_rgba(0,229,255,0.28)]">
          <Zap className="h-4 w-4" />
        </div>
        <div className="flex flex-col leading-none">
          <div className="flex items-center gap-2">
            <span className="font-display text-sm font-extrabold tracking-[0.14em] text-[#E6F1FF] sm:text-[15px]">
              QUESTBOARD
            </span>
            <span className="hidden text-[10px] font-mono tracking-[0.14em] text-[#00E5FF]/80 lg:inline">
              // SYSTEM
            </span>
          </div>
          <div className="mt-1 hidden sm:block">
            <RankBadge rank={profile.rank} level={profile.level} size="sm" />
          </div>
        </div>
        <div className="sm:hidden">
          <RankBadge rank={profile.rank} level={profile.level} size="sm" />
        </div>
      </div>

      {/* Center: Animated Cyan XP Bar */}
      <div className="hidden max-w-sm flex-1 px-4 md:block lg:max-w-md">
        <XpBar
          current={profile.currentXp}
          max={nextXp}
          compact
          label={activeTimerRunning ? 'SESSION ACTIVE // XP' : 'SYSTEM XP'}
          color={activeTimerRunning ? '#00F5A0' : '#00E5FF'}
        />
      </div>

      {/* Right: Capacity pill + Streak + SFX + Pre-Flight */}
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        <button
          onClick={onCycleCapacity}
          title={`Capacity Mode: ${capMeta.label} (${capMeta.pctText}). Click to cycle.`}
          className="inline-flex items-center gap-1.5 rounded-[2px] border px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.1em] transition-all hover:brightness-125 active:translate-y-[1px]"
          style={{
            color: capMeta.color,
            backgroundColor: capMeta.bg,
            borderColor: capMeta.border,
          }}
        >
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: capMeta.color, boxShadow: `0 0 6px ${capMeta.color}` }}
          />
          <span className="hidden sm:inline">{capMeta.badgeText}</span>
          <span className="sm:hidden">{capMeta.label.split(' ')[0]}</span>
        </button>

        <div
          className="hidden items-center gap-1 rounded-[2px] border border-[#FFB703]/40 bg-[#FFB703]/10 px-2 py-1 font-mono text-[10px] font-bold text-[#FFB703] tabular sm:inline-flex"
          title="Active execution streak"
        >
          <Flame className="h-3 w-3" />
          <span>{profile.streakDays}d</span>
        </div>

        <button
          onClick={onToggleSfx}
          title={profile.uiPrefs.sfxEnabled ? 'Audio SFX: ON' : 'Audio SFX: MUTED'}
          aria-label="Toggle audio SFX"
          className={`flex h-7 w-7 items-center justify-center rounded-[2px] border transition-colors ${
            profile.uiPrefs.sfxEnabled
              ? 'border-[#00E5FF]/45 bg-[#00E5FF]/10 text-[#00E5FF] hover:bg-[#00E5FF]/20'
              : 'border-[#41536B] bg-[#090F1E]/70 text-[#7B8FA6] hover:text-[#E6F1FF]'
          }`}
        >
          {profile.uiPrefs.sfxEnabled ? (
            <Volume2 className="h-3.5 w-3.5" />
          ) : (
            <VolumeX className="h-3.5 w-3.5" />
          )}
        </button>

        <GlowButton
          tone="cyan"
          size="xs"
          onClick={onOpenPreflight}
          className="h-7 px-2 sm:px-2.5"
        >
          <Moon className="h-3 w-3" />
          <span className="hidden sm:inline">PRE-FLIGHT</span>
        </GlowButton>
      </div>
    </header>
  );
};
