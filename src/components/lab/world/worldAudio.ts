import { getSharedLabAudioContext } from '../labAudioUnlock';

export interface WorldAudioEngine {
  setEnabled: (enabled: boolean) => void;
  setTemporarilyMuted: (muted: boolean) => void;
  updateCar: (speedAbs: number, drifting: boolean, boosting: boolean, grounded: boolean) => void;
  playKnock: (intensity: number) => void;
  playBoostPad: () => void;
  playZoneLock: () => void;
  playLanding: (intensity: number) => void;
  playShockwave: () => void;
  playStrike: () => void;
  dispose: () => void;
}

/**
 * Procedural Web Audio vehicle & arena soundscape for the Obsidian Proving Ground:
 * RPM-coupled electric-boxer hum, high-speed night-wind air layer, drift tire scrub,
 * turbo boost whoosh, shockwave sub-pulse, bowling strike shimmer, and knock thuds.
 */
export function createWorldAudioEngine(initialEnabled: boolean): WorldAudioEngine {
  let enabled = initialEnabled;
  let tempMuted = false;
  let lastKnockAt = 0;
  let disposed = false;

  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let motorOsc1: OscillatorNode | null = null;
  let motorOsc2: OscillatorNode | null = null;
  let motorFilter: BiquadFilterNode | null = null;
  let motorGain: GainNode | null = null;
  let hissFilter: BiquadFilterNode | null = null;
  let hissGain: GainNode | null = null;
  let hissSource: AudioBufferSourceNode | null = null;

  const isAudible = () => enabled && !tempMuted;

  const syncMaster = (tc = 0.09) => {
    if (ctx && master) {
      master.gain.setTargetAtTime(isAudible() ? 0.52 : 0.0001, ctx.currentTime, tc);
    }
  };

  const ensureInit = (): AudioContext | null => {
    if (disposed || typeof window === 'undefined') return null;
    if (!ctx || ctx.state === 'closed') {
      ctx = getSharedLabAudioContext();
      if (!ctx) return null;

      const t = ctx.currentTime;
      master = ctx.createGain();
      master.gain.setValueAtTime(isAudible() ? 0.52 : 0.0001, t);
      master.connect(ctx.destination);

      motorFilter = ctx.createBiquadFilter();
      motorFilter.type = 'lowpass';
      motorFilter.frequency.setValueAtTime(140, t);
      motorFilter.Q.setValueAtTime(1.8, t);

      motorGain = ctx.createGain();
      motorGain.gain.setValueAtTime(0.024, t);

      motorOsc1 = ctx.createOscillator();
      motorOsc1.type = 'triangle';
      motorOsc1.frequency.setValueAtTime(52, t);

      motorOsc2 = ctx.createOscillator();
      motorOsc2.type = 'sawtooth';
      motorOsc2.frequency.setValueAtTime(104.5, t);

      const subMix = ctx.createGain();
      subMix.gain.setValueAtTime(0.28, t);
      motorOsc1.connect(motorFilter);
      motorOsc2.connect(subMix);
      subMix.connect(motorFilter);
      motorFilter.connect(motorGain);
      motorGain.connect(master);

      motorOsc1.start(t);
      motorOsc2.start(t);

      const len = Math.floor(ctx.sampleRate * 1.5);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      hissSource = ctx.createBufferSource();
      hissSource.buffer = buf;
      hissSource.loop = true;

      hissFilter = ctx.createBiquadFilter();
      hissFilter.type = 'bandpass';
      hissFilter.frequency.setValueAtTime(950, t);
      hissFilter.Q.setValueAtTime(1.5, t);

      hissGain = ctx.createGain();
      hissGain.gain.setValueAtTime(0.0001, t);

      hissSource.connect(hissFilter);
      hissFilter.connect(hissGain);
      hissGain.connect(master);
      hissSource.start(t);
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
      syncMaster(0.09);
    },
    setTemporarilyMuted: (muted) => {
      tempMuted = muted;
      syncMaster(0.08);
    },
    updateCar: (speedAbs, drifting, boosting, grounded) => {
      if (!isAudible() || !ctx || !motorOsc1 || !motorOsc2 || !motorFilter || !motorGain || !hissFilter || !hissGain) {
        return;
      }
      const t = ctx.currentTime;
      const norm = Math.min(1, speedAbs / 34);
      const baseHz = 48 + norm * 92 + (boosting ? 30 : 0);
      motorOsc1.frequency.setTargetAtTime(baseHz, t, 0.06);
      motorOsc2.frequency.setTargetAtTime(baseHz * 2.01, t, 0.06);
      motorFilter.frequency.setTargetAtTime(135 + norm * 340 + (boosting ? 280 : 0), t, 0.07);
      motorGain.gain.setTargetAtTime(0.02 + norm * 0.056 + (boosting ? 0.026 : 0), t, 0.08);

      const windBed = speedAbs > 14 ? Math.min(0.028, (speedAbs - 14) * 0.0014) : 0;
      const hissTarget = boosting
        ? 0.08
        : drifting && grounded
          ? 0.062
          : Math.max(0.0001, windBed);
      const hissFreq = boosting ? 540 : drifting && grounded ? 1280 : 420;
      hissFilter.frequency.setTargetAtTime(hissFreq, t, 0.07);
      hissGain.gain.setTargetAtTime(hissTarget, t, 0.06);
    },
    playKnock: (intensity) => {
      if (!isAudible()) return;
      const nowMs = performance.now();
      if (nowMs - lastKnockAt < 50) return;
      lastKnockAt = nowMs;
      const c = ensureInit();
      if (!c || !master) return;
      const t = c.currentTime;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(102 + Math.random() * 58, t);
      osc.frequency.exponentialRampToValueAtTime(36, t + 0.14);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.045 + intensity * 0.11, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      osc.connect(g);
      g.connect(master);
      osc.start(t);
      osc.stop(t + 0.18);
    },
    playBoostPad: () => {
      if (!isAudible()) return;
      const c = ensureInit();
      if (!c || !master) return;
      const t = c.currentTime;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(180, t);
      osc.frequency.exponentialRampToValueAtTime(540, t + 0.28);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
      osc.connect(g);
      g.connect(master);
      osc.start(t);
      osc.stop(t + 0.36);
    },
    playZoneLock: () => {
      if (!isAudible()) return;
      const c = ensureInit();
      if (!c || !master) return;
      const t = c.currentTime;
      [329.63, 493.88].forEach((freq, idx) => {
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = 'sine';
        const start = t + idx * 0.055;
        osc.frequency.setValueAtTime(freq, start);
        g.gain.setValueAtTime(0.0001, start);
        g.gain.linearRampToValueAtTime(0.055, start + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, start + 0.24);
        osc.connect(g);
        g.connect(master!);
        osc.start(start);
        osc.stop(start + 0.26);
      });
    },
    playLanding: (intensity) => {
      if (!isAudible()) return;
      const c = ensureInit();
      if (!c || !master) return;
      const t = c.currentTime;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(86, t);
      osc.frequency.exponentialRampToValueAtTime(28, t + 0.21);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.065 + intensity * 0.13, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
      osc.connect(g);
      g.connect(master);
      osc.start(t);
      osc.stop(t + 0.26);
    },
    playShockwave: () => {
      if (!isAudible()) return;
      const c = ensureInit();
      if (!c || !master) return;
      const t = c.currentTime;
      // Deep sub-drop + crystalline ping
      const sub = c.createOscillator();
      const subG = c.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(145, t);
      sub.frequency.exponentialRampToValueAtTime(34, t + 0.42);
      subG.gain.setValueAtTime(0.0001, t);
      subG.gain.linearRampToValueAtTime(0.18, t + 0.015);
      subG.gain.exponentialRampToValueAtTime(0.0001, t + 0.46);
      sub.connect(subG);
      subG.connect(master);
      sub.start(t);
      sub.stop(t + 0.48);

      const ping = c.createOscillator();
      const pingG = c.createGain();
      ping.type = 'triangle';
      ping.frequency.setValueAtTime(440, t);
      ping.frequency.exponentialRampToValueAtTime(220, t + 0.3);
      pingG.gain.setValueAtTime(0.0001, t);
      pingG.gain.linearRampToValueAtTime(0.06, t + 0.01);
      pingG.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
      ping.connect(pingG);
      pingG.connect(master);
      ping.start(t);
      ping.stop(t + 0.34);
    },
    playStrike: () => {
      if (!isAudible()) return;
      const c = ensureInit();
      if (!c || !master) return;
      const t = c.currentTime;
      [220, 329.63, 440, 523.25].forEach((freq, idx) => {
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = 'sine';
        const start = t + idx * 0.065;
        osc.frequency.setValueAtTime(freq, start);
        g.gain.setValueAtTime(0.0001, start);
        g.gain.linearRampToValueAtTime(0.065, start + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, start + 0.55);
        osc.connect(g);
        g.connect(master!);
        osc.start(start);
        osc.stop(start + 0.58);
      });
    },
    dispose: () => {
      disposed = true;
      try { motorOsc1?.stop(); } catch {}
      try { motorOsc2?.stop(); } catch {}
      try { hissSource?.stop(); } catch {}
      try { master?.disconnect(); } catch {}
      motorOsc1 = null;
      motorOsc2 = null;
      hissSource = null;
      master = null;
      ctx = null;
    },
  };
}
