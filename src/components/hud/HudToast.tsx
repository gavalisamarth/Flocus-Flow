import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import type { FloatingXpPopup, ToastMessage } from '../../types/models';

const TOAST_BORDER: Record<ToastMessage['tone'], string> = {
  cyan: 'border-[#00E5FF]/60 shadow-[0_0_16px_rgba(0,229,255,0.22)]',
  emerald: 'border-[#00F5A0]/60 shadow-[0_0_16px_rgba(0,245,160,0.22)]',
  crimson: 'border-[#FF2A5F]/65 shadow-[0_0_16px_rgba(255,42,95,0.24)]',
  amber: 'border-[#FFB703]/65 shadow-[0_0_16px_rgba(255,183,3,0.22)]',
  violet: 'border-[#9D4EDD]/65 shadow-[0_0_16px_rgba(157,78,221,0.24)]',
};

const TOAST_TITLE_COLOR: Record<ToastMessage['tone'], string> = {
  cyan: 'text-[#00E5FF]',
  emerald: 'text-[#00F5A0]',
  crimson: 'text-[#FF2A5F]',
  amber: 'text-[#FFB703]',
  violet: 'text-[#C084FC]',
};

interface HudToastStackProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
  popups: FloatingXpPopup[];
}

export const HudToastStack: React.FC<HudToastStackProps> = ({ toasts, onDismiss, popups }) => {
  return (
    <>
      {/* Floating XP Gain Popups */}
      <div className="pointer-events-none fixed inset-0 z-[75] overflow-hidden">
        {popups.map((p) => (
          <div
            key={p.id}
            className="animate-xp-float absolute rounded-[2px] border bg-[#04060C]/90 px-2.5 py-1 font-mono text-xs font-bold uppercase tracking-[0.08em] tabular"
            style={{
              left: Math.min(window.innerWidth - 180, Math.max(16, p.x)),
              top: Math.max(64, p.y - 18),
              borderColor:
                p.tone === 'emerald' ? '#00F5A0' : p.tone === 'violet' ? '#9D4EDD' : '#00E5FF',
              color:
                p.tone === 'emerald' ? '#00F5A0' : p.tone === 'violet' ? '#D8B4FE' : '#00E5FF',
              boxShadow:
                p.tone === 'emerald'
                  ? '0 0 12px rgba(0,245,160,0.4)'
                  : '0 0 12px rgba(0,229,255,0.4)',
            }}
          >
            {p.text}
          </div>
        ))}
      </div>

      {/* System Toasts */}
      <div className="pointer-events-none fixed bottom-20 right-4 z-[70] flex w-[320px] max-w-[calc(100vw-2rem)] flex-col gap-2 md:bottom-5">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 24 }}
              transition={{ duration: 0.18 }}
              className={`pointer-events-auto relative border bg-[#090F1E]/95 px-3.5 py-2.5 backdrop-blur-md ${TOAST_BORDER[t.tone]}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div
                    className={`font-mono text-[10px] font-bold uppercase tracking-[0.14em] ${TOAST_TITLE_COLOR[t.tone]}`}
                  >
                    {t.title}
                  </div>
                  <div className="mt-0.5 text-xs leading-snug text-[#E6F1FF]">{t.body}</div>
                </div>
                <button
                  onClick={() => onDismiss(t.id)}
                  className="shrink-0 p-0.5 text-[#7B8FA6] transition-colors hover:text-[#E6F1FF]"
                  aria-label="Close toast"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </>
  );
};
