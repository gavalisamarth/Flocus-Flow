import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck, Terminal, Zap } from 'lucide-react';
import { authAdapter, type AuthUser } from '../../services/authAdapter';
import { CornerBracket } from '../hud/CornerBracket';
import { GlowButton } from '../hud/GlowButton';

interface LoginViewProps {
  onAuthenticated: (user: AuthUser) => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ onAuthenticated }) => {
  const [loading, setLoading] = useState<'google' | 'demo' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleGoogle = async () => {
    setError(null);
    setLoading('google');
    try {
      const user = await authAdapter.signInWithGoogle();
      onAuthenticated(user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(null);
    }
  };

  const handleDemo = async () => {
    setError(null);
    setLoading('demo');
    try {
      const user = await authAdapter.continueInDemoMode();
      onAuthenticated(user);
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="hud-grid-bg relative flex min-h-screen w-full items-center justify-center overflow-hidden p-4">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(0,229,255,0.1),transparent_55%)]" />

      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.28 }}
        className="hud-glass-elevated relative w-full max-w-md border border-[#00E5FF]/55 p-7 shadow-[0_0_45px_rgba(0,229,255,0.2),inset_0_0_20px_rgba(0,229,255,0.06)]"
      >
        <CornerBracket color="#00E5FF" size={16} className="animate-reticle" />

        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center border border-[#00E5FF]/75 bg-[#00E5FF]/15 text-[#00E5FF] shadow-[0_0_22px_rgba(0,229,255,0.35)]">
            <Zap className="h-6 w-6" />
          </div>
          <div className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#00E5FF]">
            [ SYSTEM BOOT // PROTOCOL 01 ]
          </div>
          <h1 className="mt-2 font-display text-2xl font-extrabold tracking-[0.12em] text-[#E6F1FF]">
            QUESTBOARD
          </h1>
          <div className="mt-1 font-display text-xs font-bold tracking-[0.28em] text-[#9D4EDD]">
            // THE SYSTEM
          </div>
          <p className="mt-3 max-w-xs font-mono text-[11px] leading-relaxed text-[#7B8FA6]">
            Personal Execution Engine · Syllabus Parser · Retention Dungeon · Skill Tree
          </p>
        </div>

        <div className="mb-6 grid grid-cols-3 gap-2 border-y border-[#00E5FF]/20 py-3 text-center font-mono text-[10px]">
          <div>
            <div className="text-[#00E5FF]">OFFLINE</div>
            <div className="mt-0.5 text-[#7B8FA6]">IndexedDB</div>
          </div>
          <div className="border-x border-[#00E5FF]/20">
            <div className="text-[#00F5A0]">MODE</div>
            <div className="mt-0.5 text-[#7B8FA6]">{authAdapter.mode.toUpperCase()}</div>
          </div>
          <div>
            <div className="text-[#9D4EDD]">ENGINE</div>
            <div className="mt-0.5 text-[#7B8FA6]">SM-2 + RPG</div>
          </div>
        </div>

        {error && (
          <div className="mb-4 border border-[#FF2A5F]/60 bg-[#FF2A5F]/10 px-3 py-2 font-mono text-[11px] text-[#FF2A5F]">
            [ ! ] {error}
          </div>
        )}

        <div className="flex flex-col gap-3">
          <GlowButton
            tone="cyan"
            size="lg"
            fullWidth
            brackets
            disabled={loading !== null}
            onClick={handleGoogle}
          >
            {loading === 'google' ? 'AUTHENTICATING...' : 'SIGN IN WITH GOOGLE'}
          </GlowButton>

          <GlowButton
            tone="emerald"
            size="lg"
            fullWidth
            brackets
            disabled={loading !== null}
            onClick={handleDemo}
          >
            <Terminal className="h-3.5 w-3.5" />
            {loading === 'demo' ? 'BOOTING LOCAL DB...' : 'CONTINUE IN LOCAL DEMO MODE'}
          </GlowButton>
        </div>

        <div className="mt-6 flex items-start gap-2.5 border border-[#41536B]/60 bg-[#04060C]/70 p-3 font-mono text-[10px] leading-relaxed text-[#7B8FA6]">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#00F5A0]" />
          <span>
            Least-privilege Drive access. Only reads user-mapped folders. All data persists locally inside your browser IndexedDB.
          </span>
        </div>
      </motion.div>
    </div>
  );
};
