/**
 * Zero-asset procedural Web Audio micro-sound synthesizer for Lab.
 * Muted by default; only creates an AudioContext after explicit user opt-in.
 */
export interface LabSoundEngine {
  isEnabled: () => boolean;
  setEnabled: (next: boolean) => void;
  playTick: () => void;
  playRipple: () => void;
  playOpen: () => void;
  playClose: () => void;
  playChime: () => void;
  dispose: () => void;
}

export function createLabSoundEngine(): LabSoundEngine {
  let enabled = false;
  let ctx: AudioContext | null = null;
  let lastTickAt = 0;

  const ensureContext = (): AudioContext | null => {
    if (typeof window === 'undefined') return null;
    if (!ctx) {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtor) return null;
      try {
        ctx = new AudioCtor();
      } catch {
        return null;
      }
    }
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    return ctx;
  };

  const playTick = () => {
    if (!enabled) return;
    const nowMs = performance.now();
    if (nowMs - lastTickAt < 45) return;
    lastTickAt = nowMs;

    const audio = ensureContext();
    if (!audio) return;
    const t = audio.currentTime;

    const osc = audio.createOscillator();
    const filter = audio.createBiquadFilter();
    const gain = audio.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1650, t);
    osc.frequency.exponentialRampToValueAtTime(520, t + 0.022);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1800, t);
    filter.Q.setValueAtTime(2.2, t);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.032, t + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.026);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(audio.destination);

    osc.start(t);
    osc.stop(t + 0.03);
  };

  const playRipple = () => {
    if (!enabled) return;
    const audio = ensureContext();
    if (!audio) return;
    const t = audio.currentTime;

    const osc = audio.createOscillator();
    const gain = audio.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(230, t);
    osc.frequency.exponentialRampToValueAtTime(98, t + 0.16);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.048, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);

    osc.connect(gain);
    gain.connect(audio.destination);

    osc.start(t);
    osc.stop(t + 0.19);
  };

  const playSweep = (startHz: number, endHz: number, peakGain: number) => {
    if (!enabled) return;
    const audio = ensureContext();
    if (!audio) return;
    const t = audio.currentTime;

    const osc = audio.createOscillator();
    const gain = audio.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(startHz, t);
    osc.frequency.exponentialRampToValueAtTime(endHz, t + 0.18);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(peakGain, t + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.21);

    osc.connect(gain);
    gain.connect(audio.destination);

    osc.start(t);
    osc.stop(t + 0.22);
  };

  const playChime = () => {
    if (!enabled) return;
    const audio = ensureContext();
    if (!audio) return;
    const t = audio.currentTime;

    [523.25, 783.99].forEach((freq, i) => {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      const start = t + i * 0.055;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.036, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.28);

      osc.connect(gain);
      gain.connect(audio.destination);

      osc.start(start);
      osc.stop(start + 0.3);
    });
  };

  return {
    isEnabled: () => enabled,
    setEnabled: (next: boolean) => {
      enabled = next;
      if (next) {
        ensureContext();
        playSweep(110, 196, 0.042);
      }
    },
    playTick,
    playRipple,
    playOpen: () => playSweep(92, 164, 0.045),
    playClose: () => playSweep(148, 72, 0.04),
    playChime,
    dispose: () => {
      enabled = false;
      if (ctx) {
        void ctx.close().catch(() => {});
        ctx = null;
      }
    },
  };
}
