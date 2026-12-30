import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDownRight, Sparkles, Volume2 } from 'lucide-react';
import type { PortfolioData, ProjectItem } from '../../data/portfolio';

interface LabKineticHeroProps {
  profile: PortfolioData['profile'];
  projects: ProjectItem[];
  onInspectProject: (project: ProjectItem) => void;
  onJumpSection: (id: string) => void;
}

interface CharPhysics {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  scale: number;
  vscale: number;
  hot: number;
}

const SYNTH_NOTES = [
  { key: 'K', label: 'D4', freq: 293.66, color: '#3CFF9E' },
  { key: 'S', label: 'F#4', freq: 369.99, color: '#4D7CFF' },
  { key: 'T', label: 'A4', freq: 440.0, color: '#FF5C1A' },
  { key: '!', label: 'D5', freq: 587.33, color: '#F4F6FB' },
] as const;

const HOT_COLORS = ['#3CFF9E', '#FF5C1A', '#4D7CFF'];

export function LabKineticHero({
  profile,
  projects,
  onInspectProject,
  onJumpSection,
}: LabKineticHeroProps) {
  const [firstWord, ...rest] = profile.name.trim().toUpperCase().split(/\s+/);
  const secondWord = rest.join(' ') || 'STANLEY';
  const lines = [firstWord.split(''), secondWord.split('')];
  const totalChars = lines[0].length + lines[1].length;

  const charRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const physRef = useRef<CharPhysics[]>(
    Array.from({ length: totalChars }, () => ({
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      rot: 0,
      vrot: 0,
      scale: 1,
      vscale: 0,
      hot: 0,
    }))
  );

  const audioCtxRef = useRef<AudioContext | null>(null);
  const [activeNote, setActiveNote] = useState<string | null>(null);
  const [orbTilts, setOrbTilts] = useState<Record<string, { rx: number; ry: number }>>({});

  // Continuous 60fps Hooke's-law spring solver for every individual letter of KURT STANLEY
  useEffect(() => {
    let rafId = 0;
    const step = () => {
      const list = physRef.current;
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        // Elastic spring back to rest (0, 0, rot=0, scale=1)
        p.vx = (p.vx - p.x * 0.14) * 0.78;
        p.vy = (p.vy - p.y * 0.14) * 0.78;
        p.vrot = (p.vrot - p.rot * 0.12) * 0.78;
        p.vscale = (p.vscale + (1 - p.scale) * 0.18) * 0.76;

        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vrot;
        p.scale += p.vscale;
        p.hot *= 0.94;

        const el = charRefs.current[i];
        if (el) {
          el.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) rotate(${p.rot.toFixed(1)}deg) scale(${p.scale.toFixed(3)})`;
          if (p.hot > 0.12) {
            const c = HOT_COLORS[i % HOT_COLORS.length];
            el.style.color = c;
            el.style.textShadow = `0 0 28px ${c}80`;
          } else {
            el.style.color = '';
            el.style.textShadow = '';
          }
        }
      }
      rafId = window.requestAnimationFrame(step);
    };
    rafId = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(rafId);
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, []);

  const impulseChar = useCallback((idx: number, vx: number, vy: number) => {
    const p = physRef.current[idx];
    if (!p) return;
    p.vx += vx;
    p.vy += vy;
    p.vrot += (Math.random() - 0.5) * 14;
    p.vscale += 0.14;
    p.hot = 1;
  }, []);

  const scatterAllLetters = useCallback(() => {
    physRef.current.forEach((_, i) => {
      impulseChar(i, (Math.random() - 0.5) * 28, -12 - Math.random() * 18);
    });
  }, [impulseChar]);

  const playSynthPad = useCallback(
    (note: (typeof SYNTH_NOTES)[number], idx: number) => {
      setActiveNote(note.key);
      window.setTimeout(() => setActiveNote((cur) => (cur === note.key ? null : cur)), 280);
      // Bounce a few hero letters in rhythm with the note!
      for (let i = idx; i < totalChars; i += 4) {
        impulseChar(i, (Math.random() - 0.5) * 10, -14);
      }

      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
        const ctx = audioCtxRef.current;
        if (ctx.state === 'suspended') void ctx.resume();

        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const sub = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        osc.type = 'triangle';
        sub.type = 'sine';
        osc.frequency.setValueAtTime(note.freq, now);
        sub.frequency.setValueAtTime(note.freq * 0.5, now);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(2400, now);
        filter.frequency.exponentialRampToValueAtTime(480, now + 0.42);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(0.22, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.46);

        osc.connect(filter);
        sub.connect(filter);
        filter.connect(gain).connect(ctx.destination);
        osc.start(now);
        sub.start(now);
        osc.stop(now + 0.5);
        sub.stop(now + 0.5);
      } catch {
        // Ignore restricted audio environments
      }
    },
    [impulseChar, totalChars]
  );

  const floatingBuilds = projects.filter((p) => p.featured !== false && Boolean(p.imageUrl)).slice(0, 3);

  return (
    <section id="lab-hero" className="relative flex min-h-[calc(100dvh-4.5rem)] flex-col justify-between px-4 pt-6 pb-12 sm:px-8 sm:pt-10">
      <div className="mx-auto flex w-full max-w-[1380px] flex-1 flex-col justify-center">
        {/* Top Kinetic Status Strip */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2.5 rounded-full border border-[#3CFF9E]/30 bg-[#3CFF9E]/10 px-3.5 py-1 font-mono text-xs text-[#3CFF9E]">
            <span className="h-2 w-2 animate-pulse rounded-full bg-[#3CFF9E]" />
            <span>{profile.availabilityLabel}</span>
          </div>

          <button
            type="button"
            onClick={scatterAllLetters}
            className="lab-glass inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[#F4F6FB] transition-colors hover:border-[#FF5C1A] hover:text-[#FF5C1A]"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>BOUNCE TYPE</span>
          </button>
        </div>

        {/* Asymmetric Kinetic Stage: Spring-Physics Wordmark + Orbiting 3D Build Portals */}
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <p className="mb-3 font-mono text-xs uppercase tracking-[0.2em] text-[#4D7CFF]">
              // BRUSH THE LETTERS · CLICK ANYWHERE TO RIPPLE THE FIELD
            </p>

            <h1 className="font-sans font-semibold leading-[0.88] tracking-[-0.055em] text-[#F4F6FB]">
              {lines.map((chars, lineIdx) => {
                const baseOffset = lineIdx === 0 ? 0 : lines[0].length;
                return (
                  <span
                    key={lineIdx}
                    className={`block whitespace-nowrap ${
                      lineIdx === 0
                        ? 'text-[clamp(3.6rem,12.5vw,9.5rem)]'
                        : 'mt-1 text-[clamp(3.2rem,11vw,8.5rem)] text-[#F4F6FB]/90'
                    }`}
                  >
                    {chars.map((ch, ci) => {
                      const idx = baseOffset + ci;
                      return (
                        <span
                          key={idx}
                          ref={(el) => {
                            charRefs.current[idx] = el;
                          }}
                          onPointerEnter={(e) =>
                            impulseChar(
                              idx,
                              Math.max(-18, Math.min(18, e.movementX * 1.1 || (Math.random() - 0.5) * 14)),
                              Math.max(-18, Math.min(18, e.movementY * 1.1 || -11))
                            )
                          }
                          onPointerDown={() => impulseChar(idx, (Math.random() - 0.5) * 20, -18)}
                          className="lab-spring-char"
                        >
                          {ch}
                        </span>
                      );
                    })}
                  </span>
                );
              })}
            </h1>

            <p className="mt-6 max-w-xl text-sm leading-relaxed text-[#D4DEF5]/75 sm:text-base">
              {profile.intro} Move your pointer to bend the magnetic field, spin the 3D project carousel, or fling the physics stack below.
            </p>

            {/* Interactive Controls + Playable Web Audio Micro-Synth */}
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onJumpSection('lab-work')}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#3CFF9E] px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#060811] transition-transform hover:scale-[1.03] active:scale-[0.97]"
              >
                <span>ENTER 3D ORBIT ({projects.length})</span>
                <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
              </button>

              <div className="lab-glass inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5">
                <Volume2 className="ml-1 h-3.5 w-3.5 text-[#4D7CFF]" aria-hidden="true" />
                {SYNTH_NOTES.map((note, ni) => {
                  const lit = activeNote === note.key;
                  return (
                    <button
                      key={note.key}
                      type="button"
                      onClick={() => playSynthPad(note, ni)}
                      title={`Play synth note ${note.label}`}
                      style={{
                        borderColor: lit ? note.color : undefined,
                        backgroundColor: lit ? `${note.color}33` : undefined,
                        color: lit ? note.color : undefined,
                      }}
                      className="h-8 w-8 rounded-full border border-white/15 font-mono text-xs font-semibold text-[#F4F6FB] transition-transform hover:scale-110 active:scale-95"
                    >
                      {note.key}
                    </button>
                  );
                })}
                <div className="ml-1 mr-1.5 flex h-5 items-end gap-0.5" aria-hidden="true">
                  {[0.7, 1.1, 0.85, 1.25].map((dur, bi) => (
                    <span
                      key={bi}
                      style={{ '--bar-dur': `${dur}s`, '--bar-delay': `${bi * 0.14}s` } as React.CSSProperties}
                      className={`lab-wave-bar w-0.5 rounded-full ${activeNote ? 'bg-[#3CFF9E]' : 'bg-[#4D7CFF]/60'}`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Right 4 Columns: Levitating 3D-Tilting Holographic Build Portals */}
          <div className="relative flex flex-col gap-4 lg:col-span-4">
            {floatingBuilds.map((proj, idx) => {
              const tilt = orbTilts[proj.id] ?? { rx: 0, ry: 0 };
              const offsets = ['lg:translate-x-0', 'lg:translate-x-7', 'lg:-translate-x-4'];
              return (
                <button
                  key={proj.id}
                  type="button"
                  onClick={() => onInspectProject(proj)}
                  onPointerMove={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const nx = (e.clientX - rect.left) / rect.width - 0.5;
                    const ny = (e.clientY - rect.top) / rect.height - 0.5;
                    setOrbTilts((prev) => ({ ...prev, [proj.id]: { rx: -ny * 16, ry: nx * 18 } }));
                  }}
                  onPointerLeave={() =>
                    setOrbTilts((prev) => ({ ...prev, [proj.id]: { rx: 0, ry: 0 } }))
                  }
                  style={
                    {
                      '--bob-dur': `${4.2 + idx * 0.8}s`,
                      '--bob-delay': `${idx * 0.4}s`,
                      '--bob-r': `${idx === 1 ? 1.5 : -1.2}deg`,
                    } as React.CSSProperties
                  }
                  className={`lab-bob group block w-full text-left ${offsets[idx]}`}
                >
                  <div
                    style={{
                      transform: `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
                      transition: 'transform 140ms ease-out',
                    }}
                    className="lab-glass flex items-center gap-3.5 rounded-2xl p-2.5 hover:border-[#3CFF9E]/55"
                  >
                    <div className="h-16 w-24 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-[#060811]">
                      {proj.imageUrl && (
                        <img
                          src={proj.imageUrl}
                          alt={proj.title}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110"
                        />
                      )}
                    </div>
                    <div className="min-w-0 flex-1 pr-2">
                      <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#3CFF9E]">
                        ORBIT {proj.index} · {proj.category}
                      </span>
                      <p className="truncate text-sm font-medium text-[#F4F6FB]">
                        {proj.title.split('—')[0]?.trim()}
                      </p>
                      <p className="truncate font-mono text-[11px] text-[#D4DEF5]/60">
                        {proj.stack.slice(0, 3).join(' · ')}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
