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
 * Full-Range Nocturnal Museum Acoustic Atmosphere & Music Engine (zero external assets):
 * - Cavernous dark-hall room-tone air bed with subtle movement-reactive breeze
 * - Evolving 4-chord ambient cinema music (Am9 -> Fmaj9 -> Dm9 -> Em7) tuned for rich
 *   audible warmth on laptop, phone, and studio headphone playback
 * - Delicate 2-3 note felt-piano/glass motif phrases blooming in 3.0s stereo hall reverb
 * - Reverberant honed-basalt footsteps, glass hover sparkles, and exhibit focus chimes
 */
const CHORD_PROGRESSION: ReadonlyArray<readonly number[]> = [
  [110.0, 164.81, 220.0, 246.94, 329.63], // Am9
  [87.31, 164.81, 220.0, 261.63, 329.63], // Fmaj9
  [110.0, 146.83, 174.61, 261.63, 329.63], // Dm9
  [82.41, 123.47, 164.81, 246.94, 293.66], // Em7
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
  let airFilter: BiquadFilterNode | null = null;
  let airGain: GainNode | null = null;
  let airSource: AudioBufferSourceNode | null = null;
  let padOscs: OscillatorNode[] = [];
  let chordTimer: number | null = null;
  let melodyTimer: number | null = null;

  const isAudible = () => enabled && !tempMuted;

  const syncMaster = (tc = 0.16) => {
    if (ctx && master) {
      master.gain.setTargetAtTime(isAudible() ? 0.92 : 0.0001, ctx.currentTime, tc);
    }
  };

  const triggerPianoNote = (freq: number, startTime: number, velocity = 1) => {
    if (!ctx || !dryBus || !wetBus) return;
    const osc = ctx.createOscillator();
    const harmonic = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);
    harmonic.type = 'triangle';
    harmonic.frequency.setValueAtTime(freq * 2.0, startTime);

    const hGain = ctx.createGain();
    hGain.gain.setValueAtTime(0.18, startTime);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2100, startTime);
    filter.frequency.exponentialRampToValueAtTime(420, startTime + 2.8);

    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(0.058 * velocity, startTime + 0.032);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + 3.1);

    osc.connect(filter);
    harmonic.connect(hGain);
    hGain.connect(filter);
    filter.connect(env);
    env.connect(dryBus);
    env.connect(wetBus);

    osc.start(startTime);
    harmonic.start(startTime);
    osc.stop(startTime + 3.2);
    harmonic.stop(startTime + 3.2);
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
          osc.frequency.setTargetAtTime(hz * (i === 1 ? 1.0025 : 1.0), t, 1.35);
        });
      }
      scheduleChordStep();
    }, 7600);
  };

  const scheduleMelodyPhrase = () => {
    if (disposed) return;
    const delayMs = 2400 + Math.random() * 2600;
    melodyTimer = window.setTimeout(() => {
      if (disposed) return;
      if (isAudible() && ctx && !document.hidden) {
        const pool = MELODY_POOLS[chordIdx];
        const t = ctx.currentTime;
        // 2-note gentle museum motif phrase (sounds composed & atmospheric, never random)
        const idx1 = Math.floor(Math.random() * pool.length);
        const idx2 = (idx1 + (Math.random() > 0.5 ? 1 : 2)) % pool.length;
        triggerPianoNote(pool[idx1], t, 1.0);
        if (Math.random() > 0.3) {
          triggerPianoNote(pool[idx2], t + 0.62 + Math.random() * 0.25, 0.72);
        }
      }
      scheduleMelodyPhrase();
    }, delayMs);
  };

  const ensureInit = (): AudioContext | null => {
    if (disposed || typeof window === 'undefined') return null;
    if (!ctx || ctx.state === 'closed') {
      ctx = getSharedLabAudioContext();
      if (!ctx) return null;
      const t = ctx.currentTime;

      const comp = ctx.createDynamicsCompressor();
      comp.threshold.setValueAtTime(-14, t);
      comp.knee.setValueAtTime(16, t);
      comp.ratio.setValueAtTime(3.5, t);

      master = ctx.createGain();
      master.gain.setValueAtTime(isAudible() ? 0.92 : 0.0001, t);

      dryBus = ctx.createGain();
      dryBus.gain.setValueAtTime(0.76, t);

      const convolver = ctx.createConvolver();
      convolver.buffer = createStereoReverbBuffer(ctx, 3.0);
      wetBus = ctx.createGain();
      wetBus.gain.setValueAtTime(0.56, t);

      dryBus.connect(comp);
      wetBus.connect(convolver);
      convolver.connect(comp);
      comp.connect(master);
      master.connect(ctx.destination);

      noiseBuf = createNoiseBuffer(ctx, 2.0);

      // 1. Evolving nocturnal museum chord pad (warm mid-audible range 480-950Hz)
      padFilter = ctx.createBiquadFilter();
      padFilter.type = 'lowpass';
      padFilter.frequency.setValueAtTime(490, t);
      padFilter.Q.setValueAtTime(1.0, t);

      const padGain = ctx.createGain();
      padGain.gain.setValueAtTime(0.0001, t);
      padGain.gain.linearRampToValueAtTime(0.165, t + 1.5);

      padFilter.connect(padGain);
      padGain.connect(dryBus);
      padGain.connect(wetBus);

      const initialChord = CHORD_PROGRESSION[0];
      const amps = [0.46, 0.34, 0.24, 0.16, 0.12];
      const types: OscillatorType[] = ['triangle', 'sine', 'triangle', 'sine', 'sine'];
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

      // 2. Cavernous architectural museum room-tone air bed
      airSource = ctx.createBufferSource();
      airSource.buffer = noiseBuf;
      airSource.loop = true;
      airFilter = ctx.createBiquadFilter();
      airFilter.type = 'bandpass';
      airFilter.frequency.setValueAtTime(380, t);
      airFilter.Q.setValueAtTime(0.8, t);
      airGain = ctx.createGain();
      airGain.gain.setValueAtTime(0.0001, t);
      airGain.gain.linearRampToValueAtTime(0.028, t + 1.4);
      airSource.connect(airFilter);
      airFilter.connect(airGain);
      airGain.connect(dryBus);
      airGain.connect(wetBus);
      airSource.start(t);

      // Opening welcoming bell chord as you step into the dark hall
      if (isAudible()) {
        triggerPianoNote(329.63, t + 0.18, 0.85);
        triggerPianoNote(493.88, t + 0.56, 0.7);
      }

      scheduleChordStep();
      scheduleMelodyPhrase();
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
      const t = ctx.currentTime;
      const clamped = Math.min(1, speedNorm);
      padFilter.frequency.setTargetAtTime(490 + clamped * 440, t, 0.2);
      if (airFilter && airGain) {
        airFilter.frequency.setTargetAtTime(380 + clamped * 540, t, 0.18);
        airGain.gain.setTargetAtTime(0.028 + clamped * 0.036, t, 0.18);
      }
    },
    playFootstep: (speedNorm) => {
      if (!isAudible()) return;
      const c = ensureInit();
      if (!c || !dryBus || !wetBus || !noiseBuf) return;
      const t = c.currentTime;
      const intensity = 0.55 + Math.min(1, speedNorm) * 0.45;

      // Clear honed-stone heel-toe tap with realistic cathedral hall reverb tail
      const thud = c.createOscillator();
      const thudG = c.createGain();
      thud.type = 'triangle';
      const basePitch = 135 + Math.random() * 34;
      thud.frequency.setValueAtTime(basePitch, t);
      thud.frequency.exponentialRampToValueAtTime(52, t + 0.075);
      thudG.gain.setValueAtTime(0.0001, t);
      thudG.gain.linearRampToValueAtTime(0.088 * intensity, t + 0.005);
      thudG.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
      thud.connect(thudG);
      thudG.connect(dryBus);
      thudG.connect(wetBus);
      thud.start(t);
      thud.stop(t + 0.1);

      const scuff = c.createBufferSource();
      scuff.buffer = noiseBuf;
      const bp = c.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1450 + Math.random() * 450, t);
      bp.Q.setValueAtTime(2.0, t);
      const sg = c.createGain();
      sg.gain.setValueAtTime(0.0001, t);
      sg.gain.linearRampToValueAtTime(0.055 * intensity, t + 0.004);
      sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
      scuff.connect(bp);
      bp.connect(sg);
      sg.connect(dryBus);
      sg.connect(wetBus);
      scuff.start(t, Math.random() * 0.8, 0.07);
    },
    playHoverShimmer: () => {
      if (!isAudible()) return;
      const now = performance.now();
      if (now - lastHoverAt < 110) return;
      lastHoverAt = now;
      const c = ensureInit();
      if (!c || !dryBus || !wetBus) return;
      const t = c.currentTime;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1046.5, t);
      osc.frequency.exponentialRampToValueAtTime(783.99, t + 0.09);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.032, t + 0.007);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
      osc.connect(g);
      g.connect(dryBus);
      g.connect(wetBus);
      osc.start(t);
      osc.stop(t + 0.15);
    },
    playExhibitFocus: () => {
      if (!isAudible()) return;
      const now = performance.now();
      if (now - lastFocusAt < 280) return;
      lastFocusAt = now;
      const c = ensureInit();
      if (!c || !wetBus) return;
      triggerPianoNote(MELODY_POOLS[chordIdx][0], c.currentTime, 0.52);
    },
    playOpen: () => {
      if (!isAudible()) return;
      const c = ensureInit();
      if (!c) return;
      const t = c.currentTime;
      triggerPianoNote(220, t, 0.85);
      triggerPianoNote(329.63, t + 0.055, 0.78);
      triggerPianoNote(493.88, t + 0.11, 0.65);
    },
    playClose: () => {
      if (!isAudible()) return;
      const c = ensureInit();
      if (!c || !wetBus) return;
      const t = c.currentTime;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(246.94, t);
      osc.frequency.exponentialRampToValueAtTime(110, t + 0.24);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.06, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
      osc.connect(g);
      g.connect(wetBus);
      osc.start(t);
      osc.stop(t + 0.3);
    },
    dispose: () => {
      disposed = true;
      if (chordTimer !== null) window.clearTimeout(chordTimer);
      if (melodyTimer !== null) window.clearTimeout(melodyTimer);
      padOscs.forEach((o) => {
        try { o.stop(); } catch {}
      });
      try { airSource?.stop(); } catch {}
      padOscs = [];
      try { master?.disconnect(); } catch {}
      master = null;
      dryBus = null;
      wetBus = null;
      padFilter = null;
      airFilter = null;
      airGain = null;
      airSource = null;
      ctx = null;
    },
  };
}
