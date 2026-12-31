export interface LabAudioBuses {
  ctx: AudioContext;
  dryBus: GainNode;
  wetBus: GainNode;
  noiseBuffer: AudioBuffer | null;
}

export function createStereoReverbBuffer(ctx: AudioContext, durationSec = 2.8): AudioBuffer {
  const rate = ctx.sampleRate;
  const length = Math.floor(rate * durationSec);
  const buffer = ctx.createBuffer(2, length, rate);

  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < length; i++) {
      const progress = i / length;
      const env = Math.pow(1 - progress, 2.55);
      const white = Math.random() * 2 - 1;
      lp = lp * 0.72 + white * 0.28;
      data[i] = lp * env * 0.72;
    }
  }
  return buffer;
}

export function createNoiseBuffer(ctx: AudioContext, durationSec = 2.0): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * durationSec);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
  }
  return buffer;
}

/**
 * Cinema thriller beat impact: layered low-mid punch (audible on laptop & phone speakers!),
 * eerie bowed-glass thriller tension overtone, and a dark room-air pressure swell.
 */
export function playIntroBeatCue(buses: LabAudioBuses, beatIndex: number) {
  const { ctx, dryBus, wetBus, noiseBuffer } = buses;
  const t = ctx.currentTime;

  // 1. Punchy dual-harmonic cinema boom (110Hz + 165Hz audible body + sub drop)
  const sub = ctx.createOscillator();
  const body = ctx.createOscillator();
  const boomFilter = ctx.createBiquadFilter();
  const boomGain = ctx.createGain();

  sub.type = 'sine';
  body.type = 'triangle';
  const startHz = beatIndex === 0 ? 128 : beatIndex === 1 ? 142 : 158;
  sub.frequency.setValueAtTime(startHz, t);
  sub.frequency.exponentialRampToValueAtTime(48, t + 0.42);
  body.frequency.setValueAtTime(startHz * 1.5, t);
  body.frequency.exponentialRampToValueAtTime(72, t + 0.36);

  boomFilter.type = 'lowpass';
  boomFilter.frequency.setValueAtTime(460, t);
  boomFilter.frequency.exponentialRampToValueAtTime(160, t + 0.45);

  boomGain.gain.setValueAtTime(0.0001, t);
  boomGain.gain.linearRampToValueAtTime(0.28 + beatIndex * 0.04, t + 0.014);
  boomGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.62);

  sub.connect(boomFilter);
  body.connect(boomFilter);
  boomFilter.connect(boomGain);
  boomGain.connect(dryBus);
  boomGain.connect(wetBus);
  sub.start(t);
  body.start(t);
  sub.stop(t + 0.66);
  body.stop(t + 0.66);

  // 2. Soft darkroom air-burst behind the beat
  if (noiseBuffer) {
    const nSrc = ctx.createBufferSource();
    nSrc.buffer = noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(340 + beatIndex * 140, t);
    bp.Q.setValueAtTime(1.4, t);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.0001, t);
    ng.gain.linearRampToValueAtTime(0.075, t + 0.04);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.52);
    nSrc.connect(bp);
    bp.connect(ng);
    ng.connect(wetBus);
    nSrc.start(t, Math.random() * 0.4, 0.58);
  }

  // 3. Eerie bowed-glass thriller harmonic (builds semitone tension E5 -> F5 -> B4/E5)
  const notes =
    beatIndex === 0 ? [329.63, 493.88] : beatIndex === 1 ? [349.23, 523.25] : [246.94, 493.88];
  notes.forEach((hz, i) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = i === 0 ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(hz, t + 0.04);
    osc.frequency.linearRampToValueAtTime(hz * 1.006, t + 1.5);
    g.gain.setValueAtTime(0.0001, t + 0.04);
    g.gain.linearRampToValueAtTime(i === 0 ? 0.055 : 0.036, t + 0.24);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.65);
    osc.connect(g);
    g.connect(wetBus);
    osc.start(t + 0.04);
    osc.stop(t + 1.7);
  });
}

/** Crisp tactile dark-cinema shutter/typewriter micro-click synced to each rising word */
export function playIntroWordCue(
  buses: LabAudioBuses,
  beatIndex: number,
  wordIndex: number,
  dimmed: boolean
) {
  const { ctx, dryBus, wetBus, noiseBuffer } = buses;
  const t = ctx.currentTime;
  const strength = dimmed ? 0.58 : 1.0;

  // Delicate mechanical film-gate click
  const click = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  click.type = 'triangle';
  const baseHz = 1280 + beatIndex * 180 + (wordIndex % 3) * 90;
  click.frequency.setValueAtTime(baseHz, t);
  click.frequency.exponentialRampToValueAtTime(320, t + 0.026);
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(1450, t);
  filter.Q.setValueAtTime(2.0, t);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(0.058 * strength, t + 0.003);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.032);
  click.connect(filter);
  filter.connect(gain);
  gain.connect(dryBus);
  gain.connect(wetBus);
  click.start(t);
  click.stop(t + 0.038);

  // Tiny whisper breath on bright accent words
  if (!dimmed && noiseBuffer) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(2100, t);
    hp.Q.setValueAtTime(1.8, t);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.0001, t);
    ng.gain.linearRampToValueAtTime(0.034, t + 0.01);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
    src.connect(hp);
    hp.connect(ng);
    ng.connect(wetBus);
    src.start(t, Math.random() * 0.5, 0.11);
  }
}

/** Reverse-envelope vacuum breath riser during the 760ms suspense pause after "But..." */
export function playIntroSuspenseSwellCue(buses: LabAudioBuses) {
  const { ctx, dryBus, wetBus, noiseBuffer } = buses;
  const t = ctx.currentTime;
  const dur = 0.54;

  if (noiseBuffer) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(260, t);
    bp.frequency.exponentialRampToValueAtTime(1950, t + dur);
    bp.Q.setValueAtTime(2.4, t);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.14, t + dur - 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.04);

    src.connect(bp);
    bp.connect(g);
    g.connect(dryBus);
    g.connect(wetBus);
    src.start(t, 0.1, dur + 0.08);
  }

  const riser = ctx.createOscillator();
  const rg = ctx.createGain();
  riser.type = 'sine';
  riser.frequency.setValueAtTime(196, t);
  riser.frequency.exponentialRampToValueAtTime(329.63, t + dur);
  rg.gain.setValueAtTime(0.0001, t);
  rg.gain.exponentialRampToValueAtTime(0.075, t + dur - 0.02);
  rg.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.05);
  riser.connect(rg);
  rg.connect(wetBus);
  riser.start(t);
  riser.stop(t + dur + 0.06);
}

/** Heavy mechanical vault deadbolt clack + warm resonant confirmation on "here you go." */
export function playIntroLockCue(buses: LabAudioBuses) {
  const { ctx, dryBus, wetBus, noiseBuffer } = buses;
  const t = ctx.currentTime;

  // Dual mechanical tumbler clack
  [0, 0.062].forEach((offset, i) => {
    const click = ctx.createOscillator();
    const clickFilter = ctx.createBiquadFilter();
    const clickGain = ctx.createGain();
    click.type = 'triangle';
    click.frequency.setValueAtTime(i === 0 ? 1850 : 2420, t + offset);
    click.frequency.exponentialRampToValueAtTime(280, t + offset + 0.042);
    clickFilter.type = 'bandpass';
    clickFilter.frequency.setValueAtTime(1650, t + offset);
    clickFilter.Q.setValueAtTime(2.2, t + offset);
    clickGain.gain.setValueAtTime(0.0001, t + offset);
    clickGain.gain.linearRampToValueAtTime(i === 0 ? 0.12 : 0.15, t + offset + 0.004);
    clickGain.gain.exponentialRampToValueAtTime(0.0001, t + offset + 0.06);
    click.connect(clickFilter);
    clickFilter.connect(clickGain);
    clickGain.connect(dryBus);
    clickGain.connect(wetBus);
    click.start(t + offset);
    click.stop(t + offset + 0.07);
  });

  if (noiseBuffer) {
    const bolt = ctx.createBufferSource();
    bolt.buffer = noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(920, t);
    bp.Q.setValueAtTime(1.6, t);
    const bg = ctx.createGain();
    bg.gain.setValueAtTime(0.0001, t);
    bg.gain.linearRampToValueAtTime(0.11, t + 0.008);
    bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
    bolt.connect(bp);
    bp.connect(bg);
    bg.connect(dryBus);
    bg.connect(wetBus);
    bolt.start(t, 0.2, 0.14);
  }

  [220.0, 329.63, 440.0].forEach((freq) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t + 0.02);
    g.gain.setValueAtTime(0.0001, t + 0.02);
    g.gain.linearRampToValueAtTime(0.048, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.05);
    osc.connect(g);
    g.connect(wetBus);
    osc.start(t + 0.02);
    osc.stop(t + 1.1);
  });
}

/** Vault seam ignition flash + cinema sub-drop + pressurized shutter slide + warm Am9 unveil bloom */
export function playIntroReleaseCue(buses: LabAudioBuses) {
  const { ctx, dryBus, wetBus, noiseBuffer } = buses;
  const t = ctx.currentTime;

  // 1. Electric seam-ignition flash crackle at t + 0.04
  if (noiseBuffer) {
    const spark = ctx.createBufferSource();
    spark.buffer = noiseBuffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(2600, t + 0.03);
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.0001, t + 0.03);
    sg.gain.linearRampToValueAtTime(0.085, t + 0.06);
    sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
    spark.connect(hp);
    hp.connect(sg);
    sg.connect(dryBus);
    sg.connect(wetBus);
    spark.start(t + 0.03, 0.3, 0.28);
  }

  // 2. Massive layered cinema sub-drop (with 140Hz audible punch body!)
  const sub = ctx.createOscillator();
  const punch = ctx.createOscillator();
  const subGain = ctx.createGain();
  sub.type = 'sine';
  punch.type = 'triangle';
  sub.frequency.setValueAtTime(132, t + 0.08);
  sub.frequency.exponentialRampToValueAtTime(38, t + 1.05);
  punch.frequency.setValueAtTime(220, t + 0.08);
  punch.frequency.exponentialRampToValueAtTime(76, t + 0.55);

  const punchGain = ctx.createGain();
  punchGain.gain.setValueAtTime(0.45, t + 0.08);
  subGain.gain.setValueAtTime(0.0001, t + 0.08);
  subGain.gain.linearRampToValueAtTime(0.36, t + 0.13);
  subGain.gain.exponentialRampToValueAtTime(0.0001, t + 1.75);

  sub.connect(subGain);
  punch.connect(punchGain);
  punchGain.connect(subGain);
  subGain.connect(dryBus);
  subGain.connect(wetBus);
  sub.start(t + 0.08);
  punch.start(t + 0.08);
  sub.stop(t + 1.8);
  punch.stop(t + 0.65);

  // 3. Stereo pressurized hydraulic shutter whoosh
  if (noiseBuffer) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(280, t + 0.09);
    bp.frequency.exponentialRampToValueAtTime(1850, t + 0.44);
    bp.frequency.exponentialRampToValueAtTime(240, t + 1.25);
    bp.Q.setValueAtTime(1.3, t + 0.09);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, t + 0.09);
    nGain.gain.linearRampToValueAtTime(0.18, t + 0.34);
    nGain.gain.exponentialRampToValueAtTime(0.0001, t + 1.3);

    src.connect(bp);
    bp.connect(nGain);
    nGain.connect(dryBus);
    nGain.connect(wetBus);
    src.start(t + 0.09);
    src.stop(t + 1.35);
  }

  // 4. Lush wide-stereo Am9 unveil chord welcoming Studio Lab
  const chord = [110.0, 164.81, 220.0, 246.94, 329.63, 493.88];
  chord.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = i < 3 ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(freq, t + 0.16);
    g.gain.setValueAtTime(0.0001, t + 0.16);
    g.gain.linearRampToValueAtTime(i < 2 ? 0.068 : 0.044, t + 0.52 + i * 0.045);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 3.1);
    osc.connect(g);
    g.connect(dryBus);
    g.connect(wetBus);
    osc.start(t + 0.16);
    osc.stop(t + 3.15);
  });
}

export function playTickCue(buses: LabAudioBuses) {
  const { ctx, dryBus, wetBus } = buses;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(1680, t);
  osc.frequency.exponentialRampToValueAtTime(520, t + 0.024);
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(1750, t);
  filter.Q.setValueAtTime(2.0, t);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(0.056, t + 0.003);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
  osc.connect(filter);
  filter.connect(gain);
  gain.connect(dryBus);
  gain.connect(wetBus);
  osc.start(t);
  osc.stop(t + 0.035);
}

export function playRippleCue(buses: LabAudioBuses) {
  const { ctx, dryBus, wetBus } = buses;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const overtone = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  overtone.type = 'triangle';
  osc.frequency.setValueAtTime(235, t);
  osc.frequency.exponentialRampToValueAtTime(92, t + 0.28);
  overtone.frequency.setValueAtTime(470, t);
  overtone.frequency.exponentialRampToValueAtTime(220, t + 0.24);
  const og = ctx.createGain();
  og.gain.setValueAtTime(0.32, t);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(0.11, t + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
  osc.connect(gain);
  overtone.connect(og);
  og.connect(gain);
  gain.connect(dryBus);
  gain.connect(wetBus);
  osc.start(t);
  overtone.start(t);
  osc.stop(t + 0.36);
  overtone.stop(t + 0.32);
}

export function playExitVaultCue(buses: LabAudioBuses) {
  const { ctx, dryBus, wetBus, noiseBuffer } = buses;
  const t = ctx.currentTime;

  // Heavy obsidian shutter hydraulic seal + low pitch-down lock
  const sub = ctx.createOscillator();
  const g = ctx.createGain();
  sub.type = 'triangle';
  sub.frequency.setValueAtTime(164, t);
  sub.frequency.exponentialRampToValueAtTime(48, t + 0.42);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(0.18, t + 0.025);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.54);
  sub.connect(g);
  g.connect(dryBus);
  g.connect(wetBus);
  sub.start(t);
  sub.stop(t + 0.58);

  if (noiseBuffer) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1150, t);
    bp.frequency.exponentialRampToValueAtTime(220, t + 0.44);
    bp.Q.setValueAtTime(1.5, t);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.0001, t);
    ng.gain.linearRampToValueAtTime(0.12, t + 0.06);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.48);
    src.connect(bp);
    bp.connect(ng);
    ng.connect(dryBus);
    ng.connect(wetBus);
    src.start(t, 0.15, 0.52);
  }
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
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(startHz, t);
  osc.frequency.exponentialRampToValueAtTime(endHz, t + 0.2);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(peakGain * 1.45, t + 0.018);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
  osc.connect(gain);
  gain.connect(dryBus);
  gain.connect(wetBus);
  osc.start(t);
  osc.stop(t + 0.28);
}

export function playChimeCue(buses: LabAudioBuses) {
  const { ctx, dryBus, wetBus } = buses;
  const t = ctx.currentTime;
  [523.25, 659.25, 783.99].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const start = t + i * 0.05;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(0.062, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.44);
    osc.connect(gain);
    gain.connect(dryBus);
    gain.connect(wetBus);
    osc.start(start);
    osc.stop(start + 0.48);
  });
}
