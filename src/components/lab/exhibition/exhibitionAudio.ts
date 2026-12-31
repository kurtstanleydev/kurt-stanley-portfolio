import { getSharedLabAudioContext } from '../labAudioUnlock';
import { createNoiseBuffer, createStereoReverbBuffer } from '../labSoundCues';

export interface ExhibitionAudioEngine {
  setEnabled: (enabled: boolean) => void;
  setTemporarilyMuted: (muted: boolean) => void;
  setMovementEnergy: (speedNorm: number) => void;
  playFootstep: (speedNorm: number) => void;
  playHoverShimmer: () => void;
  playExhibitFocus: () => void;
  playOpen: () => void;
  playClose: () => void;
  dispose: () => void;
}

/**
 * Evolving nocturnal museum soundtrack + realistic spatial foley engine (zero assets):
 * - 4-chord ambient cinema progression (Am9 -> Fmaj9 -> Dm9 -> Em7) through 2.9s stereo hall reverb
 * - Generative felt-piano / glass-bell melody blooming gently in stereo reverb
 * - Stride-synced honed-basalt footstep foley, glass hover shimmer, and case-study sweeps
 */
const CHORD_PROGRESSION: ReadonlyArray<readonly number[]> = [
  [55.0, 110.0, 164.81, 246.94, 261.63], // Am9
  [43.65, 87.31, 164.81, 220.0, 261.63], // Fmaj9
  [73.42, 110.0, 174.61, 261.63, 329.63], // Dm9
  [41.2, 123.47, 164.81, 246.94, 293.66], // Em7
];

const MELODY_POOLS: ReadonlyArray<readonly number[]> = [
  [329.63, 392.0, 493.88, 523.25, 659.25],
  [329.63, 349.23, 440.0, 523.25, 659.25],
  [293.66, 349.23, 440.0, 523.25, 659.25],
  [293.66, 329.63, 392.0, 493.88, 587.33],
];

export function createExhibitionAudioEngine(initialEnabled: boolean): ExhibitionAudioEngine {
  let enabled = initialEnabled;
  let tempMuted = false;
  let disposed = false;
  let chordIdx = 0;
  let lastHoverAt = 0;
  let lastFocusAt = 0;

  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let dryBus: GainNode | null = null;
  let wetBus: GainNode | null = null;
  let noiseBuf: AudioBuffer | null = null;
  let padFilter: BiquadFilterNode | null = null;
  let padOscs: OscillatorNode[] = [];
  let chordTimer: number | null = null;
  let melodyTimer: number | null = null;

  const isAudible = () => enabled && !tempMuted;

  const syncMaster = (tc = 0.16) => {
    if (ctx && master) {
      master.gain.setTargetAtTime(isAudible() ? 0.62 : 0.0001, ctx.currentTime, tc);
    }
  };

  const scheduleChordStep = () => {
    if (disposed) return;
    chordTimer = window.setTimeout(() => {
      if (disposed) return;
      chordIdx = (chordIdx + 1) % CHORD_PROGRESSION.length;
      if (ctx && padOscs.length > 0) {
        const t = ctx.currentTime;
        const chord = CHORD_PROGRESSION[chordIdx];
        padOscs.forEach((osc, i) => {
          const hz = chord[i % chord.length];
          osc.frequency.setTargetAtTime(hz * (i === 1 ? 1.002 : 1.0), t, 1.35);
        });
      }
      scheduleChordStep();
    }, 7600);
  };

  const scheduleMelodyNote = () => {
    if (disposed) return;
    const delayMs = 2200 + Math.random() * 2600;
    melodyTimer = window.setTimeout(() => {
      if (disposed) return;
      if (isAudible() && ctx && wetBus && dryBus && !document.hidden) {
        const pool = MELODY_POOLS[chordIdx];
        const freq = pool[Math.floor(Math.random() * pool.length)];
        const t = ctx.currentTime;

        // Warm felt-piano / celesta bell voice
        const osc = ctx.createOscillator();
        const harmonic = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const env = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        harmonic.type = 'triangle';
        harmonic.frequency.setValueAtTime(freq * 2.0, t);

        const hGain = ctx.createGain();
        hGain.gain.setValueAtTime(0.14, t);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1600, t);
        filter.frequency.exponentialRampToValueAtTime(380, t + 2.8);

        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(0.042, t + 0.045);
        env.gain.exponentialRampToValueAtTime(0.0001, t + 3.2);

        osc.connect(filter);
        harmonic.connect(hGain);
        hGain.connect(filter);
        filter.connect(env);
        env.connect(dryBus);
        env.connect(wetBus);

        osc.start(t);
        harmonic.start(t);
        osc.stop(t + 3.3);
        harmonic.stop(t + 3.3);
      }
      scheduleMelodyNote();
    }, delayMs);
  };

  const ensureInit = (): AudioContext | null => {
    if (disposed || typeof window === 'undefined') return null;
    if (!ctx || ctx.state === 'closed') {
      ctx = getSharedLabAudioContext();
      if (!ctx) return null;
      const t = ctx.currentTime;

      const comp = ctx.createDynamicsCompressor();
      comp.threshold.setValueAtTime(-16, t);
      comp.knee.setValueAtTime(18, t);
      comp.ratio.setValueAtTime(3.5, t);

      master = ctx.createGain();
      master.gain.setValueAtTime(isAudible() ? 0.62 : 0.0001, t);

      dryBus = ctx.createGain();
      dryBus.gain.setValueAtTime(0.74, t);

      const convolver = ctx.createConvolver();
      convolver.buffer = createStereoReverbBuffer(ctx, 2.9);
      wetBus = ctx.createGain();
      wetBus.gain.setValueAtTime(0.48, t);

      dryBus.connect(comp);
      wetBus.connect(convolver);
      convolver.connect(comp);
      comp.connect(master);
      master.connect(ctx.destination);

      noiseBuf = createNoiseBuffer(ctx, 1.2);

      // Warm evolving gallery pad bed
      padFilter = ctx.createBiquadFilter();
      padFilter.type = 'lowpass';
      padFilter.frequency.setValueAtTime(240, t);
      padFilter.Q.setValueAtTime(1.0, t);

      const padGain = ctx.createGain();
      padGain.gain.setValueAtTime(0.0001, t);
      padGain.gain.linearRampToValueAtTime(0.115, t + 1.8);

      padFilter.connect(padGain);
      padGain.connect(dryBus);
      padGain.connect(wetBus);

      const initialChord = CHORD_PROGRESSION[0];
      const amps = [0.56, 0.28, 0.2, 0.12, 0.09];
      const types: OscillatorType[] = ['sine', 'triangle', 'sine', 'sine', 'sine'];
      padOscs = initialChord.map((hz, i) => {
        const osc = ctx!.createOscillator();
        const g = ctx!.createGain();
        osc.type = types[i];
        osc.frequency.setValueAtTime(hz, t);
        g.gain.setValueAtTime(amps[i], t);
        osc.connect(g);
        g.connect(padFilter!);
        osc.start(t);
        return osc;
      });

      scheduleChordStep();
      scheduleMelodyNote();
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
      syncMaster(0.14);
    },
    setTemporarilyMuted: (muted) => {
      tempMuted = muted;
      syncMaster(0.1);
    },
    setMovementEnergy: (speedNorm) => {
      if (!isAudible() || !ctx || !padFilter) return;
      padFilter.frequency.setTargetAtTime(235 + Math.min(1, speedNorm) * 290, ctx.currentTime, 0.22);
    },
    playFootstep: (speedNorm) => {
      if (!isAudible()) return;
      const c = ensureInit();
      if (!c || !dryBus || !wetBus || !noiseBuf) return;
      const t = c.currentTime;
      const intensity = 0.45 + Math.min(1, speedNorm) * 0.55;

      // Soft stone-sole heel tap (low resonant thud + tiny crisp stone scuff in hall reverb)
      const thud = c.createOscillator();
      const thudG = c.createGain();
      thud.type = 'sine';
      const basePitch = 96 + Math.random() * 24;
      thud.frequency.setValueAtTime(basePitch, t);
      thud.frequency.exponentialRampToValueAtTime(42, t + 0.075);
      thudG.gain.setValueAtTime(0.0001, t);
      thudG.gain.linearRampToValueAtTime(0.042 * intensity, t + 0.006);
      thudG.gain.exponentialRampToValueAtTime(0.0001, t + 0.085);
      thud.connect(thudG);
      thudG.connect(dryBus);
      thudG.connect(wetBus);
      thud.start(t);
      thud.stop(t + 0.095);

      const scuff = c.createBufferSource();
      scuff.buffer = noiseBuf;
      const bp = c.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1150 + Math.random() * 350, t);
      bp.Q.setValueAtTime(2.6, t);
      const sg = c.createGain();
      sg.gain.setValueAtTime(0.0001, t);
      sg.gain.linearRampToValueAtTime(0.022 * intensity, t + 0.004);
      sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.048);
      scuff.connect(bp);
      bp.connect(sg);
      sg.connect(wetBus);
      scuff.start(t, Math.random() * 0.6, 0.06);
    },
    playHoverShimmer: () => {
      if (!isAudible()) return;
      const now = performance.now();
      if (now - lastHoverAt < 110) return;
      lastHoverAt = now;
      const c = ensureInit();
      if (!c || !wetBus) return;
      const t = c.currentTime;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, t);
      osc.frequency.exponentialRampToValueAtTime(660, t + 0.08);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.018, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
      osc.connect(g);
      g.connect(wetBus);
      osc.start(t);
      osc.stop(t + 0.13);
    },
    playExhibitFocus: () => {
      if (!isAudible()) return;
      const now = performance.now();
      if (now - lastFocusAt < 260) return;
      lastFocusAt = now;
      const c = ensureInit();
      if (!c || !wetBus) return;
      const t = c.currentTime;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(329.63, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.026, t + 0.018);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
      osc.connect(g);
      g.connect(wetBus);
      osc.start(t);
      osc.stop(t + 0.36);
    },
    playOpen: () => {
      if (!isAudible()) return;
      const c = ensureInit();
      if (!c || !dryBus || !wetBus) return;
      const t = c.currentTime;
      [220, 329.63, 440].forEach((freq, idx) => {
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = 'sine';
        const start = t + idx * 0.045;
        osc.frequency.setValueAtTime(freq, start);
        g.gain.setValueAtTime(0.0001, start);
        g.gain.linearRampToValueAtTime(0.045, start + 0.016);
        g.gain.exponentialRampToValueAtTime(0.0001, start + 0.36);
        osc.connect(g);
        g.connect(dryBus!);
        g.connect(wetBus!);
        osc.start(start);
        osc.stop(start + 0.38);
      });
    },
    playClose: () => {
      if (!isAudible()) return;
      const c = ensureInit();
      if (!c || !wetBus) return;
      const t = c.currentTime;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(220, t);
      osc.frequency.exponentialRampToValueAtTime(110, t + 0.22);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.04, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
      osc.connect(g);
      g.connect(wetBus);
      osc.start(t);
      osc.stop(t + 0.27);
    },
    dispose: () => {
      disposed = true;
      if (chordTimer !== null) window.clearTimeout(chordTimer);
      if (melodyTimer !== null) window.clearTimeout(melodyTimer);
      padOscs.forEach((o) => {
        try { o.stop(); } catch {}
      });
      padOscs = [];
      try { master?.disconnect(); } catch {}
      master = null;
      dryBus = null;
      wetBus = null;
      padFilter = null;
      ctx = null;
    },
  };
}
