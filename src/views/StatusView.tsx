import React, { useMemo } from 'react';
import { Flame, Gauge, Shield, TrendingUp } from 'lucide-react';
import { addDays, formatShortDate, isSunday, toLocalDateKey } from '../lib/dateUtils';
import { DOMAIN_META, xpForNextLevel } from '../lib/rpgEngine';
import type {
  DomainCalibration,
  HunterStats,
  UserProfile,
  XpHistoryEntry,
} from '../types/models';
import { GlowButton } from '../components/hud/GlowButton';
import { RankBadge } from '../components/hud/RankBadge';
import { SystemPanel } from '../components/hud/SystemPanel';
import { XpBar } from '../components/hud/XpBar';

interface StatusViewProps {
  profile: UserProfile;
  xpHistory: XpHistoryEntry[];
  calibrations: DomainCalibration[];
  onOpenCalibration: () => void;
}

const STAT_META: Array<{
  key: keyof HunterStats;
  name: string;
  desc: string;
  color: string;
}> = [
  { key: 'INT', name: 'INTELLIGENCE', desc: 'GATE IN & Semester Syllabus', color: '#00E5FF' },
  { key: 'SEC', name: 'STEALTH / SEC', desc: 'Cybersecurity, Linux & CTFs', color: '#00F5A0' },
  { key: 'ARC', name: 'ARCANE / AI', desc: 'AI/ML, Python & Automations', color: '#9D4EDD' },
  { key: 'FOR', name: 'FORTITUDE', desc: 'P1 Clears & 7-Day Streaks', color: '#FF2A5F' },
  { key: 'VIT', name: 'VITALITY', desc: 'Pre-Flight & Burnout Guardrail', color: '#FFB703' },
];

const StatRadarChart: React.FC<{ stats: HunterStats }> = ({ stats }) => {
  const cx = 120;
  const cy = 115;
  const maxR = 78;
  const maxVal = Math.max(35, ...Object.values(stats), 1);

  const angleFor = (idx: number) => (Math.PI * 2 * idx) / 5 - Math.PI / 2;

  const pointsForScale = (scale: number) =>
    STAT_META.map((_, idx) => {
      const a = angleFor(idx);
      const r = maxR * scale;
      return `${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`;
    }).join(' ');

  const dataPoints = STAT_META.map((s, idx) => {
    const a = angleFor(idx);
    const val = Math.min(1, stats[s.key] / maxVal);
    const r = maxR * Math.max(0.18, val);
    return {
      x: cx + Math.cos(a) * r,
      y: cy + Math.sin(a) * r,
      labelX: cx + Math.cos(a) * (maxR + 22),
      labelY: cy + Math.sin(a) * (maxR + 20),
      meta: s,
      val: stats[s.key],
    };
  });

  return (
    <svg viewBox="0 0 240 230" className="mx-auto w-full max-w-[260px]">
      {[0.25, 0.5, 0.75, 1].map((ring) => (
        <polygon
          key={ring}
          points={pointsForScale(ring)}
          fill="none"
          stroke="rgba(0, 229, 255, 0.18)"
          strokeWidth={ring === 1 ? 1.2 : 0.75}
        />
      ))}
      {STAT_META.map((s, idx) => {
        const a = angleFor(idx);
        return (
          <line
            key={s.key}
            x1={cx}
            y1={cy}
            x2={cx + Math.cos(a) * maxR}
            y2={cy + Math.sin(a) * maxR}
            stroke="rgba(0, 229, 255, 0.22)"
            strokeWidth={0.8}
          />
        );
      })}
      <polygon
        points={dataPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}
        fill="rgba(0, 229, 255, 0.2)"
        stroke="#00E5FF"
        strokeWidth={2}
      />
      {dataPoints.map((p) => (
        <g key={p.meta.key}>
          <circle
            cx={p.x}
            cy={p.y}
            r={3.5}
            fill={p.meta.color}
            stroke="#04060C"
            strokeWidth={1.2}
          />
          <text
            x={p.labelX}
            y={p.labelY - 3}
            textAnchor="middle"
            fill={p.meta.color}
            fontSize="9"
            fontFamily="JetBrains Mono, monospace"
            fontWeight="700"
          >
            {p.meta.key}
          </text>
          <text
            x={p.labelX}
            y={p.labelY + 8}
            textAnchor="middle"
            fill="#E6F1FF"
            fontSize="9"
            fontFamily="JetBrains Mono, monospace"
          >
            {p.val}
          </text>
        </g>
      ))}
    </svg>
  );
};

export const StatusView: React.FC<StatusViewProps> = ({
  profile,
  xpHistory,
  calibrations,
  onOpenCalibration,
}) => {
  const nextXp = xpForNextLevel(profile.level);
  const totalXpEarned = useMemo(
    () => xpHistory.reduce((sum, e) => sum + e.xpEarned, 0),
    [xpHistory]
  );

  // Build 10-week (70-day) activity heatmap
  const heatmapDays = useMemo(() => {
    const today = toLocalDateKey();
    const map = new Map<string, number>();
    for (const entry of xpHistory) {
      map.set(entry.date, (map.get(entry.date) || 0) + entry.xpEarned);
    }
    const list: Array<{ date: string; xp: number }> = [];
    for (let i = 69; i >= 0; i--) {
      const date = addDays(today, -i);
      list.push({ date, xp: map.get(date) || 0 });
    }
    return list;
  }, [xpHistory]);

  const maxStat = Math.max(40, ...Object.values(profile.stats));
  const largestOverrun = [...calibrations].sort((a, b) => b.ratio - a.ratio)[0];
  const recentLogs = [...xpHistory]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 8);

  return (
    <div className="space-y-4">
      {/* Hunter Status Window Header */}
      <SystemPanel tone="cyan" className="p-5">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#00E5FF]">
              [ STATUS WINDOW // HUNTER DOSSIER ]
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-display text-xl font-extrabold tracking-[0.08em] text-[#E6F1FF]">
                {profile.displayName}
              </h1>
              <RankBadge rank={profile.rank} level={profile.level} size="md" />
            </div>
            <div className="font-mono text-xs text-[#7B8FA6]">
              CLASS: <span className="text-[#E6F1FF]">{profile.branch}</span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            <div className="border border-[#FFB703]/45 bg-[#FFB703]/10 px-3 py-2 text-center font-mono">
              <div className="flex items-center justify-center gap-1 text-[10px] text-[#FFB703]">
                <Flame className="h-3 w-3" /> STREAK
              </div>
              <div className="mt-0.5 text-lg font-bold text-[#E6F1FF] tabular">
                {profile.streakDays}d
              </div>
            </div>
            <div className="border border-[#00E5FF]/45 bg-[#00E5FF]/10 px-3 py-2 text-center font-mono">
              <div className="flex items-center justify-center gap-1 text-[10px] text-[#00E5FF]">
                <TrendingUp className="h-3 w-3" /> LOGGED XP
              </div>
              <div className="mt-0.5 text-lg font-bold text-[#E6F1FF] tabular">{totalXpEarned}</div>
            </div>
            <div className="border border-[#9D4EDD]/45 bg-[#9D4EDD]/10 px-3 py-2 text-center font-mono">
              <div className="flex items-center justify-center gap-1 text-[10px] text-[#D8B4FE]">
                <Shield className="h-3 w-3" /> CAPACITY
              </div>
              <div className="mt-0.5 text-lg font-bold text-[#E6F1FF] tabular">
                {profile.dailyCapacityMin}m
              </div>
            </div>
          </div>
        </div>

        <div className="mt-5">
          <XpBar current={profile.currentXp} max={nextXp} label={`LEVEL ${profile.level} → LEVEL ${profile.level + 1}`} />
        </div>
      </SystemPanel>

      {/* 5-Stat Grid + Radar */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[300px_1fr]">
        <SystemPanel
          tone="cyan"
          header={
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#00E5FF]">
              // STAT TOPOLOGY
            </span>
          }
          className="flex flex-col"
        >
          <div className="flex flex-1 items-center justify-center p-3">
            <StatRadarChart stats={profile.stats} />
          </div>
        </SystemPanel>

        <SystemPanel
          tone="cyan"
          header={
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#00E5FF]">
              // CORE ATTRIBUTES
            </span>
          }
        >
          <div className="space-y-3 p-4">
            {STAT_META.map((s) => {
              const val = profile.stats[s.key];
              const pct = Math.min(100, Math.round((val / maxStat) * 100));
              return (
                <div key={s.key} className="space-y-1">
                  <div className="flex items-center justify-between font-mono text-xs tabular">
                    <div className="flex items-center gap-2">
                      <span
                        className="border px-1.5 py-0.5 text-[10px] font-bold"
                        style={{
                          color: s.color,
                          borderColor: `${s.color}66`,
                          backgroundColor: `${s.color}18`,
                        }}
                      >
                        {s.key}
                      </span>
                      <span className="font-semibold text-[#E6F1FF]">{s.name}</span>
                      <span className="hidden text-[10px] text-[#7B8FA6] sm:inline">
                        — {s.desc}
                      </span>
                    </div>
                    <span className="text-sm font-bold" style={{ color: s.color }}>
                      {val}
                    </span>
                  </div>
                  <div className="h-2 w-full border border-[#41536B]/60 bg-[#04060C]">
                    <div
                      className="h-full transition-all duration-300"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: s.color,
                        boxShadow: `0 0 10px ${s.color}80`,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </SystemPanel>
      </div>

      {/* Weekly Calibration Loop */}
      <SystemPanel
        tone={isSunday() || (largestOverrun && largestOverrun.ratio > 1.25) ? 'amber' : 'cyan'}
        header={
          <div className="flex w-full flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#FFB703]">
              <Gauge className="h-3.5 w-3.5" />
              <span>// WEEKLY CALIBRATION LOOP (3-WK WEIGHTED AVG: 50/30/20)</span>
            </div>
            <GlowButton tone="amber" size="xs" brackets onClick={onOpenCalibration}>
              LAUNCH CALIBRATION
            </GlowButton>
          </div>
        }
      >
        <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
          {calibrations.map((cal) => {
            const meta = DOMAIN_META[cal.domain];
            const isOverrun = cal.ratio > 1.15;
            const barPct = Math.min(100, Math.round((cal.ratio / 2.0) * 100));
            return (
              <div
                key={cal.domain}
                className="border border-[#41536B]/60 bg-[#04060C]/75 p-3 font-mono"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold" style={{ color: meta.color }}>
                    {meta.label}
                  </span>
                  <span
                    className={`text-sm font-bold tabular ${
                      isOverrun ? 'text-[#FF2A5F]' : 'text-[#00F5A0]'
                    }`}
                  >
                    {cal.ratio.toFixed(2)}×
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full bg-[#090F1E]">
                  <div
                    className="h-full"
                    style={{
                      width: `${barPct}%`,
                      backgroundColor: isOverrun ? '#FF2A5F' : '#00F5A0',
                    }}
                  />
                </div>
                <div className="mt-2 space-y-0.5 text-[10px] text-[#7B8FA6] tabular">
                  <div>
                    EST {cal.avgEstimatedMin}m → ACT {cal.avgActualMin}m
                  </div>
                  <div>
                    W0: {cal.week0Ratio}× · W1: {cal.week1Ratio}× · W2: {cal.week2Ratio}×
                  </div>
                  <div>
                    FRICTION: <span className="text-[#E6F1FF]">{cal.topFriction}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </SystemPanel>

      {/* Streak Activity Heatmap + Recent Log */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.3fr_1fr]">
        <SystemPanel
          tone="emerald"
          header={
            <div className="flex w-full items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em]">
              <span className="font-bold text-[#00F5A0]">// 10-WEEK EXECUTION HEATMAP</span>
              <span className="text-[#7B8FA6]">70 DAYS</span>
            </div>
          }
        >
          <div className="p-4">
            <div className="grid grid-cols-10 gap-1.5 sm:grid-cols-[repeat(14,minmax(0,1fr))]">
              {heatmapDays.map((day) => {
                const bg =
                  day.xp === 0
                    ? 'rgba(65, 83, 107, 0.22)'
                    : day.xp < 50
                      ? 'rgba(0, 229, 255, 0.3)'
                      : day.xp < 100
                        ? 'rgba(0, 245, 160, 0.48)'
                        : '#00F5A0';
                return (
                  <div
                    key={day.date}
                    title={`${day.date}: ${day.xp} XP`}
                    className="aspect-square rounded-[1px] border border-[#04060C]/60 transition-transform hover:scale-125"
                    style={{
                      backgroundColor: bg,
                      boxShadow: day.xp >= 100 ? '0 0 8px rgba(0,245,160,0.45)' : undefined,
                    }}
                  />
                );
              })}
            </div>
            <div className="mt-3 flex items-center justify-end gap-2 font-mono text-[9px] text-[#7B8FA6]">
              <span>IDLE</span>
              <span className="h-2.5 w-2.5 bg-[#41536B]/30" />
              <span className="h-2.5 w-2.5 bg-[#00E5FF]/35" />
              <span className="h-2.5 w-2.5 bg-[#00F5A0]/50" />
              <span className="h-2.5 w-2.5 bg-[#00F5A0]" />
              <span>MAX</span>
            </div>
          </div>
        </SystemPanel>

        <SystemPanel
          tone="cyan"
          header={
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#00E5FF]">
              // RECENT XP LEDGER
            </span>
          }
        >
          <div className="divide-y divide-[#00E5FF]/12 font-mono text-[11px]">
            {recentLogs.map((log) => (
              <div key={log.id} className="flex items-center justify-between gap-2 px-4 py-2">
                <div className="min-w-0">
                  <div className="truncate text-[#E6F1FF]">{log.label || `${log.domain} Quest`}</div>
                  <div className="text-[9px] text-[#7B8FA6]">
                    {formatShortDate(log.date)} · {log.domain}
                    {log.actualMin ? ` · ${log.actualMin}m` : ''}
                  </div>
                </div>
                <span className="shrink-0 font-bold text-[#00F5A0] tabular">+{log.xpEarned}</span>
              </div>
            ))}
          </div>
        </SystemPanel>
      </div>
    </div>
  );
};
