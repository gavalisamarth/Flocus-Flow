import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, FolderGit2, Layers, Shield, Sliders, Target } from 'lucide-react';
import { addDays, toLocalDateKey } from '../../lib/dateUtils';
import type { Domain, Goal, LinkedFolder, UserProfile } from '../../types/models';
import { CornerBracket } from '../hud/CornerBracket';
import { GlowButton } from '../hud/GlowButton';

interface OnboardingWizardProps {
  profile: UserProfile;
  goals: Goal[];
  folders: LinkedFolder[];
  onComplete: (payload: {
    profilePatch: Partial<UserProfile>;
    updatedGoals: Goal[];
    updatedFolders: LinkedFolder[];
  }) => Promise<void>;
  onSkip: () => Promise<void>;
}

const STEP_META = [
  { num: 1, label: 'OBJECTIVES', icon: Target },
  { num: 2, label: 'CLASS & TIER', icon: Layers },
  { num: 3, label: 'DRIVE PORTAL', icon: FolderGit2 },
  { num: 4, label: 'PROTOCOLS', icon: Sliders },
];

export const OnboardingWizard: React.FC<OnboardingWizardProps> = ({
  profile,
  goals,
  folders,
  onComplete,
  onSkip,
}) => {
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);

  const [branch, setBranch] = useState(profile.branch);
  const [semTargetDate, setSemTargetDate] = useState(
    goals.find((g) => g.domain === 'SEM')?.targetDate || addDays(toLocalDateKey(), 110)
  );
  const [goalState, setGoalState] = useState<Goal[]>(goals);
  const [folderState, setFolderState] = useState<LinkedFolder[]>(folders);
  const [collegeStart, setCollegeStart] = useState(profile.collegeHours.start);
  const [collegeEnd, setCollegeEnd] = useState(profile.collegeHours.end);
  const [quietStart, setQuietStart] = useState(profile.quietHours.start);
  const [quietEnd, setQuietEnd] = useState(profile.quietHours.end);
  const [nudgesEnabled, setNudgesEnabled] = useState(profile.notificationPrefs.enabled);
  const [crtEnabled, setCrtEnabled] = useState(profile.uiPrefs.crtEnabled);
  const [sfxEnabled, setSfxEnabled] = useState(profile.uiPrefs.sfxEnabled);

  const updateGoalWeight = (domain: Domain, priorityWeight: number) => {
    setGoalState((prev) =>
      prev.map((g) => (g.domain === domain ? { ...g, priorityWeight } : g))
    );
  };

  const updateGoalLevel = (domain: Domain, startingLevel: Goal['startingLevel']) => {
    setGoalState((prev) =>
      prev.map((g) => (g.domain === domain ? { ...g, startingLevel } : g))
    );
  };

  const updateFolder = (id: string, patch: Partial<LinkedFolder>) => {
    setFolderState((prev) => prev.map((f) => (f.id === id ? { ...f, ...patch } : f)));
  };

  const handleFinish = async () => {
    setSaving(true);
    try {
      const updatedGoals = goalState.map((g) =>
        g.domain === 'SEM' ? { ...g, targetDate: semTargetDate } : g
      );
      await onComplete({
        profilePatch: {
          branch,
          onboardingCompleted: true,
          collegeHours: { start: collegeStart, end: collegeEnd },
          quietHours: { start: quietStart, end: quietEnd },
          notificationPrefs: {
            ...profile.notificationPrefs,
            enabled: nudgesEnabled,
          },
          uiPrefs: {
            crtEnabled,
            sfxEnabled,
          },
        },
        updatedGoals,
        updatedFolders: folderState,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="hud-grid-bg fixed inset-0 z-[65] flex items-center justify-center overflow-y-auto bg-[#04060C]/92 p-4 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        className="hud-glass-elevated relative my-auto w-full max-w-2xl border border-[#00E5FF]/55 p-6 shadow-[0_0_45px_rgba(0,229,255,0.2)]"
      >
        <CornerBracket color="#00E5FF" size={14} />

        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#00E5FF]/25 pb-4">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#00E5FF]">
              [ SYSTEM INITIALIZATION // 4-STEP CALIBRATION ]
            </div>
            <h2 className="mt-1 font-display text-lg font-extrabold tracking-[0.1em] text-[#E6F1FF]">
              CONFIGURE HUNTER PARAMETERS
            </h2>
          </div>
          <GlowButton tone="muted" size="xs" brackets onClick={onSkip}>
            SKIP · USE DEFAULTS
          </GlowButton>
        </div>

        {/* Stepper */}
        <div className="my-5 grid grid-cols-4 gap-2">
          {STEP_META.map((s) => {
            const Icon = s.icon;
            const active = s.num === step;
            const done = s.num < step;
            return (
              <button
                key={s.num}
                type="button"
                onClick={() => setStep(s.num)}
                className={`flex flex-col items-center gap-1.5 border px-2 py-2.5 transition-all ${
                  active
                    ? 'border-[#00E5FF] bg-[#00E5FF]/14 text-[#00E5FF] shadow-[0_0_12px_rgba(0,229,255,0.22)]'
                    : done
                      ? 'border-[#00F5A0]/50 bg-[#00F5A0]/10 text-[#00F5A0]'
                      : 'border-[#41536B]/50 bg-[#090F1E]/60 text-[#7B8FA6]'
                }`}
              >
                <div className="flex items-center gap-1 font-mono text-[10px] font-bold">
                  {done ? <Check className="h-3 w-3" /> : <Icon className="h-3 w-3" />}
                  <span>0{s.num}</span>
                </div>
                <span className="hidden font-mono text-[9px] tracking-[0.1em] sm:inline">
                  {s.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Step Content */}
        <div className="min-h-[250px] border border-[#00E5FF]/20 bg-[#04060C]/65 p-4">
          {step === 1 && (
            <div className="space-y-4">
              <div className="font-mono text-xs text-[#7B8FA6]">
                Set domain priority weights (1–5) and short-term Semester Exam target date.
              </div>
              <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between">
                <label className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#FFB703]">
                  Short-Term Target (Semester Exams)
                </label>
                <input
                  type="date"
                  value={semTargetDate}
                  onChange={(e) => setSemTargetDate(e.target.value)}
                  className="border border-[#00E5FF]/40 bg-[#090F1E] px-2.5 py-1.5 font-mono text-xs text-[#E6F1FF] focus:border-[#00E5FF] focus:outline-none"
                />
              </div>

              <div className="space-y-2.5 pt-2">
                {goalState
                  .filter((g) => g.type === 'LONG_TERM')
                  .map((g) => (
                    <div
                      key={g.id}
                      className="flex flex-col justify-between gap-2 border border-[#41536B]/50 bg-[#090F1E]/75 p-3 sm:flex-row sm:items-center"
                    >
                      <div>
                        <div className="font-mono text-xs font-bold text-[#E6F1FF]">{g.title}</div>
                        <div className="font-mono text-[10px] text-[#7B8FA6]">
                          DOMAIN: {g.domain} · TARGET: {g.targetDate}
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((w) => (
                          <button
                            key={w}
                            type="button"
                            onClick={() => updateGoalWeight(g.domain, w)}
                            className={`h-7 w-7 border font-mono text-[11px] font-bold transition-colors ${
                              g.priorityWeight >= w
                                ? 'border-[#00E5FF] bg-[#00E5FF]/20 text-[#00E5FF]'
                                : 'border-[#41536B] bg-[#04060C] text-[#41536B]'
                            }`}
                          >
                            {w}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.12em] text-[#00E5FF]">
                  Engineering Branch / Class
                </label>
                <select
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  className="w-full border border-[#00E5FF]/40 bg-[#090F1E] px-3 py-2 font-mono text-xs text-[#E6F1FF] focus:border-[#00E5FF] focus:outline-none"
                >
                  <option>B.Tech Instrumentation Engineering</option>
                  <option>B.Tech Electronics & Telecommunication</option>
                  <option>B.Tech Electrical Engineering</option>
                  <option>B.Tech Computer Engineering</option>
                  <option>B.Tech AI & Data Science</option>
                </select>
              </div>

              <div className="space-y-2.5">
                <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#7B8FA6]">
                  Baseline Skill Calibration Per Domain
                </div>
                {goalState
                  .filter((g) => g.type === 'LONG_TERM')
                  .map((g) => (
                    <div
                      key={g.id}
                      className="flex flex-col justify-between gap-2 border border-[#41536B]/50 bg-[#090F1E]/75 p-3 sm:flex-row sm:items-center"
                    >
                      <span className="font-mono text-xs font-semibold text-[#E6F1FF]">
                        {g.domain} TRACK
                      </span>
                      <div className="flex gap-1.5">
                        {(
                          [
                            ['BEGINNER', 'E-RANK'],
                            ['INTERMEDIATE', 'C-RANK'],
                            ['ADVANCED', 'A-RANK'],
                          ] as const
                        ).map(([val, label]) => (
                          <button
                            key={val}
                            type="button"
                            onClick={() => updateGoalLevel(g.domain, val)}
                            className={`border px-2.5 py-1 font-mono text-[10px] font-bold transition-colors ${
                              g.startingLevel === val
                                ? 'border-[#9D4EDD] bg-[#9D4EDD]/25 text-[#E6F1FF]'
                                : 'border-[#41536B] bg-[#04060C] text-[#7B8FA6]'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 font-mono text-[11px] text-[#00F5A0]">
                <Shield className="h-3.5 w-3.5" />
                <span>Least-privilege folder mapping. Delta sync runs offline in local mode.</span>
              </div>
              {folderState.map((f) => (
                <div
                  key={f.id}
                  className="grid grid-cols-1 items-center gap-2 border border-[#41536B]/50 bg-[#090F1E]/75 p-2.5 sm:grid-cols-[120px_1fr_auto]"
                >
                  <span className="font-mono text-[11px] font-bold text-[#00E5FF]">
                    {f.domainId}
                  </span>
                  <input
                    value={f.folderName}
                    onChange={(e) => updateFolder(f.id, { folderName: e.target.value })}
                    className="border border-[#41536B] bg-[#04060C] px-2.5 py-1 font-mono text-xs text-[#E6F1FF] focus:border-[#00E5FF] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => updateFolder(f.id, { syncEnabled: !f.syncEnabled })}
                    className={`border px-2.5 py-1 font-mono text-[10px] font-bold uppercase ${
                      f.syncEnabled
                        ? 'border-[#00F5A0]/60 bg-[#00F5A0]/15 text-[#00F5A0]'
                        : 'border-[#41536B] bg-[#04060C] text-[#7B8FA6]'
                    }`}
                  >
                    {f.syncEnabled ? '[ON]' : '[OFF]'}
                  </button>
                </div>
              ))}
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="border border-[#41536B]/50 bg-[#090F1E]/75 p-3">
                  <div className="mb-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[#00E5FF]">
                    Weekday College Block
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="time"
                      value={collegeStart}
                      onChange={(e) => setCollegeStart(e.target.value)}
                      className="flex-1 border border-[#41536B] bg-[#04060C] px-2 py-1 font-mono text-xs text-[#E6F1FF]"
                    />
                    <span className="font-mono text-xs text-[#7B8FA6]">→</span>
                    <input
                      type="time"
                      value={collegeEnd}
                      onChange={(e) => setCollegeEnd(e.target.value)}
                      className="flex-1 border border-[#41536B] bg-[#04060C] px-2 py-1 font-mono text-xs text-[#E6F1FF]"
                    />
                  </div>
                </div>

                <div className="border border-[#41536B]/50 bg-[#090F1E]/75 p-3">
                  <div className="mb-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[#9D4EDD]">
                    Quiet Hours (Muted Nudges)
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="time"
                      value={quietStart}
                      onChange={(e) => setQuietStart(e.target.value)}
                      className="flex-1 border border-[#41536B] bg-[#04060C] px-2 py-1 font-mono text-xs text-[#E6F1FF]"
                    />
                    <span className="font-mono text-xs text-[#7B8FA6]">→</span>
                    <input
                      type="time"
                      value={quietEnd}
                      onChange={(e) => setQuietEnd(e.target.value)}
                      className="flex-1 border border-[#41536B] bg-[#04060C] px-2 py-1 font-mono text-xs text-[#E6F1FF]"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {[
                  {
                    label: 'HOURLY NUDGES',
                    sub: 'Opt-in execution ping',
                    active: nudgesEnabled,
                    toggle: () => setNudgesEnabled((v) => !v),
                  },
                  {
                    label: 'CRT SCANLINES',
                    sub: 'Tactical retro overlay',
                    active: crtEnabled,
                    toggle: () => setCrtEnabled((v) => !v),
                  },
                  {
                    label: 'AUDIO SFX',
                    sub: 'Web Audio synth chimes',
                    active: sfxEnabled,
                    toggle: () => setSfxEnabled((v) => !v),
                  },
                ].map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={opt.toggle}
                    className={`border p-3 text-left transition-colors ${
                      opt.active
                        ? 'border-[#00E5FF]/65 bg-[#00E5FF]/12 text-[#E6F1FF]'
                        : 'border-[#41536B]/60 bg-[#090F1E]/60 text-[#7B8FA6]'
                    }`}
                  >
                    <div className="flex items-center justify-between font-mono text-[10px] font-bold">
                      <span>{opt.label}</span>
                      <span className={opt.active ? 'text-[#00F5A0]' : 'text-[#41536B]'}>
                        {opt.active ? '[ON]' : '[OFF]'}
                      </span>
                    </div>
                    <div className="mt-1 font-mono text-[9px] text-[#7B8FA6]">{opt.sub}</div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="mt-5 flex items-center justify-between">
          <GlowButton
            tone="muted"
            size="md"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
          >
            ← BACK
          </GlowButton>

          {step < 4 ? (
            <GlowButton
              tone="cyan"
              size="md"
              brackets
              onClick={() => setStep((s) => Math.min(4, s + 1))}
            >
              NEXT STEP →
            </GlowButton>
          ) : (
            <GlowButton
              tone="emerald"
              size="md"
              brackets
              disabled={saving}
              onClick={handleFinish}
            >
              {saving ? 'INITIALIZING...' : 'LAUNCH THE SYSTEM'}
            </GlowButton>
          )}
        </div>
      </motion.div>
    </div>
  );
};
