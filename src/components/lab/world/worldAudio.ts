import { getSharedLabAudioContext } from '../labAudioUnlock';

export interface WorldAudioEngine {
  setEnabled: (enabled: boolean) => void;
  updateCar: (speedAbs: number, drifting: boolean, boosting: boolean, grounded: boolean) => void;
  playKnock: (intensity: number) => void;
  playBoostPad: () => void;
  playZoneLock: () => void;
  playLanding: (intensity: number) => void;
  dispose: () => void;
}

/**
 * Refined procedural Web Audio synth for the Obsidian Proving Ground:
 * low electric-turbine rover purr, filtered drift hiss, boost air whoosh,
 * and damped architectural block-knock thuds — zero external audio assets.
 */
export function createWorldAudioEngine(initialEnabled: boolean): WorldAudioEngine {
  let enabled = initialEnabled;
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

  const ensureInit = (): AudioContext | null => {
    if (disposed || typeof window === 'undefined') return null;
    if (!ctx || ctx.state === 'closed') {
      ctx = getSharedLabAudioContext();
      if (!ctx) return null;

      const t = ctx.currentTime;
      master = ctx.createGain();
      master.gain.setValueAtTime(enabled ? 0.52 : 0.0001, t);
      master.connect(ctx.destination);

      // Subtle futuristic electric-boxer motor hum
      motorFilter = ctx.createBiquadFilter();
      motorFilter.type = 'lowpass';
      motorFilter.frequency.setValueAtTime(140, t);
      motorFilter.Q.setValueAtTime(1.8, t);

      motorGain = ctx.createGain();
      motorGain.gain.setValueAtTime(0.025, t);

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

      // Filtered white noise loop for drift tire scrub & boost thruster whoosh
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
      hissFilter.Q.setValueAtTime(1.6, t);

      hissGain = ctx.createGain();
      hissGain.gain.setValueAtTime(0.0001, t);

      hissSource.connect(hissFilter);
      hissFilter.connect(hissGain);
      hissGain.connect(master);
      hissSource.start(t);
    }

    if (ctx.state === 'suspended' && enabled) {
      void ctx.resume().catch(() => {});
    }
    return ctx;
  };

  if (enabled) {
    ensureInit();
  }

  return {
    setEnabled: (next: boolean) => {
      enabled = next;
      const c = next ? ensureInit() : ctx;
      if (c && master) {
        master.gain.setTargetAtTime(next ? 0.52 : 0.0001, c.currentTime, 0.09);
      }
    },
    updateCar: (speedAbs, drifting, boosting, grounded) => {
      if (!enabled || !ctx || !motorOsc1 || !motorOsc2 || !motorFilter || !motorGain || !hissFilter || !hissGain) {
        return;
      }
      const t = ctx.currentTime;
      const norm = Math.min(1, speedAbs / 32);
      const baseHz = 48 + norm * 88 + (boosting ? 28 : 0);
      motorOsc1.frequency.setTargetAtTime(baseHz, t, 0.06);
      motorOsc2.frequency.setTargetAtTime(baseHz * 2.01, t, 0.06);
      motorFilter.frequency.setTargetAtTime(135 + norm * 320 + (boosting ? 260 : 0), t, 0.07);
      motorGain.gain.setTargetAtTime(0.022 + norm * 0.055 + (boosting ? 0.025 : 0), t, 0.08);

      const hissTarget = boosting ? 0.075 : drifting && grounded ? 0.06 : 0.0001;
      const hissFreq = boosting ? 540 : 1250;
      hissFilter.frequency.setTargetAtTime(hissFreq, t, 0.07);
      hissGain.gain.setTargetAtTime(hissTarget, t, 0.06);
    },
    playKnock: (intensity) => {
      if (!enabled) return;
      const nowMs = performance.now();
      if (nowMs - lastKnockAt < 55) return;
      lastKnockAt = nowMs;
      const c = ensureInit();
      if (!c || !master) return;
      const t = c.currentTime;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'triangle';
      const pitch = 105 + Math.random() * 55;
      osc.frequency.setValueAtTime(pitch, t);
      osc.frequency.exponentialRampToValueAtTime(38, t + 0.14);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.045 + intensity * 0.11, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      osc.connect(g);
      g.connect(master);
      osc.start(t);
      osc.stop(t + 0.18);
    },
    playBoostPad: () => {
      if (!enabled) return;
      const c = ensureInit();
      if (!c || !master) return;
      const t = c.currentTime;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(180, t);
      osc.frequency.exponentialRampToValueAtTime(520, t + 0.28);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
      osc.connect(g);
      g.connect(master);
      osc.start(t);
      osc.stop(t + 0.36);
    },
    playZoneLock: () => {
      if (!enabled) return;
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
      if (!enabled) return;
      const c = ensureInit();
      if (!c || !master) return;
      const t = c.currentTime;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(84, t);
      osc.frequency.exponentialRampToValueAtTime(30, t + 0.19);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.06 + intensity * 0.12, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      osc.connect(g);
      g.connect(master);
      osc.start(t);
      osc.stop(t + 0.24);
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
