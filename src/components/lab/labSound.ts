import { getSharedLabAudioContext } from './labAudioUnlock';
import {
  createNoiseBuffer,
  createStereoReverbBuffer,
  playChimeCue,
  playExitVaultCue,
  playIntroBeatCue,
  playIntroLockCue,
  playIntroReleaseCue,
  playIntroSuspenseSwellCue,
  playIntroWordCue,
  playRippleCue,
  playSweepCue,
  playTickCue,
  type LabAudioBuses,
} from './labSoundCues';

/**
 * Full-Range Web Audio Cinema Score & Living Nocturnal Atmosphere Engine for Studio Lab:
 * Calibrated for rich audible warmth on both headphones and laptop/phone speakers —
 * pairs a slow-burn darkroom thriller intro score (with per-word mechanical foley,
 * suspense breath riser, deadbolt lock, and vault release bloom) with a continuous
 * breathing studio air bed, evolving 3-chord Am9 nocturnal atmosphere, and scroll-reactive motion.
 */
export interface LabSoundEngine {
  isEnabled: () => boolean;
  setEnabled: (next: boolean) => void;
  setMutedTemporarily: (muted: boolean) => void;
  startIntroScore: () => void;
  playIntroBeat: (beatIndex: number) => void;
  playIntroWord: (beatIndex: number, wordIndex: number, dimmed: boolean) => void;
  playIntroSuspenseSwell: () => void;
  playIntroLock: () => void;
  playIntroRelease: () => void;
  startAmbient: () => void;
  stopAllContinuous: () => void;
  setScrollMood: (progress: number, velocity: number, overscroll?: number) => void;
  playTick: () => void;
  playRipple: () => void;
  playOpen: () => void;
  playClose: () => void;
  playExitVault: () => void;
  playChime: () => void;
  dispose: () => void;
}

const LAB_CHORDS: ReadonlyArray<readonly number[]> = [
  [110.0, 164.81, 220.0, 246.94, 329.63], // Am9 (audible warm mid-bass + lush upper voice)
  [87.31, 164.81, 220.0, 261.63, 329.63], // Fmaj9
  [98.0, 146.83, 220.0, 246.94, 392.0],   // G6add9
];

const AMBIENT_ECHO_NOTES = [329.63, 392.0, 440.0, 493.88, 523.25, 659.25] as const;

export function createLabSoundEngine(): LabSoundEngine {
  let enabled = false;
  let tempMuted = false;
  let buses: LabAudioBuses | null = null;
  let masterGain: GainNode | null = null;
  let lastTickAt = 0;

  let introNodes: {
    oscs: OscillatorNode[];
    airSource: AudioBufferSourceNode | null;
    filter: BiquadFilterNode;
    gain: GainNode;
  } | null = null;

  let ambientNodes: {
    oscs: OscillatorNode[];
    airSource: AudioBufferSourceNode | null;
    airFilter: BiquadFilterNode | null;
    airGain: GainNode | null;
    lfo: OscillatorNode;
    filter: BiquadFilterNode;
    gain: GainNode;
    chordIndex: number;
    chordTimer: number | null;
    chimeTimer: number | null;
  } | null = null;

  const isAudible = () => enabled && !tempMuted;

  const ensureBuses = (): LabAudioBuses | null => {
    if (typeof window === 'undefined') return null;
    if (!buses || buses.ctx.state === 'closed') {
      const ctx = getSharedLabAudioContext();
      if (!ctx) return null;

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-14, ctx.currentTime);
      compressor.knee.setValueAtTime(16, ctx.currentTime);
      compressor.ratio.setValueAtTime(3.5, ctx.currentTime);
      compressor.attack.setValueAtTime(0.01, ctx.currentTime);
      compressor.release.setValueAtTime(0.22, ctx.currentTime);

      masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(isAudible() ? 1.0 : 0.0001, ctx.currentTime);

      const dryBus = ctx.createGain();
      dryBus.gain.setValueAtTime(0.84, ctx.currentTime);

      const convolver = ctx.createConvolver();
      convolver.buffer = createStereoReverbBuffer(ctx, 2.8);
      const wetBus = ctx.createGain();
      wetBus.gain.setValueAtTime(0.48, ctx.currentTime);

      dryBus.connect(compressor);
      wetBus.connect(convolver);
      convolver.connect(compressor);
      compressor.connect(masterGain);
      masterGain.connect(ctx.destination);

      buses = {
        ctx,
        dryBus,
        wetBus,
        noiseBuffer: createNoiseBuffer(ctx, 2.0),
      };
    }

    if (buses.ctx.state === 'suspended' && isAudible()) {
      void buses.ctx.resume().catch(() => {});
    }
    return buses;
  };

  const syncMasterGain = (timeConstant = 0.14) => {
    if (!buses || !masterGain) return;
    const target = isAudible() ? 1.0 : 0.0001;
    masterGain.gain.setTargetAtTime(target, buses.ctx.currentTime, timeConstant);
  };

  const stopIntroDrone = (fadeSec = 0.55) => {
    if (!introNodes || !buses) return;
    const active = introNodes;
    introNodes = null;
    const now = buses.ctx.currentTime;
    try {
      active.gain.gain.cancelScheduledValues(now);
      active.gain.gain.setValueAtTime(Math.max(0.0001, active.gain.gain.value), now);
      active.gain.gain.exponentialRampToValueAtTime(0.0001, now + fadeSec);
      const stopAt = now + fadeSec + 0.06;
      active.oscs.forEach((o) => {
        try { o.stop(stopAt); } catch {}
      });
      try { active.airSource?.stop(stopAt); } catch {}
    } catch {}
  };

  const stopAmbientBed = (fadeSec = 0.45) => {
    if (!ambientNodes || !buses) return;
    const active = ambientNodes;
    ambientNodes = null;
    if (active.chimeTimer !== null) window.clearTimeout(active.chimeTimer);
    if (active.chordTimer !== null) window.clearTimeout(active.chordTimer);
    const now = buses.ctx.currentTime;
    try {
      active.gain.gain.cancelScheduledValues(now);
      active.gain.gain.setValueAtTime(Math.max(0.0001, active.gain.gain.value), now);
      active.gain.gain.exponentialRampToValueAtTime(0.0001, now + fadeSec);
      const stopAt = now + fadeSec + 0.06;
      active.oscs.forEach((o) => {
        try { o.stop(stopAt); } catch {}
      });
      try { active.airSource?.stop(stopAt); } catch {}
      try { active.lfo.stop(stopAt); } catch {}
    } catch {}
  };

  const startIntroScore = () => {
    if (!enabled) return;
    const b = ensureBuses();
    if (!b) return;
    stopIntroDrone(0.14);
    stopAmbientBed(0.14);

    const t = b.ctx.currentTime;
    const filter = b.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(190, t);
    filter.frequency.exponentialRampToValueAtTime(620, t + 7.2);
    filter.Q.setValueAtTime(2.6, t);

    const gain = b.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.19, t + 0.9);
    gain.gain.linearRampToValueAtTime(0.30, t + 6.9);

    // Rich mid-audible darkroom thriller tension drone (110Hz + detuned saw + haunting fifth)
    const specs: Array<{ type: OscillatorType; freq: number; amp: number }> = [
      { type: 'sine', freq: 55.0, amp: 0.52 },
      { type: 'triangle', freq: 110.0, amp: 0.44 },
      { type: 'sawtooth', freq: 110.65, amp: 0.22 },
      { type: 'sine', freq: 164.81, amp: 0.16 },
      { type: 'triangle', freq: 220.4, amp: 0.09 },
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

    // Subtle darkroom tension air rush building steadily across the 7.5s intro
    let airSource: AudioBufferSourceNode | null = null;
    if (b.noiseBuffer) {
      airSource = b.ctx.createBufferSource();
      airSource.buffer = b.noiseBuffer;
      airSource.loop = true;
      const airBp = b.ctx.createBiquadFilter();
      airBp.type = 'bandpass';
      airBp.frequency.setValueAtTime(320, t);
      airBp.frequency.exponentialRampToValueAtTime(980, t + 7.2);
      airBp.Q.setValueAtTime(1.1, t);
      const airG = b.ctx.createGain();
      airG.gain.setValueAtTime(0.14, t);
      airSource.connect(airBp);
      airBp.connect(airG);
      airG.connect(gain);
      airSource.start(t);
    }

    filter.connect(gain);
    gain.connect(b.dryBus);
    gain.connect(b.wetBus);
    introNodes = { oscs, airSource, filter, gain };
  };

  const scheduleAmbientChord = () => {
    if (!ambientNodes) return;
    ambientNodes.chordTimer = window.setTimeout(() => {
      if (!ambientNodes || !buses) return;
      ambientNodes.chordIndex = (ambientNodes.chordIndex + 1) % LAB_CHORDS.length;
      const chord = LAB_CHORDS[ambientNodes.chordIndex];
      const t = buses.ctx.currentTime;
      ambientNodes.oscs.forEach((osc, i) => {
        const hz = chord[i % chord.length];
        osc.frequency.setTargetAtTime(hz * (i === 1 ? 1.0025 : 1), t, 1.4);
      });
      scheduleAmbientChord();
    }, 8400);
  };

  const scheduleAmbientNote = () => {
    if (!ambientNodes) return;
    const delayMs = 2800 + Math.random() * 2800;
    ambientNodes.chimeTimer = window.setTimeout(() => {
      if (!ambientNodes) return;
      if (isAudible() && buses && !document.hidden) {
        const t = buses.ctx.currentTime;
        const freq = AMBIENT_ECHO_NOTES[Math.floor(Math.random() * AMBIENT_ECHO_NOTES.length)];
        const osc = buses.ctx.createOscillator();
        const overtone = buses.ctx.createOscillator();
        const g = buses.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        overtone.type = 'triangle';
        overtone.frequency.setValueAtTime(freq * 2, t);
        const og = buses.ctx.createGain();
        og.gain.setValueAtTime(0.14, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.044, t + 0.08);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 2.8);
        osc.connect(g);
        overtone.connect(og);
        og.connect(g);
        g.connect(buses.dryBus);
        g.connect(buses.wetBus);
        osc.start(t);
        overtone.start(t);
        osc.stop(t + 2.9);
        overtone.stop(t + 2.9);
      }
      scheduleAmbientNote();
    }, delayMs);
  };

  const startAmbient = () => {
    if (!enabled || ambientNodes) return;
    const b = ensureBuses();
    if (!b) return;
    const t = b.ctx.currentTime;

    // Warm audible lowpass filter (460Hz base so speakers & headphones feel real nocturnal warmth!)
    const filter = b.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(460, t);
    filter.Q.setValueAtTime(0.95, t);

    const lfo = b.ctx.createOscillator();
    const lfoGain = b.ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(0.12, t);
    lfoGain.gain.setValueAtTime(110, t);
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start(t);

    const gain = b.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.16, t + 1.6);

    const chord = LAB_CHORDS[0];
    const amps = [0.46, 0.34, 0.24, 0.16, 0.12];
    const types: OscillatorType[] = ['triangle', 'sine', 'triangle', 'sine', 'sine'];
    const oscs: OscillatorNode[] = chord.map((hz, i) => {
      const osc = b.ctx.createOscillator();
      const sub = b.ctx.createGain();
      osc.type = types[i];
      osc.frequency.setValueAtTime(hz, t);
      sub.gain.setValueAtTime(amps[i], t);
      osc.connect(sub);
      sub.connect(filter);
      osc.start(t);
      return osc;
    });

    // Breathing dark-studio room-tone air bed (gives Lab unmistakable atmospheric presence!)
    let airSource: AudioBufferSourceNode | null = null;
    let airFilter: BiquadFilterNode | null = null;
    let airGain: GainNode | null = null;
    if (b.noiseBuffer) {
      airSource = b.ctx.createBufferSource();
      airSource.buffer = b.noiseBuffer;
      airSource.loop = true;
      airFilter = b.ctx.createBiquadFilter();
      airFilter.type = 'bandpass';
      airFilter.frequency.setValueAtTime(420, t);
      airFilter.Q.setValueAtTime(0.85, t);
      airGain = b.ctx.createGain();
      airGain.gain.setValueAtTime(0.085, t);
      airSource.connect(airFilter);
      airFilter.connect(airGain);
      airGain.connect(gain);
      airSource.start(t);
    }

    filter.connect(gain);
    gain.connect(b.dryBus);
    gain.connect(b.wetBus);

    ambientNodes = {
      oscs,
      airSource,
      airFilter,
      airGain,
      lfo,
      filter,
      gain,
      chordIndex: 0,
      chordTimer: null,
      chimeTimer: null,
    };
    scheduleAmbientChord();
    scheduleAmbientNote();
  };

  return {
    isEnabled: () => enabled,
    setEnabled: (next: boolean) => {
      enabled = next;
      if (next) {
        ensureBuses();
        syncMasterGain(0.14);
        if (!introNodes && !ambientNodes) startAmbient();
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
        const targetHz = beatIndex === 0 ? 280 : beatIndex === 1 ? 460 : 680;
        introNodes.filter.frequency.setTargetAtTime(targetHz, b.ctx.currentTime, 0.35);
      }
    },
    playIntroWord: (beatIndex, wordIndex, dimmed) => {
      if (!isAudible()) return;
      const b = ensureBuses();
      if (b) playIntroWordCue(b, beatIndex, wordIndex, dimmed);
    },
    playIntroSuspenseSwell: () => {
      if (!isAudible()) return;
      const b = ensureBuses();
      if (b) playIntroSuspenseSwellCue(b);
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
      stopIntroDrone(0.85);
      if (isAudible()) playIntroReleaseCue(b);
    },
    startAmbient,
    stopAllContinuous: () => {
      stopIntroDrone(0.32);
      stopAmbientBed(0.35);
    },
    setScrollMood: (progress: number, velocity: number, overscroll = 0) => {
      if (!ambientNodes || !buses || !isAudible()) return;
      const chapterLift = progress > 0.72 ? (progress - 0.72) * 340 : progress * 190;
      const velAbs = Math.abs(velocity);
      const velLift = Math.min(velAbs * 360, 460);
      const chargeLift = overscroll * 920;
      const t = buses.ctx.currentTime;
      ambientNodes.filter.frequency.setTargetAtTime(
        420 + chapterLift + velLift + chargeLift,
        t,
        0.18
      );
      if (ambientNodes.airFilter && ambientNodes.airGain) {
        ambientNodes.airFilter.frequency.setTargetAtTime(
          420 + Math.min(velAbs * 520, 720) + overscroll * 850,
          t,
          0.16
        );
        ambientNodes.airGain.gain.setTargetAtTime(
          0.085 + Math.min(velAbs * 0.08, 0.14) + overscroll * 0.14,
          t,
          0.16
        );
      }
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
      if (b) playSweepCue(b, 140, 260, 0.065);
    },
    playClose: () => {
      if (!isAudible()) return;
      const b = ensureBuses();
      if (b) playSweepCue(b, 220, 110, 0.055);
    },
    playExitVault: () => {
      if (!isAudible()) return;
      const b = ensureBuses();
      if (b) playExitVaultCue(b);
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
