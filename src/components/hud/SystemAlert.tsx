import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, Sparkles, X } from 'lucide-react';
import { formatStatGains } from '../../lib/rpgEngine';
import type { LevelUpEvent } from '../../types/models';
import { CornerBracket } from './CornerBracket';
import { GlowButton } from './GlowButton';
import { RankBadge } from './RankBadge';

interface SystemAlertProps {
  event: LevelUpEvent | null;
  onDismiss: () => void;
}

export const SystemAlert: React.FC<SystemAlertProps> = ({ event, onDismiss }) => {
  return (
    <AnimatePresence>
      {event && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-[80] flex items-center justify-center bg-[#04060C]/80 p-4 backdrop-blur-sm"
          onClick={onDismiss}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.22 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md border border-[#00E5FF]/70 bg-[#090F1E]/95 p-6 shadow-[0_0_40px_rgba(0,229,255,0.32),inset_0_0_24px_rgba(0,229,255,0.08)]"
          >
            <CornerBracket color="#00E5FF" size={14} />

            <button
              onClick={onDismiss}
              aria-label="Dismiss notification"
              className="absolute right-3 top-3 border border-[#41536B] p-1 text-[#7B8FA6] transition-colors hover:border-[#00E5FF] hover:text-[#00E5FF]"
            >
              <X className="h-3.5 w-3.5" />
            </button>

            <div className="mb-4 flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.16em] text-[#00E5FF]">
              <span className="inline-flex h-6 w-6 items-center justify-center border border-[#00E5FF]/60 bg-[#00E5FF]/15">
                <AlertTriangle className="h-3.5 w-3.5" />
              </span>
              <span>[ ! SYSTEM NOTIFICATION ]</span>
            </div>

            <div className="border-y border-[#00E5FF]/25 py-5 text-center">
              <div className="mb-2 inline-flex items-center gap-1.5 font-display text-xs tracking-[0.2em] text-[#00F5A0]">
                <Sparkles className="h-3.5 w-3.5" />
                LEVEL UP ACHIEVED
                <Sparkles className="h-3.5 w-3.5" />
              </div>

              <div className="font-display text-3xl font-extrabold tracking-[0.08em] text-[#E6F1FF] tabular">
                LV. {event.oldLevel} <span className="text-[#00E5FF]">→</span>{' '}
                <span className="text-[#00F5A0]">LV. {event.newLevel}</span>
              </div>

              <div className="mt-4 flex flex-col items-center gap-2">
                <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#7B8FA6]">
                  {event.oldRank !== event.newRank ? 'RANK PROMOTION' : 'HUNTER RANK'}
                </div>
                <RankBadge rank={event.newRank} size="lg" />
              </div>

              {formatStatGains(event.statGains) && (
                <div className="mt-4 border border-[#00E5FF]/25 bg-[#04060C]/70 px-3 py-2 font-mono text-xs font-semibold tracking-[0.08em] text-[#00E5FF]">
                  STAT GAINS: {formatStatGains(event.statGains)}
                </div>
              )}
            </div>

            <div className="mt-5 flex justify-end">
              <GlowButton tone="cyan" size="md" brackets onClick={onDismiss}>
                ACKNOWLEDGE
              </GlowButton>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
