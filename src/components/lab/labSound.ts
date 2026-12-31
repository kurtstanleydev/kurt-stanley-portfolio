import { getSharedLabAudioContext } from './labAudioUnlock';
import {
  createNoiseBuffer,
  createStereoReverbBuffer,
  playChimeCue,
  playIntroBeatCue,
  playIntroLockCue,
  playIntroReleaseCue,
  playRippleCue,
  playSweepCue,
  playTickCue,
  type LabAudioBuses,
} from './labSoundCues';

/**
 * Zero-asset Web Audio Cinema Score & Scroll-Reactive Ambient Engine for Studio Lab.
 * Combines synthetic stereo hall convolution reverb, a slow-burn darkroom thriller
 * intro score, a vault-shutter unveil bloom, a gentle A-minor-9 ambient pad with
 * sparse crystalline echoes, and tactile UI micro-SFX.
 */
export interface LabSoundEngine {
  isEnabled: () => boolean;
  setEnabled: (next: boolean) => void;
  setMutedTemporarily: (muted: boolean) => void;
  startIntroScore: () => void;
  playIntroBeat: (beatIndex: number) => void;
  playIntroLock: () => void;
  playIntroRelease: () => void;
  startAmbient: () => void;
  stopAllContinuous: () => void;
  setScrollMood: (progress: number, velocity: number, overscroll?: number) => void;
  playTick: () => void;
  playRipple: () => void;
  playOpen: () => void;
  playClose: () => void;
  playChime: () => void;
  dispose: () => void;
}

const AMBIENT_NOTES_HZ = [220.0, 246.94, 261.63, 329.63, 392.0, 493.88, 523.25] as const;

export function createLabSoundEngine(): LabSoundEngine {
  let enabled = false;
  let tempMuted = false;
  let buses: LabAudioBuses | null = null;
  let masterGain: GainNode | null = null;
  let lastTickAt = 0;

  let introNodes: {
    oscs: OscillatorNode[];
    filter: BiquadFilterNode;
    gain: GainNode;
  } | null = null;

  let ambientNodes: {
    oscs: OscillatorNode[];
    lfo: OscillatorNode;
    filter: BiquadFilterNode;
    gain: GainNode;
    chimeTimer: number | null;
  } | null = null;

  const isAudible = () => enabled && !tempMuted;

  const ensureBuses = (): LabAudioBuses | null => {
    if (typeof window === 'undefined') return null;
    if (!buses || buses.ctx.state === 'closed') {
      const ctx = getSharedLabAudioContext();
      if (!ctx) return null;

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-16, ctx.currentTime);
      compressor.knee.setValueAtTime(18, ctx.currentTime);
      compressor.ratio.setValueAtTime(4, ctx.currentTime);
      compressor.attack.setValueAtTime(0.012, ctx.currentTime);
      compressor.release.setValueAtTime(0.22, ctx.currentTime);

      masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(isAudible() ? 0.9 : 0.0001, ctx.currentTime);

      const dryBus = ctx.createGain();
      dryBus.gain.setValueAtTime(0.86, ctx.currentTime);

      const convolver = ctx.createConvolver();
      convolver.buffer = createStereoReverbBuffer(ctx, 2.7);
      const wetBus = ctx.createGain();
      wetBus.gain.setValueAtTime(0.36, ctx.currentTime);

      dryBus.connect(compressor);
      wetBus.connect(convolver);
      convolver.connect(compressor);
      compressor.connect(masterGain);
      masterGain.connect(ctx.destination);

      buses = {
        ctx,
        dryBus,
        wetBus,
        noiseBuffer: createNoiseBuffer(ctx, 1.6),
      };
    }

    if (buses.ctx.state === 'suspended' && isAudible()) {
      void buses.ctx.resume().catch(() => {});
    }
    return buses;
  };

  const syncMasterGain = (timeConstant = 0.14) => {
    if (!buses || !masterGain) return;
    const target = isAudible() ? 0.9 : 0.0001;
    masterGain.gain.setTargetAtTime(target, buses.ctx.currentTime, timeConstant);
  };

  const stopIntroDrone = (fadeSec = 0.6) => {
    if (!introNodes || !buses) return;
    const active = introNodes;
    introNodes = null;
    const now = buses.ctx.currentTime;
    try {
      active.gain.gain.cancelScheduledValues(now);
      active.gain.gain.setValueAtTime(Math.max(0.0001, active.gain.gain.value), now);
      active.gain.gain.exponentialRampToValueAtTime(0.0001, now + fadeSec);
      const stopAt = now + fadeSec + 0.05;
      active.oscs.forEach((o) => {
        try { o.stop(stopAt); } catch {}
      });
    } catch {}
  };

  const stopAmbientBed = (fadeSec = 0.45) => {
    if (!ambientNodes || !buses) return;
    const active = ambientNodes;
    ambientNodes = null;
    if (active.chimeTimer !== null) {
      window.clearTimeout(active.chimeTimer);
    }
    const now = buses.ctx.currentTime;
    try {
      active.gain.gain.cancelScheduledValues(now);
      active.gain.gain.setValueAtTime(Math.max(0.0001, active.gain.gain.value), now);
      active.gain.gain.exponentialRampToValueAtTime(0.0001, now + fadeSec);
      const stopAt = now + fadeSec + 0.06;
      active.oscs.forEach((o) => {
        try { o.stop(stopAt); } catch {}
      });
      try { active.lfo.stop(stopAt); } catch {}
    } catch {}
  };

  const startIntroScore = () => {
    if (!enabled) return;
    const b = ensureBuses();
    if (!b) return;
    stopIntroDrone(0.15);
    stopAmbientBed(0.15);

    const t = b.ctx.currentTime;
    const filter = b.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(88, t);
    filter.frequency.exponentialRampToValueAtTime(290, t + 7.2);
    filter.Q.setValueAtTime(2.4, t);

    const gain = b.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.16, t + 1.4);
    gain.gain.linearRampToValueAtTime(0.24, t + 6.8);

    const specs: Array<{ type: OscillatorType; freq: number; amp: number }> = [
      { type: 'sine', freq: 55.0, amp: 0.75 },
      { type: 'triangle', freq: 55.38, amp: 0.32 },
      { type: 'sawtooth', freq: 110.0, amp: 0.14 },
      { type: 'sine', freq: 164.81, amp: 0.07 },
    ];

    const oscs: OscillatorNode[] = [];
    for (const s of specs) {
      const osc = b.ctx.createOscillator();
      const sub = b.ctx.createGain();
      osc.type = s.type;
      osc.frequency.setValueAtTime(s.freq, t);
      sub.gain.setValueAtTime(s.amp, t);
      osc.connect(sub);
      sub.connect(filter);
      osc.start(t);
      oscs.push(osc);
    }

    filter.connect(gain);
    gain.connect(b.dryBus);
    gain.connect(b.wetBus);
    introNodes = { oscs, filter, gain };
  };

  const scheduleAmbientNote = () => {
    if (!ambientNodes) return;
    const delayMs = 3600 + Math.random() * 3400;
    ambientNodes.chimeTimer = window.setTimeout(() => {
      if (!ambientNodes) return;
      if (isAudible() && buses && !document.hidden) {
        const t = buses.ctx.currentTime;
        const freq = AMBIENT_NOTES_HZ[Math.floor(Math.random() * AMBIENT_NOTES_HZ.length)];
        const osc = buses.ctx.createOscillator();
        const g = buses.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.022, t + 0.18);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 2.4);
        osc.connect(g);
        g.connect(buses.wetBus);
        osc.start(t);
        osc.stop(t + 2.5);
      }
      scheduleAmbientNote();
    }, delayMs);
  };

  const startAmbient = () => {
    if (!enabled || ambientNodes) return;
    const b = ensureBuses();
    if (!b) return;
    const t = b.ctx.currentTime;

    const filter = b.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(240, t);
    filter.Q.setValueAtTime(0.9, t);

    const lfo = b.ctx.createOscillator();
    const lfoGain = b.ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(0.11, t);
    lfoGain.gain.setValueAtTime(55, t);
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start(t);

    const gain = b.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.085, t + 1.8);

    const padVoices: Array<{ type: OscillatorType; freq: number; amp: number }> = [
      { type: 'sine', freq: 55.0, amp: 0.52 },
      { type: 'triangle', freq: 110.22, amp: 0.24 },
      { type: 'sine', freq: 164.81, amp: 0.18 },
      { type: 'sine', freq: 246.94, amp: 0.09 },
      { type: 'sine', freq: 261.2, amp: 0.08 },
    ];

    const oscs: OscillatorNode[] = [];
    for (const v of padVoices) {
      const osc = b.ctx.createOscillator();
      const sub = b.ctx.createGain();
      osc.type = v.type;
      osc.frequency.setValueAtTime(v.freq, t);
      sub.gain.setValueAtTime(v.amp, t);
      osc.connect(sub);
      sub.connect(filter);
      osc.start(t);
      oscs.push(osc);
    }

    filter.connect(gain);
    gain.connect(b.dryBus);
    gain.connect(b.wetBus);

    ambientNodes = { oscs, lfo, filter, gain, chimeTimer: null };
    scheduleAmbientNote();
  };

  return {
    isEnabled: () => enabled,
    setEnabled: (next: boolean) => {
      enabled = next;
      if (next) {
        ensureBuses();
        syncMasterGain(0.14);
        if (!introNodes && !ambientNodes) {
          startAmbient();
        }
      } else {
        syncMasterGain(0.08);
      }
    },
    setMutedTemporarily: (muted: boolean) => {
      tempMuted = muted;
      syncMasterGain(0.12);
    },
    startIntroScore,
    playIntroBeat: (beatIndex: number) => {
      if (!isAudible()) return;
      const b = ensureBuses();
      if (!b) return;
      playIntroBeatCue(b, beatIndex);
      if (introNodes) {
        const targetHz = beatIndex === 0 ? 140 : beatIndex === 1 ? 235 : 320;
        introNodes.filter.frequency.setTargetAtTime(targetHz, b.ctx.currentTime, 0.45);
      }
    },
    playIntroLock: () => {
      if (!isAudible()) return;
      const b = ensureBuses();
      if (b) playIntroLockCue(b);
    },
    playIntroRelease: () => {
      if (!enabled) return;
      const b = ensureBuses();
      if (!b) return;
      stopIntroDrone(0.9);
      if (isAudible()) playIntroReleaseCue(b);
    },
    startAmbient,
    stopAllContinuous: () => {
      stopIntroDrone(0.32);
      stopAmbientBed(0.35);
    },
    setScrollMood: (progress: number, velocity: number, overscroll = 0) => {
      if (!ambientNodes || !buses || !isAudible()) return;
      const chapterLift = progress > 0.72 ? (progress - 0.72) * 280 : progress * 110;
      const velLift = Math.min(Math.abs(velocity) * 220, 260);
      const chargeLift = overscroll * 640;
      ambientNodes.filter.frequency.setTargetAtTime(
        210 + chapterLift + velLift + chargeLift,
        buses.ctx.currentTime,
        0.22
      );
    },
    playTick: () => {
      if (!isAudible()) return;
      const nowMs = performance.now();
      if (nowMs - lastTickAt < 45) return;
      lastTickAt = nowMs;
      const b = ensureBuses();
      if (b) playTickCue(b);
    },
    playRipple: () => {
      if (!isAudible()) return;
      const b = ensureBuses();
      if (b) playRippleCue(b);
    },
    playOpen: () => {
      if (!isAudible()) return;
      const b = ensureBuses();
      if (b) playSweepCue(b, 92, 164, 0.05);
    },
    playClose: () => {
      if (!isAudible()) return;
      const b = ensureBuses();
      if (b) playSweepCue(b, 148, 72, 0.044);
    },
    playChime: () => {
      if (!isAudible()) return;
      const b = ensureBuses();
      if (b) playChimeCue(b);
    },
    dispose: () => {
      enabled = false;
      stopIntroDrone(0.05);
      stopAmbientBed(0.05);
      buses = null;
      masterGain = null;
    },
  };
}
