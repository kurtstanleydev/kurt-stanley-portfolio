import { useEffect, useRef } from 'react';
import type { V3ScrollState } from './V3Scene3D';

export interface V3ManifestoProps {
  scrollStateRef: React.RefObject<V3ScrollState>;
  onJumpBeat?: (fraction: number) => void;
  onTickSound?: () => void;
}

const BEATS = [
  {
    index: '01',
    short: 'Systems',
    kicker: 'Systems Rigor',
    headline: 'Engineered from the database out.',
    sub: 'Multi-tenant Laravel & Next.js platforms, PostgreSQL RLS invariants, and atomic real-time state.',
  },
  {
    index: '02',
    short: 'WebGL',
    kicker: 'Tactile WebGL',
    headline: 'Interfaces that feel physically alive.',
    sub: 'GPU fluid simulations, clearcoat PBR physics, and liquid-shader canvases calibrated for 60 FPS.',
  },
  {
    index: '03',
    short: 'Speed',
    kicker: 'Native Speed',
    headline: 'Crafted without compromises.',
    sub: 'Rust & Tauri v2 browsers, multi-agent Electron workstations, and zero-bloat web software.',
  },
] as const;

/**
 * Act II — Pinned Darkroom Philosophy with directional horizontal kinetic sweep,
 * depth scaling, tracking compression, and 3 distinct 3D sculpture formations
 * (Twin Pillars -> Z-Depth Tunnel Flight -> Dual Horizon Wave Ribbons).
 */
export function V3Manifesto({
  scrollStateRef,
  onJumpBeat,
  onTickSound,
}: V3ManifestoProps) {
  const slideRefs = useRef<Array<HTMLDivElement | null>>([]);
  const headlineRefs = useRef<Array<HTMLHeadingElement | null>>([]);
  const wordRefs = useRef<Array<Array<HTMLSpanElement | null>>>([[], [], []]);
  const dotRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const pillIndicatorRef = useRef<HTMLSpanElement>(null);
  const giantNumRef = useRef<HTMLDivElement>(null);
  const watermarkRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLSpanElement>(null);
  const counterRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      slideRefs.current.forEach((el, i) => {
        if (!el) return;
        el.style.opacity = i === 0 ? '1' : '0';
        el.style.transform = 'none';
      });
      return;
    }

    let rafId = 0;
    let lastP = -1;
    let lastActiveIdx = -1;
    const lastTracking = [-99, -99, -99];
    const lastFilter = ['', '', ''];

    const tick = () => {
      if (!document.hidden) {
        const state = scrollStateRef.current;
        const p = Math.max(0, Math.min(1, state?.manifestoProgress ?? 0));
        if (Math.abs(p - lastP) > 0.0001) {
          lastP = p;

          if (progressBarRef.current) {
            progressBarRef.current.style.transform = `scaleX(${p.toFixed(4)})`;
          }
          if (watermarkRef.current) {
            watermarkRef.current.style.transform = `translate3d(${((0.5 - p) * 34).toFixed(2)}%, 0, 0)`;
          }

          const count = BEATS.length;
          const activeIdx = Math.min(count - 1, Math.floor(p * count));
          if (activeIdx !== lastActiveIdx) {
            lastActiveIdx = activeIdx;
            if (counterRef.current) {
              counterRef.current.textContent = `${String(activeIdx + 1).padStart(2, '0')} / 0${count}`;
            }
            if (giantNumRef.current) {
              giantNumRef.current.textContent = BEATS[activeIdx].index;
            }
            if (pillIndicatorRef.current) {
              pillIndicatorRef.current.style.transform = `translate3d(${activeIdx * 100}%, 0, 0)`;
            }
            for (let i = 0; i < count; i++) {
              const dot = dotRefs.current[i];
              if (dot) dot.style.opacity = i === activeIdx ? '1' : '0.45';
            }
          }

          for (let i = 0; i < count; i++) {
            const el = slideRefs.current[i];
            const hl = headlineRefs.current[i];
            if (!el) continue;

            const start = i / count;
            const end = (i + 1) / count;
            const local = (p - start) / (end - start);

            let opacity = 0;
            let xPx = 0;
            let scale = 1;
            let blurPx = 0;
            let trackOffset = 0;

            if (i === 0 && local < 0.82) {
              opacity = 1;
              const drift = Math.max(0, local) * 0.5;
              xPx = -drift * 18;
              scale = 1 + drift * 0.025;
            } else if (i === count - 1 && local > 0.16) {
              opacity = 1;
              const drift = (1 - Math.min(1, local)) * 0.5;
              xPx = drift * 18;
              scale = 1 - drift * 0.02;
            } else if (local >= -0.02 && local <= 1.02) {
              const fadeIn = Math.min(1, Math.max(0, (local - 0.02) / 0.15));
              const fadeOut = Math.min(1, Math.max(0, (0.98 - local) / 0.15));
              opacity = Math.min(fadeIn, fadeOut);
              if (local < 0.18) {
                xPx = (1 - fadeIn) * 68;
                scale = 0.93 + fadeIn * 0.07;
                blurPx = (1 - fadeIn) * 4.5;
                trackOffset = (1 - fadeIn) * 0.06;
              } else if (local > 0.82) {
                xPx = -(1 - fadeOut) * 68;
                scale = 1 + (1 - fadeOut) * 0.07;
                blurPx = (1 - fadeOut) * 4.5;
                trackOffset = (1 - fadeOut) * 0.04;
              } else {
                const mid = (local - 0.5) * 2;
                xPx = -mid * 14;
                scale = 1 + mid * 0.015;
              }
            } else {
              opacity = 0;
              xPx = local < 0 ? 68 : -68;
              scale = local < 0 ? 0.93 : 1.07;
            }

            el.style.opacity = opacity.toFixed(3);
            el.style.transform = `translate3d(${xPx.toFixed(1)}px, 0, 0) scale(${scale.toFixed(4)})`;
            const nextFilter = blurPx > 0.2 ? `blur(${blurPx.toFixed(1)}px)` : 'none';
            if (nextFilter !== lastFilter[i]) {
              lastFilter[i] = nextFilter;
              el.style.filter = nextFilter;
            }
            el.style.pointerEvents = opacity > 0.5 ? 'auto' : 'none';
            if (hl && Math.abs(trackOffset - lastTracking[i]) > 0.0004) {
              lastTracking[i] = trackOffset;
              hl.style.letterSpacing = `${(-0.05 + trackOffset).toFixed(4)}em`;
            }

            // Scroll-scrubbed word-by-word cinema luminance reveal
            const words = wordRefs.current[i];
            if (words && words.length > 0 && opacity > 0.05) {
              const scrub = Math.max(0, Math.min(1, (local + 0.18) / 0.72));
              for (let w = 0; w < words.length; w++) {
                const span = words[w];
                if (!span) continue;
                const threshold = w / Math.max(1, words.length);
                const lit = Math.max(0, Math.min(1, (scrub - threshold * 0.58) / 0.34));
                span.style.opacity = (0.34 + lit * 0.66).toFixed(3);
              }
            }
          }
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [scrollStateRef]);

  return (
    <section
      id="v3-philosophy"
      data-v3-chapter="philosophy"
      className="relative h-[245svh]"
    >
      <div
        className="sticky top-0 flex h-[100svh] flex-col justify-between overflow-hidden px-5 pt-20 sm:px-10 sm:pt-28 sm:pb-12 lg:px-14"
        style={{ paddingBottom: 'calc(24px + env(safe-area-inset-bottom, 0px))' }}
      >
        {/* Whisper-subtle optical obsidian reading cushion preserving AAA contrast over orbiting 3D rings */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10"
          style={{
            background:
              'radial-gradient(ellipse 76% 42% at 50% 50%, rgba(5, 5, 8, 0.74) 0%, rgba(5, 5, 8, 0.24) 58%, transparent 100%)',
          }}
        />

        {/* Giant Architectural Chapter Numeral Watermark */}
        <div
          ref={giantNumRef}
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 -z-10 -translate-x-1/2 -translate-y-1/2 font-mono text-[clamp(9rem,42vw,24rem)] leading-none font-bold tracking-[-0.08em] text-white/[0.028] tabular-nums select-none"
        >
          01
        </div>

        <div
          ref={watermarkRef}
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 -z-10 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap font-bold tracking-[-0.06em] text-[clamp(5rem,18vw,17rem)] text-white/[0.02] select-none will-change-transform"
        >
          BEYOND LIMITS · BEYOND LIMITS
        </div>

        <div className="mx-auto flex w-full max-w-[96rem] items-center justify-between font-mono text-[0.625rem] uppercase tracking-[0.2em] text-[var(--v3-muted)] sm:text-[0.6875rem]">
          <span>
            <span className="text-[#FF4D1C]">01</span> — Philosophy
          </span>
          <span ref={counterRef} className="tabular-nums text-[var(--v3-ink)]">
            01 / 03
          </span>
        </div>

        <div className="relative mx-auto flex w-full max-w-[68rem] flex-1 items-center justify-center">
          {BEATS.map((item, idx) => (
            <div
              key={item.index}
              ref={(el) => {
                slideRefs.current[idx] = el;
              }}
              className="absolute inset-0 flex flex-col items-center justify-center px-1 text-center will-change-transform"
              style={{ opacity: idx === 0 ? 1 : 0 }}
            >
              <p className="mb-3.5 font-mono text-[10px] uppercase tracking-[0.24em] text-[#FF4D1C] sm:mb-4 sm:text-[11px]">
                {item.index} / {item.kicker}
              </p>
              <h2
                ref={(el) => {
                  headlineRefs.current[idx] = el;
                }}
                className="max-w-[13ch] text-[clamp(2.3rem,8.8vw,6.1rem)] leading-[0.94] font-semibold tracking-[-0.05em] text-[var(--v3-ink)] sm:max-w-[14ch]"
              >
                {item.headline.split(' ').map((word, wIdx, arr) => (
                  <span key={`${item.index}-${wIdx}`}>
                    <span
                      ref={(el) => {
                        if (!wordRefs.current[idx]) wordRefs.current[idx] = [];
                        wordRefs.current[idx][wIdx] = el;
                      }}
                      className="inline-block transition-opacity duration-100"
                    >
                      {word}
                    </span>
                    {wIdx < arr.length - 1 ? ' ' : ''}
                  </span>
                ))}
              </h2>
              <p className="mt-5 max-w-[38ch] text-sm leading-relaxed text-[#C8C4BC] sm:mt-6 sm:max-w-[44ch] sm:text-base sm:text-[var(--v3-muted)]">
                {item.sub}
              </p>
            </div>
          ))}
        </div>

        {/* Tactile Frosted Beat Scrubber Pill + Continuous Scrub Rail */}
        <div className="mx-auto w-full max-w-[96rem]">
          <div className="mx-auto mb-3 max-w-[460px] rounded-full border border-white/[0.12] bg-[#0B0B11]/82 p-1 backdrop-blur-xl sm:mx-0 sm:max-w-none sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none">
            <div className="relative grid grid-cols-3 items-center sm:flex sm:justify-between sm:gap-4">
              <span
                ref={pillIndicatorRef}
                aria-hidden="true"
                className="pointer-events-none absolute top-0 bottom-0 left-0 w-1/3 rounded-full bg-white/[0.1] transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] will-change-transform sm:hidden"
                style={{ transform: 'translate3d(0%, 0, 0)' }}
              />
              {BEATS.map((beat, idx) => (
                <button
                  key={beat.index}
                  type="button"
                  onClick={() => {
                    onTickSound?.();
                    onJumpBeat?.(idx === 0 ? 0.08 : idx === 1 ? 0.5 : 0.92);
                  }}
                  className="relative z-10 inline-flex min-h-[38px] items-center justify-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.12em] whitespace-nowrap text-[var(--v3-ink)] transition-opacity duration-150 hover:opacity-100 active:scale-[0.96] sm:min-h-[44px] sm:justify-start sm:gap-2 sm:text-[10px] sm:tracking-[0.18em]"
                >
                  <span
                    ref={(el) => {
                      dotRefs.current[idx] = el;
                    }}
                    className="inline-flex items-center gap-1.5 transition-opacity duration-200"
                    style={{ opacity: idx === 0 ? 1 : 0.45 }}
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-[#2A5BFF]" aria-hidden="true" />
                    <span>{beat.index} {beat.short}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
          <div className="h-px w-full overflow-hidden bg-[var(--v3-border)]">
            <span
              ref={progressBarRef}
              className="block h-full w-full origin-left bg-[#2A5BFF] will-change-transform"
              style={{ transform: 'scaleX(0)' }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
