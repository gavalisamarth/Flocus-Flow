import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Gauge, X } from 'lucide-react';
import { DOMAIN_META } from '../../lib/rpgEngine';
import type { DomainCalibration, FrictionReason } from '../../types/models';
import { CornerBracket } from '../hud/CornerBracket';
import { GlowButton } from '../hud/GlowButton';

interface CalibrationModalProps {
  open: boolean;
  onClose: () => void;
  calibrations: DomainCalibration[];
  currentDailyCapacityMin: number;
  onApply: (newDailyCapacityMin: number, selectedFriction: FrictionReason) => Promise<void>;
}

export const CalibrationModal: React.FC<CalibrationModalProps> = ({
  open,
  onClose,
  calibrations,
  currentDailyCapacityMin,
  onApply,
}) => {
  const [step, setStep] = useState(1);
  const [friction, setFriction] = useState<FrictionReason>('SCOPE');
  const [dailyCap, setDailyCap] = useState(currentDailyCapacityMin);

  if (!open) return null;

  const largestOverrun = [...calibrations].sort((a, b) => b.ratio - a.ratio)[0];

  const handleFinish = async () => {
    await onApply(dailyCap, friction);
    setStep(1);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[74] flex items-center justify-center bg-[#04060C]/82 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.16 }}
        onClick={(e) => e.stopPropagation()}
        className="hud-glass-elevated relative w-full max-w-md border border-[#FFB703]/60 p-5 shadow-[0_0_32px_rgba(255,183,3,0.18)]"
      >
        <CornerBracket color="#FFB703" size={12} />

        <div className="mb-4 flex items-center justify-between border-b border-[#FFB703]/30 pb-3">
          <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#FFB703]">
            <Gauge className="h-4 w-4" />
            <span>WEEKLY CALIBRATION · STEP {step}/3</span>
          </div>
          <button
            onClick={onClose}
            className="border border-[#41536B] p-1 text-[#7B8FA6] hover:text-[#E6F1FF]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="min-h-[140px]">
          {step === 1 && (
            <div className="space-y-3">
              <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#7B8FA6]">
                LARGEST OVERRUN DOMAIN (3-WEEK WEIGHTED AVG)
              </div>
              {largestOverrun && (
                <div className="border border-[#FF2A5F]/50 bg-[#FF2A5F]/10 p-4">
                  <div className="flex items-center justify-between font-display text-sm font-bold text-[#E6F1FF]">
                    <span>{DOMAIN_META[largestOverrun.domain].label}</span>
                    <span className="font-mono text-[#FF2A5F] tabular">
                      {largestOverrun.ratio.toFixed(2)}×
                    </span>
                  </div>
                  <div className="mt-2 font-mono text-[11px] text-[#7B8FA6]">
                    Avg est: {largestOverrun.avgEstimatedMin}m → Avg actual:{' '}
                    {largestOverrun.avgActualMin}m ({largestOverrun.sampleCount} samples)
                  </div>
                </div>
              )}
              <p className="text-xs leading-relaxed text-[#7B8FA6]">
                Tasks in this domain automatically scale by {largestOverrun?.ratio.toFixed(2)}×. Any quest exceeding 90 calibrated minutes surfaces an <span className="font-mono text-[#00E5FF]">[ AUTO-SPLIT ]</span> control.
              </p>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3">
              <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#7B8FA6]">
                IDENTIFY PRIMARY FRICTION CAUSE
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    ['SCOPE', 'Problem scope larger than planned'],
                    ['DISTRACTED', 'Context switching / notifications'],
                    ['ENERGY', 'Post-college fatigue / sleep debt'],
                    ['CLEAN', 'Accurate estimates, clean flow'],
                  ] as Array<[FrictionReason, string]>
                ).map(([key, desc]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setFriction(key)}
                    className={`border p-3 text-left transition-colors ${
                      friction === key
                        ? 'border-[#FFB703] bg-[#FFB703]/15 text-[#FFB703]'
                        : 'border-[#41536B] bg-[#04060C] text-[#7B8FA6]'
                    }`}
                  >
                    <div className="font-mono text-xs font-bold">{key}</div>
                    <div className="mt-1 font-sans text-[10px] text-[#E6F1FF]/75">{desc}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#7B8FA6]">
                ADJUST NEXT WEEK&apos;S DAILY CAPACITY BUDGET
              </div>
              <div className="border border-[#00E5FF]/35 bg-[#04060C]/80 p-4 text-center">
                <div className="font-display text-3xl font-extrabold text-[#00E5FF] tabular">
                  {dailyCap} MIN
                </div>
                <div className="mt-1 font-mono text-[10px] text-[#7B8FA6]">
                  ≈ {(dailyCap / 60).toFixed(1)} hrs focused deep execution / day
                </div>
                <input
                  type="range"
                  min={60}
                  max={360}
                  step={15}
                  value={dailyCap}
                  onChange={(e) => setDailyCap(Number(e.target.value))}
                  className="hud-slider mt-4 w-full"
                />
              </div>
            </div>
          )}
        </div>

        <div className="mt-5 flex justify-between border-t border-[#41536B]/50 pt-3">
          <GlowButton
            tone="muted"
            size="sm"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
          >
            ← BACK
          </GlowButton>
          {step < 3 ? (
            <GlowButton tone="amber" size="sm" brackets onClick={() => setStep((s) => s + 1)}>
              NEXT →
            </GlowButton>
          ) : (
            <GlowButton tone="emerald" size="sm" brackets onClick={handleFinish}>
              COMMIT CALIBRATION
            </GlowButton>
          )}
        </div>
      </motion.div>
    </div>
  );
};
