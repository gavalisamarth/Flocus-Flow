/**
 * Web Audio API Synth SFX Engine — zero external audio files.
 * Unlocks cleanly after first user gesture and respects the mute toggle.
 */
class SfxEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private unlocked = false;

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public unlock(): void {
    if (this.unlocked) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      this.unlocked = true;
    } catch {
      // Ignore audio errors in restricted environments
    }
  }

  private ensureContext(): AudioContext | null {
    if (!this.enabled) return null;
    if (!this.ctx) {
      this.unlock();
    }
    if (!this.ctx || this.ctx.state === 'suspended') {
      try {
        void this.ctx?.resume();
      } catch {
        return null;
      }
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    durationSec: number,
    type: OscillatorType,
    volume: number,
    startOffset = 0,
    highPass = false
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + Math.min(0.008, durationSec * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    if (highPass) {
      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(600, now);
      osc.connect(filter);
      filter.connect(gain);
    } else {
      osc.connect(gain);
    }
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.01);
  }

  public playHover(): void {
    // 18ms ultra-short high-pass triangle blip at 880Hz
    this.playTone(880, 0.018, 'triangle', 0.025, 0, true);
  }

  public playTick(): void {
    // 40ms digital click for timer start/pause
    this.playTone(1120, 0.04, 'square', 0.035, 0, true);
  }

  public playClear(): void {
    // Ascending two-tone emerald chime (523Hz -> 784Hz)
    this.playTone(523.25, 0.14, 'triangle', 0.08, 0);
    this.playTone(783.99, 0.24, 'sine', 0.09, 0.08);
  }

  public playBossClear(): void {
    // Dramatic 3-note arpeggio
    this.playTone(440, 0.14, 'sawtooth', 0.04, 0, true);
    this.playTone(554.37, 0.16, 'triangle', 0.07, 0.09);
    this.playTone(880, 0.32, 'sine', 0.095, 0.18);
  }

  public playLevelUp(): void {
    // Resonant synth chord swell (C4 - G4 - C5 - E5)
    this.playTone(261.63, 0.55, 'sawtooth', 0.03, 0, true);
    this.playTone(392.0, 0.55, 'triangle', 0.045, 0.04);
    this.playTone(523.25, 0.65, 'sine', 0.06, 0.09);
    this.playTone(659.25, 0.72, 'sine', 0.065, 0.14);
  }

  public playAlert(): void {
    // Double-pulse terminal beep
    this.playTone(660, 0.08, 'square', 0.03, 0, true);
    this.playTone(660, 0.08, 'square', 0.03, 0.14, true);
  }
}

export const sfx = new SfxEngine();
