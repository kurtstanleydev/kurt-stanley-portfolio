import { useEffect, useRef } from 'react';
import type { LabScrollMetrics } from './useLabInertiaScroll';

export interface LabManifestoActProps {
  scrollMetricsRef: React.RefObject<LabScrollMetrics>;
}

const STATEMENTS = [
  {
    index: '01',
    kicker: 'Architecture',
    headline: 'Engineered from the database out.',
    sub: 'Multi-tenant Laravel & Next.js ERPs, PostgreSQL RLS invariants, and atomic production workflows.',
  },
  {
    index: '02',
    kicker: 'Interactive 3D',
    headline: 'Interfaces that feel physically alive.',
    sub: 'Real-time WebGL shaders, fluid physics, and millisecond-tuned motion calibrated for 60 FPS.',
  },
  {
    index: '03',
    kicker: 'Systems Craft',
    headline: 'Native speed. Zero compromises.',
    sub: 'Rust & Tauri v2 desktop runtimes, multi-agent Electron canvases, and resilient developer tooling.',
  },
] as const;

/**
 * Act II — Pinned Scroll-Scrubbed Darkroom Manifesto (Lusion signature set piece).
 * As you scroll through this 235svh chamber, the entire stage plunges from Alabaster
 * into deep Obsidian, the glossy physics bodies expand into an illuminated halo, and
 * three monumental statements crossfade smoothly in 1:1 lockstep with inertia scroll.
 */
export function LabManifestoAct({ scrollMetricsRef }: LabManifestoActProps) {
  const slideRefs = useRef<Array<HTMLDivElement | null>>([]);
  const progressBarRef = useRef<HTMLSpanElement>(null);
  const counterRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      slideRefs.current.forEach((el, i) => {
        if (!el) return;
        el.style.opacity = i === 0 ? '1' : '0';
        el.style.transform = 'translate3d(0, 0, 0)';
      });
      return;
    }

    let rafId = 0;
    const tick = () => {
      if (!document.hidden) {
        const p = Math.max(0, Math.min(1, scrollMetricsRef.current?.manifestoProgress ?? 0));

        if (progressBarRef.current) {
          progressBarRef.current.style.transform = `scaleX(${p.toFixed(4)})`;
        }

        const count = STATEMENTS.length;
        const scaled = p * count;
        const activeIdx = Math.min(count - 1, Math.floor(scaled));

        if (counterRef.current) {
          counterRef.current.textContent = `${String(activeIdx + 1).padStart(2, '0')} / 0${count}`;
        }

        for (let i = 0; i < count; i++) {
          const el = slideRefs.current[i];
          if (!el) continue;

          // Center of this statement in [0..1]
          const start = i / count;
          const end = (i + 1) / count;
          const local = (p - start) / (end - start);

          let opacity = 0;
          let yPx = 0;
          let blurPx = 0;

          if (i === 0 && local < 0.84) {
            opacity = 1;
            yPx = 0;
          } else if (i === count - 1 && local > 0.14) {
            opacity = 1;
            yPx = 0;
          } else if (local >= -0.02 && local <= 1.02) {
            const fadeIn = Math.min(1, Math.max(0, (local - 0.02) / 0.14));
            const fadeOut = Math.min(1, Math.max(0, (0.98 - local) / 0.14));
            opacity = Math.min(fadeIn, fadeOut);
            if (local < 0.16) {
              yPx = (1 - fadeIn) * 28;
              blurPx = (1 - fadeIn) * 3.5;
            } else if (local > 0.84) {
              yPx = -(1 - fadeOut) * 28;
              blurPx = (1 - fadeOut) * 3.5;
            }
          } else {
            opacity = 0;
            yPx = local < 0 ? 28 : -28;
          }

          el.style.opacity = opacity.toFixed(3);
          el.style.transform = `translate3d(0, ${yPx.toFixed(1)}px, 0)`;
          el.style.filter = blurPx > 0.2 ? `blur(${blurPx.toFixed(1)}px)` : 'none';
          el.style.pointerEvents = opacity > 0.5 ? 'auto' : 'none';
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [scrollMetricsRef]);

  return (
    <section
      id="lab-manifesto"
      data-lab-chapter="practice"
      className="relative h-[235svh]"
    >
      <div className="sticky top-0 flex h-[100svh] flex-col justify-between px-5 pt-24 pb-24 sm:px-10 sm:pt-28 sm:pb-12 lg:px-14">
        {/* Top chapter telemetry */}
        <div className="mx-auto flex w-full max-w-[1440px] items-center justify-between font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--lab-muted)] sm:text-[11px]">
          <span>
            <span className="text-[#FF4D1C]">02</span> — Philosophy
          </span>
          <span ref={counterRef} className="tabular-nums text-[var(--lab-ink)]">
            01 / 03
          </span>
        </div>

        {/* Center pinned scrubbed typography */}
        <div className="relative mx-auto flex w-full max-w-[1040px] flex-1 items-center justify-center">
          {STATEMENTS.map((item, idx) => (
            <div
              key={item.index}
              ref={(el) => {
                slideRefs.current[idx] = el;
              }}
              className="absolute inset-0 flex flex-col items-center justify-center text-center will-change-transform"
              style={{ opacity: idx === 0 ? 1 : 0 }}
            >
              <p className="mb-4 font-mono text-[10px] uppercase tracking-[0.24em] text-[#FF4D1C] sm:text-[11px]">
                {item.index} / {item.kicker}
              </p>
              <h2 className="max-w-[14ch] text-[clamp(2.25rem,6.8vw,6.1rem)] leading-[0.96] font-semibold tracking-[-0.05em] text-[var(--lab-ink)]">
                {item.headline}
              </h2>
              <p className="mt-6 max-w-[44ch] text-sm leading-relaxed text-[var(--lab-muted)] sm:text-base">
                {item.sub}
              </p>
            </div>
          ))}
        </div>

        {/* Bottom act progress bar */}
        <div className="mx-auto w-full max-w-[1440px]">
          <div className="h-px w-full overflow-hidden bg-[var(--lab-border)]">
            <span
              ref={progressBarRef}
              className="block h-full w-full origin-left bg-[#FF4D1C] will-change-transform"
              style={{ transform: 'scaleX(0)' }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
