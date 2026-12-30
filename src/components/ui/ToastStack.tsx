import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import type { ToastItem } from '../../types/models';

interface ToastStackProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export const ToastStack: React.FC<ToastStackProps> = ({ toasts, onDismiss }) => {
  return (
    <div className="pointer-events-none fixed bottom-20 left-4 right-4 z-[80] flex flex-col items-end gap-2 md:bottom-5 md:left-auto">
      <AnimatePresence>
        {toasts.map((t) => {
          const dotColor =
            t.tone === 'success'
              ? 'var(--accent-success)'
              : t.tone === 'warning'
                ? 'var(--accent-warning)'
                : t.tone === 'danger'
                  ? 'var(--accent-p1)'
                  : 'var(--accent-primary)';
          return (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              transition={{ duration: 0.15 }}
              className="pointer-events-auto flex w-full max-w-sm items-center justify-between gap-3 rounded-lg border border-subtle bg-surface px-3.5 py-2.5 text-xs text-primary shadow-sm"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: dotColor }}
                />
                <span className="truncate">{t.message}</span>
              </div>
              <button
                type="button"
                onClick={() => onDismiss(t.id)}
                className="shrink-0 text-muted hover:text-primary"
                aria-label="Dismiss"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};
