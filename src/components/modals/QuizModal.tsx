import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { AlertOctagon, CheckCircle2, Eye, X, XCircle } from 'lucide-react';
import { type RecallQuality } from '../../lib/sm2';
import { sfx } from '../../lib/sfx';
import type { QAItem, RetentionItem } from '../../types/models';
import { CornerBracket } from '../hud/CornerBracket';
import { GlowButton } from '../hud/GlowButton';

interface QuizModalProps {
  item: RetentionItem | null;
  onClose: () => void;
  onComplete: (item: RetentionItem, scorePct: number, quality: RecallQuality) => Promise<void>;
}

export const QuizModal: React.FC<QuizModalProps> = ({ item, onClose, onComplete }) => {
  const [index, setIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (!item) return null;

  const questions: QAItem[] =
    item.questions.length > 0
      ? item.questions
      : [
          {
            id: 'fallback_q1',
            question: `Recall the primary principle and key formula for: ${item.conceptTitle}.`,
            answer: 'Self-verify your written summary before rating SM-2 recall quality.',
            difficulty: 'MEDIUM',
          },
        ];

  const current = questions[Math.min(index, questions.length - 1)];
  const hasOptions = Array.isArray(current.options) && current.options.length > 0;
  const correctIdx = current.correctIndex ?? 0;

  const handleSelect = (optIdx: number) => {
    if (revealed) return;
    setSelectedOption(optIdx);
    setRevealed(true);
    if (optIdx === correctIdx) {
      setCorrectCount((c) => c + 1);
      sfx.playClear();
    } else {
      sfx.playAlert();
    }
  };

  const handleRevealSelf = (knewIt: boolean) => {
    if (revealed) return;
    setRevealed(true);
    if (knewIt) {
      setCorrectCount((c) => c + 1);
      sfx.playClear();
    }
  };

  const handleNext = () => {
    if (index + 1 < questions.length) {
      setIndex((i) => i + 1);
      setSelectedOption(null);
      setRevealed(false);
    } else {
      setFinished(true);
    }
  };

  const scorePct = Math.round((correctCount / questions.length) * 100);

  const handleRate = async (quality: RecallQuality) => {
    setSubmitting(true);
    try {
      await onComplete(item, scorePct, quality);
      setIndex(0);
      setSelectedOption(null);
      setRevealed(false);
      setCorrectCount(0);
      setFinished(false);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center bg-[#04060C]/85 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        onClick={(e) => e.stopPropagation()}
        className="hud-glass-elevated relative w-full max-w-xl border border-[#FF2A5F]/65 p-6 shadow-[0_0_40px_rgba(255,42,95,0.22),inset_0_0_20px_rgba(157,78,221,0.08)]"
      >
        <CornerBracket color="#FF2A5F" size={14} />

        {/* Header */}
        <div className="mb-4 flex items-start justify-between gap-3 border-b border-[#FF2A5F]/30 pb-3">
          <div>
            <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#FF2A5F]">
              <AlertOctagon className="h-3.5 w-3.5" />
              <span>RETENTION BOSS QUIZ // SM-2 GATE</span>
            </div>
            <h2 className="mt-1 font-display text-base font-bold tracking-[0.06em] text-[#E6F1FF]">
              {item.conceptTitle}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="border border-[#41536B] p-1 text-[#7B8FA6] hover:border-[#FF2A5F] hover:text-[#FF2A5F]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {!finished ? (
          <div>
            {/* Progress */}
            <div className="mb-4 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.12em] text-[#7B8FA6] tabular">
              <span>
                QUERY {index + 1} / {questions.length}
              </span>
              <span className="border border-[#9D4EDD]/50 bg-[#9D4EDD]/15 px-1.5 py-0.5 text-[#D8B4FE]">
                {current.difficulty}
              </span>
            </div>

            <div className="mb-4 border border-[#00E5FF]/25 bg-[#04060C]/80 p-4 text-sm font-medium leading-relaxed text-[#E6F1FF]">
              {current.question}
            </div>

            {hasOptions ? (
              <div className="space-y-2">
                {current.options!.map((opt, optIdx) => {
                  const isSelected = selectedOption === optIdx;
                  const isCorrect = optIdx === correctIdx;
                  let style =
                    'border-[#41536B]/70 bg-[#090F1E]/80 text-[#E6F1FF] hover:border-[#00E5FF]/60';
                  if (revealed) {
                    if (isCorrect) {
                      style = 'border-[#00F5A0] bg-[#00F5A0]/15 text-[#00F5A0]';
                    } else if (isSelected && !isCorrect) {
                      style = 'border-[#FF2A5F] bg-[#FF2A5F]/15 text-[#FF2A5F]';
                    } else {
                      style = 'border-[#41536B]/40 bg-[#04060C]/50 text-[#7B8FA6]';
                    }
                  }

                  return (
                    <button
                      key={optIdx}
                      type="button"
                      onClick={() => handleSelect(optIdx)}
                      disabled={revealed}
                      className={`flex w-full items-center justify-between gap-2 border px-3.5 py-2.5 text-left text-xs leading-snug transition-colors ${style}`}
                    >
                      <span className="flex items-start gap-2.5">
                        <span className="font-mono text-[10px] font-bold opacity-70">
                          [{String.fromCharCode(65 + optIdx)}]
                        </span>
                        <span>{opt}</span>
                      </span>
                      {revealed && isCorrect && <CheckCircle2 className="h-4 w-4 shrink-0" />}
                      {revealed && isSelected && !isCorrect && (
                        <XCircle className="h-4 w-4 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                <GlowButton
                  tone="cyan"
                  size="sm"
                  brackets
                  onClick={() => handleRevealSelf(true)}
                >
                  <Eye className="h-3.5 w-3.5" /> RECALLED CORRECTLY
                </GlowButton>
                <GlowButton
                  tone="crimson"
                  size="sm"
                  brackets
                  onClick={() => handleRevealSelf(false)}
                >
                  MISSED / UNSURE
                </GlowButton>
              </div>
            )}

            {revealed && (
              <div className="mt-4 border border-[#00E5FF]/35 bg-[#04060C]/90 p-3 font-mono text-xs">
                <div className="mb-1 text-[10px] uppercase tracking-[0.14em] text-[#00E5FF]">
                  [ VERIFIED SOLUTION ]
                </div>
                <p className="font-sans text-xs leading-relaxed text-[#E6F1FF]">
                  {current.answer}
                </p>
                {current.keyFormula && (
                  <div className="mt-2 inline-block border border-[#9D4EDD]/50 bg-[#9D4EDD]/15 px-2 py-1 text-[11px] text-[#D8B4FE]">
                    FORMULA: {current.keyFormula}
                  </div>
                )}
              </div>
            )}

            <div className="mt-5 flex justify-end">
              <GlowButton tone="cyan" size="md" brackets disabled={!revealed} onClick={handleNext}>
                {index + 1 < questions.length ? 'NEXT QUERY →' : 'VIEW VERDICT →'}
              </GlowButton>
            </div>
          </div>
        ) : (
          <div className="space-y-5 text-center">
            <div className="border border-[#00E5FF]/25 bg-[#04060C]/80 py-5">
              <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#7B8FA6]">
                BOSS CLEAR ACCURACY
              </div>
              <div
                className={`mt-1 font-display text-4xl font-extrabold tabular ${
                  scorePct >= 80 ? 'text-[#00F5A0]' : scorePct >= 50 ? 'text-[#FFB703]' : 'text-[#FF2A5F]'
                }`}
              >
                {scorePct}%
              </div>
              <div className="mt-1 font-mono text-xs text-[#7B8FA6]">
                {correctCount} / {questions.length} CORRECT{' '}
                {scorePct >= 80 && (
                  <span className="ml-1 font-bold text-[#00F5A0]">· +25 XP ACCURACY BONUS</span>
                )}
              </div>
            </div>

            <div>
              <div className="mb-2.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#00E5FF]">
                RATE SM-2 RECALL QUALITY (SCHEDULES NEXT INTERVAL)
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  { q: 1 as RecallQuality, label: 'AGAIN', sub: '1d reset', tone: 'crimson' as const },
                  { q: 3 as RecallQuality, label: 'HARD', sub: 'shorter', tone: 'amber' as const },
                  { q: 4 as RecallQuality, label: 'GOOD', sub: '~30d/60d', tone: 'cyan' as const },
                  { q: 5 as RecallQuality, label: 'EASY', sub: '+15% gap', tone: 'emerald' as const },
                ].map((btn) => (
                  <GlowButton
                    key={btn.q}
                    tone={btn.tone}
                    size="sm"
                    disabled={submitting}
                    onClick={() => handleRate(btn.q)}
                    className="flex-col py-2.5"
                  >
                    <span>{btn.label}</span>
                    <span className="text-[9px] opacity-75">{btn.sub}</span>
                  </GlowButton>
                ))}
              </div>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
};
