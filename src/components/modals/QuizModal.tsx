import React, { useState } from 'react';
import { Check, X } from 'lucide-react';
import type { RecallQuality } from '../../lib/sm2';
import type { QAItem, RetentionItem } from '../../types/models';

interface QuizModalProps {
  item: RetentionItem | null;
  onClose: () => void;
  onRate: (item: RetentionItem, rating: RecallQuality, scorePct: number) => Promise<void>;
}

export const QuizModal: React.FC<QuizModalProps> = ({ item, onClose, onRate }) => {
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [correct, setCorrect] = useState(0);
  const [done, setDone] = useState(false);

  if (!item) return null;

  const questions: QAItem[] =
    item.questions && item.questions.length > 0
      ? item.questions
      : [
          {
            id: 'default',
            question: `Recall the key idea and practical application for "${item.conceptTitle}".`,
            answer: 'Rate your recall honestly to schedule the next SM-2 review interval.',
            difficulty: 'medium',
          },
        ];

  const q = questions[Math.min(idx, questions.length - 1)];
  const hasOpts = Array.isArray(q.options) && q.options.length > 0;
  const correctIdx = q.correctIndex ?? 0;

  const pickOption = (i: number) => {
    if (revealed) return;
    setSelected(i);
    setRevealed(true);
    if (i === correctIdx) setCorrect((c) => c + 1);
  };

  const next = () => {
    if (idx + 1 < questions.length) {
      setIdx((i) => i + 1);
      setSelected(null);
      setRevealed(false);
    } else {
      setDone(true);
    }
  };

  const scorePct = Math.round((correct / questions.length) * 100);

  const finish = async (rating: RecallQuality) => {
    await onRate(item, rating, scorePct);
    setIdx(0);
    setSelected(null);
    setRevealed(false);
    setCorrect(0);
    setDone(false);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-lg border border-subtle bg-surface p-5"
      >
        <div className="mb-4 flex items-start justify-between gap-2">
          <div>
            <div className="text-[11px] font-medium text-muted">Spaced Repetition Review</div>
            <h3 className="mt-0.5 text-sm font-semibold text-primary">{item.conceptTitle}</h3>
          </div>
          <button type="button" onClick={onClose} className="text-muted hover:text-primary">
            <X className="h-4 w-4" />
          </button>
        </div>

        {!done ? (
          <div className="space-y-4">
            <div className="text-xs text-muted tabular">
              Question {idx + 1} of {questions.length}
            </div>
            <p className="text-sm leading-relaxed text-primary">{q.question}</p>

            {hasOpts ? (
              <div className="space-y-2">
                {q.options!.map((opt, i) => {
                  const isCorrect = i === correctIdx;
                  const isPicked = i === selected;
                  let cls = 'border-subtle bg-canvas text-primary hover:bg-surface-hover';
                  if (revealed && isCorrect) {
                    cls = 'border-success/60 bg-success/10 text-success';
                  } else if (revealed && isPicked && !isCorrect) {
                    cls = 'border-p1/60 bg-p1/10 text-p1';
                  }
                  return (
                    <button
                      key={i}
                      type="button"
                      disabled={revealed}
                      onClick={() => pickOption(i)}
                      className={`flex w-full items-center justify-between gap-2 rounded-md border px-3 py-2 text-left text-xs ${cls}`}
                    >
                      <span>{opt}</span>
                      {revealed && isCorrect && <Check className="h-3.5 w-3.5 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            ) : (
              !revealed && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setRevealed(true);
                      setCorrect((c) => c + 1);
                    }}
                    className="rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-white"
                  >
                    Reveal Answer
                  </button>
                </div>
              )
            )}

            {revealed && (
              <div className="rounded-md border border-subtle bg-canvas p-3 text-xs leading-relaxed text-secondary">
                {q.answer}
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                disabled={!revealed}
                onClick={next}
                className="rounded-md bg-accent px-4 py-1.5 text-xs font-medium text-white disabled:opacity-40"
              >
                {idx + 1 < questions.length ? 'Next' : 'Finish'}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-md border border-subtle bg-canvas p-4 text-center">
              <div className="text-xs text-muted">Accuracy</div>
              <div className="mt-1 font-mono text-2xl font-semibold text-primary tabular">
                {scorePct}%
              </div>
            </div>
            <div>
              <div className="mb-2 text-xs text-secondary">How well did you recall this?</div>
              <div className="grid grid-cols-4 gap-2">
                {(
                  [
                    ['again', 'Again', '1d'],
                    ['hard', 'Hard', 'sooner'],
                    ['good', 'Good', '7/30/60d'],
                    ['easy', 'Easy', 'later'],
                  ] as Array<[RecallQuality, string, string]>
                ).map(([rating, label, sub]) => (
                  <button
                    key={rating}
                    type="button"
                    onClick={() => void finish(rating)}
                    className="flex flex-col items-center rounded-md border border-subtle bg-canvas py-2 text-xs font-medium text-primary hover:bg-surface-hover"
                  >
                    <span>{label}</span>
                    <span className="mt-0.5 text-[10px] text-muted">{sub}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
