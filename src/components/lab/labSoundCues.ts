export interface LabAudioBuses {
  ctx: AudioContext;
  dryBus: GainNode;
  wetBus: GainNode;
  noiseBuffer: AudioBuffer | null;
}

export function createStereoReverbBuffer(ctx: AudioContext, durationSec = 2.6): AudioBuffer {
  const rate = ctx.sampleRate;
  const length = Math.floor(rate * durationSec);
  const buffer = ctx.createBuffer(2, length, rate);

  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < length; i++) {
      const progress = i / length;
      const env = Math.pow(1 - progress, 2.75);
      // Warm low-pass filtered noise tail so the hall feels dark & obsidian
      const white = Math.random() * 2 - 1;
      lp = lp * 0.78 + white * 0.22;
      data[i] = lp * env * 0.6;
    }
  }
  return buffer;
}

export function createNoiseBuffer(ctx: AudioContext, durationSec = 1.6): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * durationSec);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

export function playIntroBeatCue(buses: LabAudioBuses, beatIndex: number) {
  const { ctx, dryBus, wetBus } = buses;
  const t = ctx.currentTime;

  // Deep muffled darkroom sub-thump
  const thump = ctx.createOscillator();
  const thumpGain = ctx.createGain();
  thump.type = 'sine';
  const startHz = beatIndex === 0 ? 84 : beatIndex === 1 ? 94 : 106;
  thump.frequency.setValueAtTime(startHz, t);
  thump.frequency.exponentialRampToValueAtTime(36, t + 0.34);

  thumpGain.gain.setValueAtTime(0.0001, t);
  thumpGain.gain.linearRampToValueAtTime(0.22 + beatIndex * 0.03, t + 0.015);
  thumpGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.48);

  thump.connect(thumpGain);
  thumpGain.connect(dryBus);
  thumpGain.connect(wetBus);
  thump.start(t);
  thump.stop(t + 0.52);

  // Distant eerie obsidian harmonic overtone floating into hall reverb
  const shimmerFreq = beatIndex === 0 ? 329.63 : beatIndex === 1 ? 349.23 : 246.94;
  const tone = ctx.createOscillator();
  const toneGain = ctx.createGain();
  tone.type = 'sine';
  tone.frequency.setValueAtTime(shimmerFreq, t + 0.04);

  toneGain.gain.setValueAtTime(0.0001, t + 0.04);
  toneGain.gain.linearRampToValueAtTime(0.038, t + 0.16);
  toneGain.gain.exponentialRampToValueAtTime(0.0001, t + 1.45);

  tone.connect(toneGain);
  toneGain.connect(wetBus);
  tone.start(t + 0.04);
  tone.stop(t + 1.5);
}

export function playIntroLockCue(buses: LabAudioBuses) {
  const { ctx, dryBus, wetBus } = buses;
  const t = ctx.currentTime;

  // Crisp mechanical vault-tumbler click + resonant confirmation harmonic
  const click = ctx.createOscillator();
  const clickFilter = ctx.createBiquadFilter();
  const clickGain = ctx.createGain();
  click.type = 'triangle';
  click.frequency.setValueAtTime(1920, t);
  click.frequency.exponentialRampToValueAtTime(340, t + 0.036);
  clickFilter.type = 'bandpass';
  clickFilter.frequency.setValueAtTime(1600, t);
  clickFilter.Q.setValueAtTime(2.6, t);
  clickGain.gain.setValueAtTime(0.0001, t);
  clickGain.gain.linearRampToValueAtTime(0.085, t + 0.004);
  clickGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
  click.connect(clickFilter);
  clickFilter.connect(clickGain);
  clickGain.connect(dryBus);
  clickGain.connect(wetBus);
  click.start(t);
  click.stop(t + 0.06);

  [220.0, 329.63].forEach((freq) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.032, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
    osc.connect(g);
    g.connect(wetBus);
    osc.start(t);
    osc.stop(t + 0.95);
  });
}

export function playIntroReleaseCue(buses: LabAudioBuses) {
  const { ctx, dryBus, wetBus, noiseBuffer } = buses;
  const t = ctx.currentTime;

  // 1. Cinema sub-impact bloom right as the vault seam splits open
  const sub = ctx.createOscillator();
  const subGain = ctx.createGain();
  sub.type = 'sine';
  sub.frequency.setValueAtTime(118, t + 0.08);
  sub.frequency.exponentialRampToValueAtTime(34, t + 0.95);
  subGain.gain.setValueAtTime(0.0001, t + 0.08);
  subGain.gain.linearRampToValueAtTime(0.32, t + 0.13);
  subGain.gain.exponentialRampToValueAtTime(0.0001, t + 1.55);
  sub.connect(subGain);
  subGain.connect(dryBus);
  subGain.connect(wetBus);
  sub.start(t + 0.08);
  sub.stop(t + 1.6);

  // 2. Filtered pneumatic shutter whoosh
  if (noiseBuffer) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(240, t + 0.08);
    bp.frequency.exponentialRampToValueAtTime(1450, t + 0.42);
    bp.frequency.exponentialRampToValueAtTime(190, t + 1.15);
    bp.Q.setValueAtTime(1.6, t + 0.08);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, t + 0.08);
    nGain.gain.linearRampToValueAtTime(0.11, t + 0.34);
    nGain.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);

    src.connect(bp);
    bp.connect(nGain);
    nGain.connect(dryBus);
    nGain.connect(wetBus);
    src.start(t + 0.08);
    src.stop(t + 1.25);
  }

  // 3. Lush warm A-minor-9 harmonic bloom welcoming the 3D monolith
  const chord = [110.0, 164.81, 246.94, 261.63, 392.0];
  chord.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = i < 2 ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(freq, t + 0.16);

    g.gain.setValueAtTime(0.0001, t + 0.16);
    g.gain.linearRampToValueAtTime(i < 2 ? 0.045 : 0.028, t + 0.52 + i * 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 2.8);

    osc.connect(g);
    g.connect(wetBus);
    osc.start(t + 0.16);
    osc.stop(t + 2.85);
  });
}

export function playTickCue(buses: LabAudioBuses) {
  const { ctx, dryBus } = buses;
  const t = ctx.currentTime;

  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(1650, t);
  osc.frequency.exponentialRampToValueAtTime(520, t + 0.022);

  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(1800, t);
  filter.Q.setValueAtTime(2.2, t);

  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(0.036, t + 0.003);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.026);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(dryBus);

  osc.start(t);
  osc.stop(t + 0.03);
}

export function playRippleCue(buses: LabAudioBuses) {
  const { ctx, dryBus, wetBus } = buses;
  const t = ctx.currentTime;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(210, t);
  osc.frequency.exponentialRampToValueAtTime(82, t + 0.22);

  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(0.075, t + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);

  osc.connect(gain);
  gain.connect(dryBus);
  gain.connect(wetBus);

  osc.start(t);
  osc.stop(t + 0.28);
}

export function playSweepCue(
  buses: LabAudioBuses,
  startHz: number,
  endHz: number,
  peakGain: number
) {
  const { ctx, dryBus, wetBus } = buses;
  const t = ctx.currentTime;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(startHz, t);
  osc.frequency.exponentialRampToValueAtTime(endHz, t + 0.18);

  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(peakGain, t + 0.018);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);

  osc.connect(gain);
  gain.connect(dryBus);
  gain.connect(wetBus);

  osc.start(t);
  osc.stop(t + 0.24);
}

export function playChimeCue(buses: LabAudioBuses) {
  const { ctx, dryBus, wetBus } = buses;
  const t = ctx.currentTime;

  [523.25, 783.99].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const start = t + i * 0.055;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(0.044, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.36);

    osc.connect(gain);
    gain.connect(dryBus);
    gain.connect(wetBus);

    osc.start(start);
    osc.stop(start + 0.4);
  });
}
