import { useEffect, useRef } from 'react';
import type { V3ScrollState } from './V3Scene3D';

export interface V3ManifestoProps {
  scrollStateRef: React.RefObject<V3ScrollState>;
}

const BEATS = [
  {
    index: '01',
    kicker: 'Systems Rigor',
    headline: 'Engineered from the database out.',
    sub: 'Multi-tenant Laravel & Next.js platforms, PostgreSQL RLS invariants, and atomic real-time state.',
    watermark: 'ARCHITECTURE',
  },
  {
    index: '02',
    kicker: 'Tactile WebGL',
    headline: 'Interfaces that feel physically alive.',
    sub: 'GPU fluid simulations, clearcoat PBR physics, and liquid-shader canvases calibrated for 60 FPS.',
    watermark: 'INTERACTION',
  },
  {
    index: '03',
    kicker: 'Native Speed',
    headline: 'Crafted without compromises.',
    sub: 'Rust & Tauri v2 browsers, multi-agent Electron workstations, and zero-bloat web software.',
    watermark: 'PERFORMANCE',
  },
] as const;

export function V3Manifesto({ scrollStateRef }: V3ManifestoProps) {
  const slideRefs = useRef<Array<HTMLDivElement | null>>([]);
  const watermarkRef = useRef<HTMLDivElement>(null);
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
        const p = Math.max(0, Math.min(1, scrollStateRef.current?.manifestoProgress ?? 0));

        if (progressBarRef.current) {
          progressBarRef.current.style.transform = `scaleX(${p.toFixed(4)})`;
        }
        if (watermarkRef.current) {
          watermarkRef.current.style.transform = `translate3d(${((0.5 - p) * 28).toFixed(2)}%, 0, 0)`;
        }

        const count = BEATS.length;
        const activeIdx = Math.min(count - 1, Math.floor(p * count));
        if (counterRef.current) {
          counterRef.current.textContent = `${String(activeIdx + 1).padStart(2, '0')} / 0${count}`;
        }

        for (let i = 0; i < count; i++) {
          const el = slideRefs.current[i];
          if (!el) continue;

          const start = i / count;
          const end = (i + 1) / count;
          const local = (p - start) / (end - start);

          let opacity = 0;
          let yPx = 0;
          let blurPx = 0;

          if (i === 0 && local < 0.84) {
            opacity = 1;
          } else if (i === count - 1 && local > 0.14) {
            opacity = 1;
          } else if (local >= -0.02 && local <= 1.02) {
            const fadeIn = Math.min(1, Math.max(0, (local - 0.02) / 0.13));
            const fadeOut = Math.min(1, Math.max(0, (0.98 - local) / 0.13));
            opacity = Math.min(fadeIn, fadeOut);
            if (local < 0.15) {
              yPx = (1 - fadeIn) * 28;
              blurPx = (1 - fadeIn) * 3.5;
            } else if (local > 0.85) {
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
  }, [scrollStateRef]);

  return (
    <section
      id="v3-philosophy"
      data-v3-chapter="philosophy"
      className="relative h-[235svh]"
    >
      <div className="sticky top-0 flex h-[100svh] flex-col justify-between overflow-hidden px-5 pt-24 pb-24 sm:px-10 sm:pt-28 sm:pb-12 lg:px-14">
        {/* Subtle Scroll-Scrubbed Architectural Watermark */}
        <div
          ref={watermarkRef}
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 -z-10 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap font-bold tracking-[-0.06em] text-[clamp(5rem,18vw,17rem)] text-white/[0.025] select-none will-change-transform"
        >
          BEYOND LIMITS · BEYOND LIMITS
        </div>

        <div className="mx-auto flex w-full max-w-[1440px] items-center justify-between font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--v3-muted)] sm:text-[11px]">
          <span>
            <span className="text-[#FF4D1C]">01</span> — Philosophy
          </span>
          <span ref={counterRef} className="tabular-nums text-[var(--v3-ink)]">
            01 / 03
          </span>
        </div>

        <div className="relative mx-auto flex w-full max-w-[1040px] flex-1 items-center justify-center">
          {BEATS.map((item, idx) => (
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
              <h2 className="max-w-[14ch] text-[clamp(2.25rem,6.8vw,6.1rem)] leading-[0.96] font-semibold tracking-[-0.05em] text-[var(--v3-ink)]">
                {item.headline}
              </h2>
              <p className="mt-6 max-w-[44ch] text-sm leading-relaxed text-[var(--v3-muted)] sm:text-base">
                {item.sub}
              </p>
            </div>
          ))}
        </div>

        <div className="mx-auto w-full max-w-[1440px]">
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
