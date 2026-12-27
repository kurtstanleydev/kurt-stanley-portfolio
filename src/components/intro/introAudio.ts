export interface IntroAudioController {
  unlock: () => Promise<boolean>;
  isSuspended: () => boolean;
  stop: () => void;
}

/** Creates a short synthetic stereo studio hall impulse response for lush cinema reverb. */
function createHallImpulse(ctx: AudioContext, seconds = 2.1, decay = 2.6): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * seconds);
  const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      const env = Math.pow(1 - i / length, decay);
      data[i] = (Math.random() * 2 - 1) * env * 0.45;
    }
  }
  return impulse;
}

/** Creates a reusable 1-second white noise buffer for page-flip foley & percussive risers. */
function createNoiseBuffer(ctx: AudioContext): AudioBuffer {
  const length = ctx.sampleRate;
  const buf = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buf;
}

function schedulePageFlip(
  ctx: AudioContext,
  noiseBuf: AudioBuffer,
  dest: AudioNode,
  when: number,
  intensity: number
) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.setValueAtTime(2.4, when);
  filter.frequency.setValueAtTime(850, when);
  filter.frequency.exponentialRampToValueAtTime(2600, when + 0.085);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.exponentialRampToValueAtTime(0.11 * intensity, when + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.11);

  src.connect(filter).connect(gain).connect(dest);
  src.start(when);
  src.stop(when + 0.12);
}

function scheduleBoom(
  ctx: AudioContext,
  dest: AudioNode,
  when: number,
  startHz: number,
  endHz: number,
  duration: number,
  peakGain: number
) {
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(startHz, when);
  osc.frequency.exponentialRampToValueAtTime(endHz, when + duration * 0.7);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.exponentialRampToValueAtTime(peakGain, when + 0.025);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);

  osc.connect(gain).connect(dest);
  osc.start(when);
  osc.stop(when + duration + 0.05);
}

function scheduleBrassChord(
  ctx: AudioContext,
  dest: AudioNode,
  freqs: number[],
  startWhen: number,
  duration: number,
  peakGain: number,
  filterStartHz: number,
  filterPeakHz: number
) {
  const chordBus = ctx.createGain();
  chordBus.gain.setValueAtTime(0.0001, startWhen);
  chordBus.gain.linearRampToValueAtTime(peakGain, startWhen + duration * 0.35);
  chordBus.gain.setValueAtTime(peakGain * 0.92, startWhen + duration * 0.72);
  chordBus.gain.exponentialRampToValueAtTime(0.0001, startWhen + duration);

  const lpf = ctx.createBiquadFilter();
  lpf.type = 'lowpass';
  lpf.Q.setValueAtTime(1.6, startWhen);
  lpf.frequency.setValueAtTime(filterStartHz, startWhen);
  lpf.frequency.exponentialRampToValueAtTime(filterPeakHz, startWhen + duration * 0.55);
  lpf.frequency.exponentialRampToValueAtTime(Math.max(320, filterStartHz), startWhen + duration);

  lpf.connect(chordBus).connect(dest);

  for (const f of freqs) {
    for (const detune of [-7, 0, 7]) {
      const osc = ctx.createOscillator();
      osc.type = detune === 0 ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(f, startWhen);
      osc.detune.setValueAtTime(detune, startWhen);
      const voiceGain = ctx.createGain();
      voiceGain.gain.setValueAtTime(detune === 0 ? 0.42 : 0.24, startWhen);
      osc.connect(voiceGain).connect(lpf);
      osc.start(startWhen);
      osc.stop(startWhen + duration + 0.08);
    }
  }
}

function scheduleMetallicSweep(ctx: AudioContext, dest: AudioNode, when: number, duration: number) {
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(1174.66, when); // D6
  osc.frequency.exponentialRampToValueAtTime(2349.32, when + duration); // D7

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.exponentialRampToValueAtTime(0.075, when + duration * 0.45);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);

  const pan = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;
  if (pan) {
    pan.pan.setValueAtTime(-0.85, when);
    pan.pan.linearRampToValueAtTime(0.85, when + duration);
    osc.connect(gain).connect(pan).connect(dest);
  } else {
    osc.connect(gain).connect(dest);
  }

  osc.start(when);
  osc.stop(when + duration + 0.05);
}

/**
 * Procedural 11.2-second Marvel-inspired cinema score (page-flip foley, sub-bass risers,
 * heroic orchestral brass swells, taiko impacts, and stereo metallic shimmer).
 */
export function startIntroAudio(
  onAutoplayStateChange?: (blocked: boolean) => void
): IntroAudioController {
  if (typeof window === 'undefined') {
    return { unlock: async () => false, isSuspended: () => false, stop: () => {} };
  }

  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) {
    return { unlock: async () => false, isSuspended: () => false, stop: () => {} };
  }

  let ctx: AudioContext;
  try {
    ctx = new AudioCtx();
  } catch {
    return { unlock: async () => false, isSuspended: () => false, stop: () => {} };
  }

  let closed = false;
  let scheduled = false;
  const startedAtMs = performance.now();

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.68, ctx.currentTime);

  const comp = ctx.createDynamicsCompressor();
  comp.threshold.setValueAtTime(-14, ctx.currentTime);
  comp.ratio.setValueAtTime(4, ctx.currentTime);

  const isMobile =
    Math.min(window.innerWidth, window.innerHeight) < 640 ||
    Boolean(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  const reverb = ctx.createConvolver();
  reverb.buffer = createHallImpulse(ctx, isMobile ? 1.05 : 2.1, isMobile ? 3.2 : 2.6);
  const wetGain = ctx.createGain();
  wetGain.gain.setValueAtTime(0.36, ctx.currentTime);
  const dryGain = ctx.createGain();
  dryGain.gain.setValueAtTime(0.82, ctx.currentTime);

  dryGain.connect(comp);
  reverb.connect(wetGain).connect(comp);
  comp.connect(master).connect(ctx.destination);

  const sendBus = ctx.createGain();
  sendBus.connect(dryGain);
  sendBus.connect(reverb);

  const noiseBuf = createNoiseBuffer(ctx);

  const scheduleFromCurrentOffset = () => {
    if (scheduled || closed) return;
    scheduled = true;

    const elapsedSec = (performance.now() - startedAtMs) * 0.001;
    const t0 = ctx.currentTime - elapsedSec;

    const at = (sec: number): number | null => {
      const target = t0 + sec;
      return target >= ctx.currentTime - 0.04 ? Math.max(ctx.currentTime, target) : null;
    };

    // Act I: Accelerating 3D page-flip foley (0.15s - 2.65s)
    const flipTimes = [0.18, 0.52, 0.82, 1.08, 1.32, 1.54, 1.74, 1.92, 2.08, 2.23, 2.37, 2.50, 2.62];
    flipTimes.forEach((ft, idx) => {
      const w = at(ft);
      if (w !== null) {
        schedulePageFlip(ctx, noiseBuf, dryGain, w, 0.7 + (idx / flipTimes.length) * 0.5);
      }
    });

    // Act I -> II Sub-bass riser into the towering 3D letter canyon
    const riserStart = at(0.3);
    if (riserStart !== null) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(55, riserStart);
      osc.frequency.exponentialRampToValueAtTime(110, Math.max(riserStart + 0.1, t0 + 2.85));
      const lpf = ctx.createBiquadFilter();
      lpf.type = 'lowpass';
      lpf.frequency.setValueAtTime(120, riserStart);
      lpf.frequency.exponentialRampToValueAtTime(680, Math.max(riserStart + 0.1, t0 + 2.85));
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, riserStart);
      g.gain.exponentialRampToValueAtTime(0.22, Math.max(riserStart + 0.1, t0 + 2.75));
      g.gain.exponentialRampToValueAtTime(0.0001, Math.max(riserStart + 0.15, t0 + 2.95));
      osc.connect(lpf).connect(g).connect(sendBus);
      osc.start(riserStart);
      osc.stop(Math.max(riserStart + 0.2, t0 + 3.0));
    }

    // Act II: Dive impact + heroic brass swells + cinematic percussion
    const boom1 = at(2.8);
    if (boom1 !== null) scheduleBoom(ctx, sendBus, boom1, 105, 34, 1.15, 0.52);

    const chord1 = at(2.85);
    if (chord1 !== null) {
      // D minor heroic fanfare (D2, A2, D3, F3, A3)
      scheduleBrassChord(ctx, sendBus, [73.42, 110.0, 146.83, 174.61, 220.0], chord1, 1.95, 0.24, 340, 1650);
    }

    const chord2 = at(4.55);
    if (chord2 !== null) {
      // Bb major lift (Bb1, F2, Bb2, D3, F3)
      scheduleBrassChord(ctx, sendBus, [58.27, 87.31, 116.54, 146.83, 174.61], chord2, 1.75, 0.27, 420, 1950);
    }
    const pulse1 = at(4.55);
    if (pulse1 !== null) scheduleBoom(ctx, sendBus, pulse1, 90, 38, 0.75, 0.34);

    const chord3 = at(6.1);
    if (chord3 !== null) {
      // C major soaring crescendo (C2, G2, C3, E3, G3, C4)
      scheduleBrassChord(ctx, sendBus, [65.41, 98.0, 130.81, 164.81, 196.0, 261.63], chord3, 2.25, 0.31, 500, 2400);
    }
    const pulse2 = at(6.1);
    if (pulse2 !== null) scheduleBoom(ctx, sendBus, pulse2, 95, 36, 0.8, 0.38);

    // Act III: Iconic Lockup Impact + Triumphant D Major Resolution + Stereo Specular Shimmer
    const lockImpact = at(8.25);
    if (lockImpact !== null) {
      scheduleBoom(ctx, sendBus, lockImpact, 120, 32, 1.65, 0.62);
      scheduleBrassChord(ctx, sendBus, [73.42, 110.0, 146.83, 185.0, 220.0, 293.66], lockImpact, 2.65, 0.34, 620, 3100);
      scheduleMetallicSweep(ctx, sendBus, lockImpact + 0.15, 1.65);
    }

    // Act IV: Smooth fade-out before unmount
    const fadeStart = at(10.15);
    if (fadeStart !== null) {
      master.gain.setValueAtTime(0.68, fadeStart);
      master.gain.exponentialRampToValueAtTime(0.0001, Math.max(fadeStart + 0.1, t0 + 11.12));
    }
  };

  const unlock = async (): Promise<boolean> => {
    if (closed) return false;
    try {
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      if (ctx.state === 'running') {
        scheduleFromCurrentOffset();
        onAutoplayStateChange?.(false);
        return true;
      }
    } catch {
      // Still blocked by browser autoplay policy
    }
    onAutoplayStateChange?.(true);
    return false;
  };

  // Attempt immediate playback (succeeds when arriving from link/gesture or engaged domain)
  void unlock();

  return {
    unlock,
    isSuspended: () => !closed && ctx.state === 'suspended',
    stop: () => {
      if (closed) return;
      closed = true;
      void ctx.close().catch(() => {});
    },
  };
}
