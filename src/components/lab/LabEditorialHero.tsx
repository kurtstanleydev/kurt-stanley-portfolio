import { useEffect, useRef } from 'react';
import { ArrowDownRight } from 'lucide-react';
import type { PortfolioData, ProjectItem } from '../../data/portfolio';
import type { LabScrollMetrics } from './useLabInertiaScroll';
import { LabMagnetic } from './LabMagnetic';
import { KineticRollText } from './labKinetic';

export interface LabEditorialHeroProps {
  profile: PortfolioData['profile'];
  projects: ProjectItem[];
  revealed?: boolean;
  scrollMetricsRef: React.RefObject<LabScrollMetrics>;
  onJumpSection: (id: string) => void;
  onInspectProject: (project: ProjectItem) => void;
  onHeroSpin?: (dx: number, dy: number) => void;
  onHeroRipple?: (clientX: number, clientY: number) => void;
  onTickSound?: () => void;
}

export function LabEditorialHero({
  profile,
  projects,
  revealed = true,
  scrollMetricsRef,
  onJumpSection,
  onInspectProject,
  onHeroSpin,
  onHeroRipple,
  onTickSound,
}: LabEditorialHeroProps) {
  const marqueeTrackRef = useRef<HTMLDivElement>(null);
  const stageTouchRef = useRef({
    active: false,
    moved: false,
    startedAt: 0,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
  });

  // Velocity-modulated continuous typographic marquee (desktop only; auto-pauses off-screen)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const track = marqueeTrackRef.current;
    if (!track) return;

    let rafId = 0;
    let offset = 0;
    let direction = -1;
    let lastTime = performance.now();
    let halfWidth = track.scrollWidth * 0.5;
    let isVisible = halfWidth > 0;

    const measure = () => {
      halfWidth = track.scrollWidth * 0.5;
    };

    const tick = (now: number) => {
      rafId = 0;
      if (!isVisible || halfWidth <= 0) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (!document.hidden && (scrollMetricsRef.current?.progress ?? 0) < 0.34) {
        const vel = scrollMetricsRef.current?.velocity ?? 0;
        if (Math.abs(vel) > 0.06) {
          direction = vel > 0 ? -1 : 1;
        }
        const speed = 38 + Math.min(Math.abs(vel) * 240, 340);
        offset += direction * speed * dt;

        const skew = Math.max(-7, Math.min(7, vel * 3.8));
        let localOffset = offset % halfWidth;
        if (localOffset > 0) localOffset -= halfWidth;
        track.style.transform = `translate3d(${localOffset.toFixed(1)}px, 0, 0) skewX(${skew.toFixed(2)}deg)`;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    const start = () => {
      if (rafId !== 0 || !isVisible || halfWidth <= 0) return;
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(tick);
    };

    const stop = () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            measure();
            if (isVisible && halfWidth > 0) start();
            else stop();
          })
        : null;
    ro?.observe(track);

    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              isVisible = Boolean(entries[0]?.isIntersecting);
              if (isVisible) {
                measure();
                start();
              } else {
                stop();
              }
            },
            { threshold: 0 }
          )
        : null;
    io?.observe(track);

    if (isVisible) start();
    return () => {
      stop();
      ro?.disconnect();
      io?.disconnect();
    };
  }, [scrollMetricsRef]);

  const handleStageTouchDown = (e: React.PointerEvent<HTMLDivElement>) => {
    stageTouchRef.current = {
      active: true,
      moved: false,
      startedAt: performance.now(),
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
    };
  };

  const handleStageTouchMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = stageTouchRef.current;
    if (!s.active) return;
    const dx = e.clientX - s.lastX;
    const dy = e.clientY - s.lastY;
    if (Math.hypot(e.clientX - s.startX, e.clientY - s.startY) > 6) {
      s.moved = true;
      onHeroSpin?.(dx * 0.022, dy * 0.012);
    }
    s.lastX = e.clientX;
    s.lastY = e.clientY;
  };

  const handleStageTouchUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = stageTouchRef.current;
    if (!s.active) return;
    s.active = false;
    if (!s.moved && performance.now() - s.startedAt < 260) {
      onHeroRipple?.(e.clientX, e.clientY);
    }
  };

  const [firstName, ...restNames] = profile.name.trim().split(/\s+/);
  const lastName = restNames.join(' ') || 'STANLEY';
  const featured = projects[0];

  return (
    <section id="lab-hero" data-lab-chapter="hero" className="relative">
      {/* MOBILE & PORTRAIT TABLET HERO: Open 3D touch stage on top, monumental lockup anchored cleanly above dock */}
      <div
        className="flex min-h-[100svh] flex-col justify-between px-5 pt-16 sm:px-10 sm:pt-20 md:px-12 lg:hidden"
        style={{ paddingBottom: 'calc(88px + env(safe-area-inset-bottom, 0px))' }}
      >
        {/* Crisp single-line status strip — zero awkward wrapping at 360px */}
        <div className="flex items-center justify-between gap-3 pt-3 font-mono text-[9.5px] uppercase tracking-[0.11em] text-[#9E9B94] sm:text-[11px] sm:tracking-[0.15em]">
          <span className="inline-flex min-w-0 items-center gap-1.5 text-[#F4F2ED]">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#FF4D1C]" aria-hidden="true" />
            <span className="truncate">{profile.availabilityLabel}</span>
          </span>
          <span className="shrink-0 text-right text-[#7E7B74] tabular-nums">PH</span>
        </div>

        {/* Dedicated unobstructed 3D Sculpture Window (swipe horizontally to spin, tap to ripple) */}
        <div
          onPointerDown={handleStageTouchDown}
          onPointerMove={handleStageTouchMove}
          onPointerUp={handleStageTouchUp}
          onPointerCancel={handleStageTouchUp}
          style={{ touchAction: 'pan-y' }}
          className="relative min-h-[38svh] flex-1 sm:min-h-[44svh]"
        />

        {/* Monumental Editorial Lockup — generous negative space above Dynamic Island dock */}
        <div className="mx-auto w-full max-w-[640px]">
          <h1 className="select-none text-[clamp(3.15rem,14.5vw,5.6rem)] leading-[0.87] font-bold tracking-[-0.058em] text-[#F4F2ED] uppercase">
            <span className="lab-text-mask block">
              <span
                className={revealed ? 'lab-reveal-line block' : 'block translate-y-[105%] opacity-0'}
                style={revealed ? { animationDelay: '360ms' } : undefined}
              >
                {firstName}
              </span>
            </span>
            <span className="lab-text-mask block">
              <span
                className={
                  revealed
                    ? 'lab-reveal-line block text-[#F4F2ED]/92'
                    : 'block translate-y-[105%] text-[#F4F2ED]/92 opacity-0'
                }
                style={revealed ? { animationDelay: '480ms' } : undefined}
              >
                {lastName}
                <span className="text-[#FF4D1C]">.</span>
              </span>
            </span>
          </h1>

          <p className="mt-4 max-w-[38ch] text-[14px] leading-[1.58] text-[#D0CCC4] sm:text-base">
            {profile.intro}
          </p>

          <div className="mt-6 grid grid-cols-2 items-center gap-2.5 sm:max-w-[440px] sm:gap-3">
            <button
              type="button"
              onClick={() => {
                onTickSound?.();
                onJumpSection('lab-work');
              }}
              className="lab-pill-btn lab-pill-btn--primary w-full px-3"
            >
              <span className="relative z-10 inline-flex items-center gap-1.5 text-[13px] whitespace-nowrap sm:text-sm">
                <span>Works</span>
                <span className="font-mono text-[10px] opacity-70 tabular-nums">
                  ({String(projects.length).padStart(2, '0')})
                </span>
                <ArrowDownRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </span>
            </button>

            {featured && (
              <button
                type="button"
                onClick={() => onInspectProject(featured)}
                className="lab-pill-btn lab-pill-btn--ghost w-full px-3"
              >
                <span className="relative z-10 truncate font-mono text-[10px] uppercase tracking-[0.12em] sm:text-[11px]">
                  {featured.title.split('—')[0].trim()}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* DESKTOP HERO (balanced vertically across laptop, 1440p, and 4K viewports) */}
      <div className="hidden min-h-[100svh] flex-col justify-between px-10 pt-28 pb-8 lg:flex lg:px-14">
        <div className="mx-auto my-auto grid w-full max-w-[96rem] grid-cols-12 items-end gap-8 py-6">
          <div className="col-span-7">
            <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-2 font-mono text-[11px] uppercase tracking-[0.18em] text-[#9E9B94]">
              <span className="inline-flex items-center gap-2 text-[#F4F2ED]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#FF4D1C]" aria-hidden="true" />
                <span>{profile.availabilityLabel}</span>
              </span>
              <span className="text-white/20">/</span>
              <span className="tabular-nums">{profile.location}</span>
            </div>

            <h1 className="lab-display-type select-none text-[#F4F2ED]">
              <span className="lab-text-mask block">
                <span
                  className={revealed ? 'lab-reveal-line block' : 'block translate-y-[105%] opacity-0'}
                  style={revealed ? { animationDelay: '360ms' } : undefined}
                >
                  {firstName}
                </span>
              </span>
              <span className="lab-text-mask block">
                <span
                  className={
                    revealed
                      ? 'lab-reveal-line block text-[#F4F2ED]/88'
                      : 'block translate-y-[105%] text-[#F4F2ED]/88 opacity-0'
                  }
                  style={revealed ? { animationDelay: '480ms' } : undefined}
                >
                  {lastName}
                  <span className="text-[#FF4D1C]">.</span>
                </span>
              </span>
            </h1>
          </div>

          <div className="col-span-5 flex flex-col justify-end gap-6 pb-3 pl-8">
            <p className="max-w-[38ch] text-[17px] leading-[1.58] text-[#C8C4BC]">
              {profile.intro}
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <LabMagnetic>
                <button
                  type="button"
                  onMouseEnter={() => onHeroSpin?.(0.55, -0.08)}
                  onClick={() => {
                    onTickSound?.();
                    onJumpSection('lab-work');
                  }}
                  className="lab-pill-btn lab-pill-btn--primary group"
                >
                  <span className="relative z-10 inline-flex items-center gap-2">
                    <KineticRollText text="Selected Work" />
                    <span className="font-mono text-[11px] opacity-70 tabular-nums">
                      ({String(projects.length).padStart(2, '0')})
                    </span>
                    <ArrowDownRight
                      className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:translate-y-0.5"
                      aria-hidden="true"
                    />
                  </span>
                </button>
              </LabMagnetic>

              {featured && (
                <LabMagnetic strength={0.22}>
                  <button
                    type="button"
                    onMouseEnter={() => onHeroSpin?.(-0.45, 0.08)}
                    onClick={() => onInspectProject(featured)}
                    className="lab-pill-btn lab-pill-btn--ghost group"
                  >
                    <span className="relative z-10 font-mono text-[11px] uppercase tracking-[0.14em]">
                      <KineticRollText text={`Latest — ${featured.title.split('—')[0].trim()}`} />
                    </span>
                  </button>
                </LabMagnetic>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Velocity-Reactive Editorial Strip */}
        <div className="mt-14 w-full border-t border-white/[0.1] pt-5">
          <div className="mx-auto mb-3 flex max-w-[96rem] items-center justify-between font-mono text-[0.625rem] uppercase tracking-[0.2em] text-[#8A8882]">
            <span>EDITION 02 // SPATIAL STUDIO</span>
            <span>{profile.focusSummary}</span>
          </div>

          <div className="overflow-hidden py-1" aria-hidden="true">
            <div
              ref={marqueeTrackRef}
              className="flex w-max items-baseline gap-10 whitespace-nowrap will-change-transform"
            >
              {[0, 1, 2, 3].map((copy) => (
                <div key={copy} className="flex items-baseline gap-10">
                  <span className="text-[clamp(1.75rem,4.6vw,4.1rem)] font-semibold tracking-[-0.04em] text-[#F4F2ED]/16">
                    {profile.role}
                  </span>
                  <span className="font-mono text-sm text-[#FF4D1C]/65">✦</span>
                  <span className="text-[clamp(1.75rem,4.6vw,4.1rem)] font-semibold tracking-[-0.04em] text-[#F4F2ED]/10">
                    MULTI-TENANT SYSTEMS & INTERACTIVE 3D
                  </span>
                  <span className="font-mono text-sm text-[#F4F2ED]/20">/</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
