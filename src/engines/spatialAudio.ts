const COMPONENT_TONE_HZ: Record<string, number> = {
  pcb: 220,
  cpu: 523.25,
  vrm: 329.63,
  ram: 587.33,
  gpu: 440,
  nvme: 659.25,
  io: 392,
  bus: 783.99,
};

/**
 * Pure Web Audio API 3D HRTF Spatial Audio synthesizer.
 * Runs 100% locally in browser memory on explicit user gesture (no external files, mute-by-default).
 */
class SpatialAudioSynthesizer {
  private ctx: AudioContext | null = null;
  private enabled = false;

  public isSupported(): boolean {
    if (typeof window === 'undefined') return false;
    return Boolean(window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext);
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  private ensureContext(): AudioContext | null {
    if (!this.isSupported()) return null;
    if (!this.ctx) {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtor();
      if (this.ctx.listener.positionZ) {
        this.ctx.listener.positionX.value = 0;
        this.ctx.listener.positionY.value = 1.6;
        this.ctx.listener.positionZ.value = 4.2;
      }
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  public setEnabled(next: boolean): boolean {
    this.enabled = next;
    if (next) {
      const ctx = this.ensureContext();
      if (!ctx) {
        this.enabled = false;
        return false;
      }
      this.playComponentPing('cpu', [0, 0.4, 0]);
    }
    return this.enabled;
  }

  public playComponentPing(componentId: string, anchor: [number, number, number]): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const panner = ctx.createPanner();
    panner.panningModel = 'HRTF';
    panner.distanceModel = 'inverse';
    panner.refDistance = 1;
    panner.positionX.setValueAtTime(anchor[0] * 1.15, now);
    panner.positionY.setValueAtTime(anchor[1], now);
    panner.positionZ.setValueAtTime(anchor[2] * 1.15, now);

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const baseFreq = COMPONENT_TONE_HZ[componentId] ?? 440;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.18, now + 0.06);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.055, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.11);

    osc.connect(gain);
    gain.connect(panner);
    panner.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.12);
  }

  public playMassDropImpact(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + 0.24;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(195, now);
    osc.frequency.exponentialRampToValueAtTime(72, now + 0.14);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.08, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.16);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }
}

export const spatialAudio = new SpatialAudioSynthesizer();

