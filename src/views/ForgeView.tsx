import React, { useState } from 'react';
import {
  Bell,
  Download,
  Hammer,
  LogOut,
  Plus,
  RotateCcw,
  Settings,
  Sliders,
  Tv,
  Volume2,
} from 'lucide-react';
import { DOMAIN_META } from '../lib/rpgEngine';
import type {
  Domain,
  Milestone,
  NotificationTone,
  Project,
  UserProfile,
} from '../types/models';
import { GlowButton } from '../components/hud/GlowButton';
import { SystemPanel } from '../components/hud/SystemPanel';

interface ForgeViewProps {
  profile: UserProfile;
  projects: Project[];
  milestones: Milestone[];
  onCreateProject: (project: Project) => Promise<void>;
  onCreateMilestone: (milestone: Milestone) => Promise<void>;
  onIncrementMilestone: (milestone: Milestone) => Promise<void>;
  onUpdateProfile: (patch: Partial<UserProfile>) => Promise<void>;
  onReopenOnboarding: () => void;
  onTriggerTestNudge: () => void;
  onSnoozeNudge: () => void;
  onExportData: () => Promise<void>;
  onResetDemoData: () => Promise<void>;
  onSignOut: () => void;
}

export const ForgeView: React.FC<ForgeViewProps> = ({
  profile,
  projects,
  milestones,
  onCreateProject,
  onCreateMilestone,
  onIncrementMilestone,
  onUpdateProfile,
  onReopenOnboarding,
  onTriggerTestNudge,
  onSnoozeNudge,
  onExportData,
  onResetDemoData,
  onSignOut,
}) => {
  const [tab, setTab] = useState<'PROJECTS' | 'SETTINGS'>('PROJECTS');
  const [showNewProject, setShowNewProject] = useState(false);
  const [pTitle, setPTitle] = useState('');
  const [pDesc, setPDesc] = useState('');
  const [pTags, setPTags] = useState('');
  const [pDomain, setPDomain] = useState<Domain>('AI');

  const [addingMsFor, setAddingMsFor] = useState<string | null>(null);
  const [msTitle, setMsTitle] = useState('');
  const [msTags, setMsTags] = useState('');
  const [msTarget, setMsTarget] = useState(4);

  const handleCreateProj = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pTitle.trim()) return;
    await onCreateProject({
      id: `proj_${Date.now()}`,
      title: pTitle.trim(),
      description: pDesc.trim() || 'Applied engineering project linked to daily quests.',
      skillTags: pTags
        .split(',')
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean),
      status: 'ACTIVE',
      domain: pDomain,
    });
    setPTitle('');
    setPDesc('');
    setPTags('');
    setShowNewProject(false);
  };

  const handleCreateMs = async (projectId: string) => {
    if (!msTitle.trim()) return;
    await onCreateMilestone({
      id: `ms_${Date.now()}`,
      projectId,
      title: msTitle.trim(),
      skillTags: msTags
        .split(',')
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean),
      progressPct: 0,
      targetCount: Math.max(1, msTarget),
      completedCount: 0,
      artifacts: [],
    });
    setMsTitle('');
    setMsTags('');
    setMsTarget(4);
    setAddingMsFor(null);
  };

  const handleToggleBrowserNotification = async () => {
    const next = !profile.notificationPrefs.enabled;
    if (next && 'Notification' in window && Notification.permission === 'default') {
      try {
        await Notification.requestPermission();
      } catch {
        // Fallback to in-app toast cleanly
      }
    }
    await onUpdateProfile({
      notificationPrefs: { ...profile.notificationPrefs, enabled: next },
    });
  };

  return (
    <div className="space-y-4">
      {/* Tab Bar */}
      <SystemPanel tone="violet" className="p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-2">
            <GlowButton
              tone={tab === 'PROJECTS' ? 'violet' : 'muted'}
              size="sm"
              brackets
              onClick={() => setTab('PROJECTS')}
            >
              <Hammer className="h-3.5 w-3.5" />
              PROJECTS ({projects.length})
            </GlowButton>
            <GlowButton
              tone={tab === 'SETTINGS' ? 'cyan' : 'muted'}
              size="sm"
              brackets
              onClick={() => setTab('SETTINGS')}
            >
              <Settings className="h-3.5 w-3.5" />
              SETTINGS
            </GlowButton>
          </div>

          {tab === 'PROJECTS' && (
            <GlowButton
              tone="emerald"
              size="sm"
              brackets
              onClick={() => setShowNewProject((v) => !v)}
            >
              <Plus className="h-3.5 w-3.5" />
              NEW PROJECT
            </GlowButton>
          )}
        </div>
      </SystemPanel>

      {tab === 'PROJECTS' ? (
        <div className="space-y-4">
          {showNewProject && (
            <SystemPanel tone="emerald" className="p-4">
              <form onSubmit={handleCreateProj} className="space-y-3">
                <div className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#00F5A0]">
                  // REGISTER APPLIED ENGINEERING PROJECT
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input
                    required
                    value={pTitle}
                    onChange={(e) => setPTitle(e.target.value)}
                    placeholder="Project title (e.g., Smart Oscilloscope Logger)"
                    className="border border-[#41536B] bg-[#04060C] px-3 py-1.5 font-mono text-xs text-[#E6F1FF] placeholder-[#41536B]"
                  />
                  <select
                    value={pDomain}
                    onChange={(e) => setPDomain(e.target.value as Domain)}
                    className="border border-[#41536B] bg-[#04060C] px-3 py-1.5 font-mono text-xs text-[#E6F1FF]"
                  >
                    <option value="AI">AI / ML</option>
                    <option value="CYBER">CYBERSECURITY</option>
                    <option value="GATE">GATE IN</option>
                    <option value="SEM">SEMESTER</option>
                  </select>
                </div>
                <input
                  value={pDesc}
                  onChange={(e) => setPDesc(e.target.value)}
                  placeholder="Short objective description..."
                  className="w-full border border-[#41536B] bg-[#04060C] px-3 py-1.5 font-mono text-xs text-[#E6F1FF] placeholder-[#41536B]"
                />
                <input
                  value={pTags}
                  onChange={(e) => setPTags(e.target.value)}
                  placeholder="Auto-match skill tags (comma-separated: esp32, python, opencv, sensors)"
                  className="w-full border border-[#41536B] bg-[#04060C] px-3 py-1.5 font-mono text-xs text-[#E6F1FF] placeholder-[#41536B]"
                />
                <div className="flex justify-end gap-2">
                  <GlowButton tone="muted" size="xs" onClick={() => setShowNewProject(false)}>
                    CANCEL
                  </GlowButton>
                  <GlowButton type="submit" tone="emerald" size="xs" brackets>
                    CREATE
                  </GlowButton>
                </div>
              </form>
            </SystemPanel>
          )}

          {projects.map((proj) => {
            const pMilestones = milestones.filter((m) => m.projectId === proj.id);
            const domMeta = DOMAIN_META[proj.domain];
            return (
              <SystemPanel
                key={proj.id}
                tone="violet"
                header={
                  <div className="flex w-full flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="border px-1.5 py-0.5 font-mono text-[9px] font-bold"
                        style={{
                          color: domMeta.color,
                          borderColor: domMeta.border,
                          backgroundColor: domMeta.bg,
                        }}
                      >
                        {domMeta.short}
                      </span>
                      <span className="font-display text-sm font-bold tracking-[0.08em] text-[#E6F1FF]">
                        {proj.title}
                      </span>
                      <span className="font-mono text-[9px] text-[#00F5A0]">[{proj.status}]</span>
                    </div>
                    <GlowButton
                      tone="cyan"
                      size="xs"
                      onClick={() => setAddingMsFor(addingMsFor === proj.id ? null : proj.id)}
                    >
                      <Plus className="h-3 w-3" /> MILESTONE
                    </GlowButton>
                  </div>
                }
              >
                <div className="space-y-4 p-4">
                  <div>
                    <p className="text-xs leading-relaxed text-[#7B8FA6]">{proj.description}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {proj.skillTags.map((tag) => (
                        <span
                          key={tag}
                          className="border border-[#9D4EDD]/45 bg-[#9D4EDD]/12 px-1.5 py-0.5 font-mono text-[9px] text-[#D8B4FE]"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  {addingMsFor === proj.id && (
                    <div className="space-y-2 border border-[#00E5FF]/40 bg-[#04060C]/85 p-3">
                      <input
                        value={msTitle}
                        onChange={(e) => setMsTitle(e.target.value)}
                        placeholder="Milestone title..."
                        className="w-full border border-[#41536B] bg-[#090F1E] px-2.5 py-1 font-mono text-xs text-[#E6F1FF]"
                      />
                      <div className="flex flex-wrap gap-2">
                        <input
                          value={msTags}
                          onChange={(e) => setMsTags(e.target.value)}
                          placeholder="Tags (sensors, api, linux)"
                          className="flex-1 border border-[#41536B] bg-[#090F1E] px-2.5 py-1 font-mono text-xs text-[#E6F1FF]"
                        />
                        <input
                          type="number"
                          min={1}
                          max={20}
                          value={msTarget}
                          onChange={(e) => setMsTarget(Number(e.target.value))}
                          className="w-16 border border-[#41536B] bg-[#090F1E] px-2 py-1 font-mono text-xs text-[#E6F1FF]"
                          title="Target quest completions"
                        />
                        <GlowButton tone="emerald" size="xs" onClick={() => handleCreateMs(proj.id)}>
                          ADD
                        </GlowButton>
                      </div>
                    </div>
                  )}

                  <div className="space-y-2.5">
                    {pMilestones.map((ms) => (
                      <div
                        key={ms.id}
                        className="border border-[#41536B]/60 bg-[#04060C]/75 p-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono text-xs font-bold text-[#E6F1FF]">
                            {ms.title}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[10px] text-[#00E5FF] tabular">
                              {ms.completedCount}/{ms.targetCount} ({ms.progressPct}%)
                            </span>
                            <button
                              type="button"
                              onClick={() => onIncrementMilestone(ms)}
                              disabled={ms.progressPct >= 100}
                              className="border border-[#00F5A0]/50 bg-[#00F5A0]/12 px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#00F5A0] hover:bg-[#00F5A0]/22 disabled:opacity-40"
                            >
                              +1
                            </button>
                          </div>
                        </div>

                        <div className="mt-2 h-1.5 w-full bg-[#090F1E]">
                          <div
                            className="h-full transition-all duration-300"
                            style={{
                              width: `${ms.progressPct}%`,
                              backgroundColor: ms.progressPct >= 100 ? '#00F5A0' : '#9D4EDD',
                            }}
                          />
                        </div>

                        {ms.artifacts.length > 0 && (
                          <div className="mt-2.5 space-y-1 border-t border-[#41536B]/40 pt-2">
                            <div className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#7B8FA6]">
                              ARTIFACTS:
                            </div>
                            {ms.artifacts.map((art) => (
                              <div
                                key={art.id}
                                className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]"
                              >
                                <span className="text-[#E6F1FF]">{art.label}</span>
                                <span className="text-[#00E5FF]">{art.ref}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </SystemPanel>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Interface & Sensory Settings */}
          <SystemPanel
            tone="cyan"
            header={
              <div className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#00E5FF]">
                <Sliders className="h-3.5 w-3.5" />
                <span>// INTERFACE &amp; SENSORY</span>
              </div>
            }
          >
            <div className="space-y-3 p-4">
              <button
                type="button"
                onClick={() =>
                  onUpdateProfile({
                    uiPrefs: { ...profile.uiPrefs, crtEnabled: !profile.uiPrefs.crtEnabled },
                  })
                }
                className="flex w-full items-center justify-between border border-[#41536B]/70 bg-[#04060C]/75 p-3 transition-colors hover:border-[#00E5FF]/50"
              >
                <div className="flex items-center gap-2.5 text-left">
                  <Tv className="h-4 w-4 text-[#00E5FF]" />
                  <div>
                    <div className="font-mono text-xs font-bold text-[#E6F1FF]">
                      CRT SCANLINE OVERLAY
                    </div>
                    <div className="font-mono text-[10px] text-[#7B8FA6]">
                      Global subtle retro scanlines (opacity 0.25)
                    </div>
                  </div>
                </div>
                <span
                  className={`font-mono text-xs font-bold ${
                    profile.uiPrefs.crtEnabled ? 'text-[#00F5A0]' : 'text-[#41536B]'
                  }`}
                >
                  {profile.uiPrefs.crtEnabled ? '[ON]' : '[OFF]'}
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onUpdateProfile({
                    uiPrefs: { ...profile.uiPrefs, sfxEnabled: !profile.uiPrefs.sfxEnabled },
                  })
                }
                className="flex w-full items-center justify-between border border-[#41536B]/70 bg-[#04060C]/75 p-3 transition-colors hover:border-[#00E5FF]/50"
              >
                <div className="flex items-center gap-2.5 text-left">
                  <Volume2 className="h-4 w-4 text-[#00E5FF]" />
                  <div>
                    <div className="font-mono text-xs font-bold text-[#E6F1FF]">
                      WEB AUDIO SYNTH SFX
                    </div>
                    <div className="font-mono text-[10px] text-[#7B8FA6]">
                      Hover blips, timer ticks, quest clear &amp; level-up chords
                    </div>
                  </div>
                </div>
                <span
                  className={`font-mono text-xs font-bold ${
                    profile.uiPrefs.sfxEnabled ? 'text-[#00F5A0]' : 'text-[#41536B]'
                  }`}
                >
                  {profile.uiPrefs.sfxEnabled ? '[ON]' : '[OFF]'}
                </span>
              </button>

              <div className="border border-[#41536B]/70 bg-[#04060C]/75 p-3">
                <div className="mb-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[#7B8FA6]">
                  Quiet Hours (Smart Nudge Suppression)
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="time"
                    value={profile.quietHours.start}
                    onChange={(e) =>
                      onUpdateProfile({
                        quietHours: { ...profile.quietHours, start: e.target.value },
                      })
                    }
                    className="flex-1 border border-[#41536B] bg-[#090F1E] px-2 py-1 font-mono text-xs text-[#E6F1FF]"
                  />
                  <span className="font-mono text-xs text-[#7B8FA6]">→</span>
                  <input
                    type="time"
                    value={profile.quietHours.end}
                    onChange={(e) =>
                      onUpdateProfile({
                        quietHours: { ...profile.quietHours, end: e.target.value },
                      })
                    }
                    className="flex-1 border border-[#41536B] bg-[#090F1E] px-2 py-1 font-mono text-xs text-[#E6F1FF]"
                  />
                </div>
              </div>
            </div>
          </SystemPanel>

          {/* Hourly System Notification Engine */}
          <SystemPanel
            tone="amber"
            header={
              <div className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#FFB703]">
                <Bell className="h-3.5 w-3.5" />
                <span>// HOURLY SYSTEM NUDGE ENGINE</span>
              </div>
            }
          >
            <div className="space-y-3 p-4">
              <button
                type="button"
                onClick={handleToggleBrowserNotification}
                className="flex w-full items-center justify-between border border-[#41536B]/70 bg-[#04060C]/75 p-3"
              >
                <div className="text-left">
                  <div className="font-mono text-xs font-bold text-[#E6F1FF]">
                    HOURLY EXECUTION NUDGES
                  </div>
                  <div className="font-mono text-[10px] text-[#7B8FA6]">
                    Muted automatically during quiet hours, active timer, or 20m post-clear
                  </div>
                </div>
                <span
                  className={`font-mono text-xs font-bold ${
                    profile.notificationPrefs.enabled ? 'text-[#00F5A0]' : 'text-[#41536B]'
                  }`}
                >
                  {profile.notificationPrefs.enabled ? '[ON]' : '[OFF]'}
                </span>
              </button>

              <div>
                <div className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#7B8FA6]">
                  Directive Tone
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(['SYSTEM', 'COACHING', 'CALM'] as NotificationTone[]).map((tone) => (
                    <button
                      key={tone}
                      type="button"
                      onClick={() =>
                        onUpdateProfile({
                          notificationPrefs: { ...profile.notificationPrefs, tone },
                        })
                      }
                      className={`border py-1.5 font-mono text-[10px] font-bold ${
                        profile.notificationPrefs.tone === tone
                          ? 'border-[#FFB703] bg-[#FFB703]/18 text-[#FFB703]'
                          : 'border-[#41536B] bg-[#04060C] text-[#7B8FA6]'
                      }`}
                    >
                      {tone}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <GlowButton tone="amber" size="xs" brackets onClick={onTriggerTestNudge}>
                  TEST NUDGE
                </GlowButton>
                <GlowButton tone="muted" size="xs" brackets onClick={onSnoozeNudge}>
                  SNOOZE 60M
                </GlowButton>
              </div>
            </div>
          </SystemPanel>

          {/* System Data & Session */}
          <SystemPanel
            tone="muted"
            className="lg:col-span-2"
            header={
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#7B8FA6]">
                // SYSTEM MAINTENANCE &amp; SESSION
              </span>
            }
          >
            <div className="flex flex-wrap items-center gap-2.5 p-4">
              <GlowButton tone="cyan" size="sm" brackets onClick={onReopenOnboarding}>
                <Sliders className="h-3.5 w-3.5" />
                RE-RUN SETUP WIZARD
              </GlowButton>
              <GlowButton tone="emerald" size="sm" brackets onClick={onExportData}>
                <Download className="h-3.5 w-3.5" />
                EXPORT JSON BACKUP
              </GlowButton>
              <GlowButton tone="amber" size="sm" brackets onClick={onResetDemoData}>
                <RotateCcw className="h-3.5 w-3.5" />
                RESET DEMO DATA
              </GlowButton>
              <GlowButton tone="crimson" size="sm" brackets onClick={onSignOut}>
                <LogOut className="h-3.5 w-3.5" />
                LOCK / SIGN OUT
              </GlowButton>
            </div>
          </SystemPanel>
        </div>
      )}
    </div>
  );
};
