import { getSharedLabAudioContext } from '../labAudioUnlock';

export interface ExhibitionAudioEngine {
  setEnabled: (enabled: boolean) => void;
  setTemporarilyMuted: (muted: boolean) => void;
  setGlideVelocity: (velocityAbs: number) => void;
  playDetent: () => void;
  playOpen: () => void;
  dispose: () => void;
}

/**
 * Minimal nocturnal museum soundscape for the Infinite 3D Spatial Exhibition:
 * warm low-pass A-minor-9 glass room-tone that gently opens with glide velocity,
 * paired with soft velvet magnetic detent ticks as plates lock center.
 */
export function createExhibitionAudioEngine(initialEnabled: boolean): ExhibitionAudioEngine {
  let enabled = initialEnabled;
  let tempMuted = false;
  let lastDetentAt = 0;
  let disposed = false;

  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let filter: BiquadFilterNode | null = null;
  let oscs: OscillatorNode[] = [];

  const isAudible = () => enabled && !tempMuted;

  const syncMaster = (tc = 0.14) => {
    if (ctx && master) {
      master.gain.setTargetAtTime(isAudible() ? 0.42 : 0.0001, ctx.currentTime, tc);
    }
  };

  const ensureInit = (): AudioContext | null => {
    if (disposed || typeof window === 'undefined') return null;
    if (!ctx || ctx.state === 'closed') {
      ctx = getSharedLabAudioContext();
      if (!ctx) return null;
      const t = ctx.currentTime;

      master = ctx.createGain();
      master.gain.setValueAtTime(isAudible() ? 0.42 : 0.0001, t);
      master.connect(ctx.destination);

      filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(210, t);
      filter.Q.setValueAtTime(1.1, t);

      const bedGain = ctx.createGain();
      bedGain.gain.setValueAtTime(0.0001, t);
      bedGain.gain.linearRampToValueAtTime(0.11, t + 1.2);

      filter.connect(bedGain);
      bedGain.connect(master);

      const voices: Array<{ type: OscillatorType; freq: number; amp: number }> = [
        { type: 'sine', freq: 55.0, amp: 0.55 },
        { type: 'triangle', freq: 110.18, amp: 0.24 },
        { type: 'sine', freq: 164.81, amp: 0.18 },
        { type: 'sine', freq: 246.94, amp: 0.1 },
        { type: 'sine', freq: 329.63, amp: 0.07 },
      ];

      oscs = voices.map((v) => {
        const osc = ctx!.createOscillator();
        const g = ctx!.createGain();
        osc.type = v.type;
        osc.frequency.setValueAtTime(v.freq, t);
        g.gain.setValueAtTime(v.amp, t);
        osc.connect(g);
        g.connect(filter!);
        osc.start(t);
        return osc;
      });
    }

    if (ctx.state === 'suspended' && isAudible()) {
      void ctx.resume().catch(() => {});
    }
    return ctx;
  };

  if (enabled) ensureInit();

  return {
    setEnabled: (next) => {
      enabled = next;
      if (next) ensureInit();
      syncMaster(0.12);
    },
    setTemporarilyMuted: (muted) => {
      tempMuted = muted;
      syncMaster(0.1);
    },
    setGlideVelocity: (velocityAbs) => {
      if (!isAudible() || !ctx || !filter) return;
      const lift = Math.min(440, velocityAbs * 190);
      filter.frequency.setTargetAtTime(210 + lift, ctx.currentTime, 0.14);
    },
    playDetent: () => {
      if (!isAudible()) return;
      const nowMs = performance.now();
      if (nowMs - lastDetentAt < 80) return;
      lastDetentAt = nowMs;
      const c = ensureInit();
      if (!c || !master) return;
      const t = c.currentTime;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(290, t);
      osc.frequency.exponentialRampToValueAtTime(160, t + 0.048);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.048, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
      osc.connect(g);
      g.connect(master);
      osc.start(t);
      osc.stop(t + 0.06);
    },
    playOpen: () => {
      if (!isAudible()) return;
      const c = ensureInit();
      if (!c || !master) return;
      const t = c.currentTime;
      [220, 329.63].forEach((freq, idx) => {
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = 'sine';
        const start = t + idx * 0.045;
        osc.frequency.setValueAtTime(freq, start);
        g.gain.setValueAtTime(0.0001, start);
        g.gain.linearRampToValueAtTime(0.055, start + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, start + 0.28);
        osc.connect(g);
        g.connect(master!);
        osc.start(start);
        osc.stop(start + 0.3);
      });
    },
    dispose: () => {
      disposed = true;
      oscs.forEach((o) => {
        try { o.stop(); } catch {}
      });
      oscs = [];
      try { master?.disconnect(); } catch {}
      master = null;
      filter = null;
      ctx = null;
    },
  };
}
