import { useEffect, useRef } from 'react';
import { ArrowDownRight } from 'lucide-react';
import type { PortfolioData, ProjectItem } from '../../data/portfolio';
import type { LabScrollMetrics } from './useLabInertiaScroll';
import { LabMagnetic } from './LabMagnetic';

export interface LabEditorialHeroProps {
  profile: PortfolioData['profile'];
  projects: ProjectItem[];
  scrollMetricsRef: React.RefObject<LabScrollMetrics>;
  onJumpSection: (id: string) => void;
  onInspectProject: (project: ProjectItem) => void;
}

export function LabEditorialHero({
  profile,
  projects,
  scrollMetricsRef,
  onJumpSection,
  onInspectProject,
}: LabEditorialHeroProps) {
  const marqueeTrackRef = useRef<HTMLDivElement>(null);

  // Velocity-modulated continuous typographic marquee (Dennis Snellenberg signature)
  useEffect(() => {
    const track = marqueeTrackRef.current;
    if (!track) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let rafId = 0;
    let offset = 0;
    let direction = -1;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (!document.hidden) {
        const vel = scrollMetricsRef.current?.velocity ?? 0;
        if (Math.abs(vel) > 0.06) {
          direction = vel > 0 ? -1 : 1;
        }
        const speed = 38 + Math.min(Math.abs(vel) * 240, 340);
        offset += direction * speed * dt;

        const halfWidth = track.scrollWidth * 0.5;
        if (halfWidth > 0) {
          if (offset <= -halfWidth) offset += halfWidth;
          if (offset >= 0) offset -= halfWidth;
        }

        const skew = Math.max(-7, Math.min(7, vel * 3.8));
        track.style.transform = `translate3d(${offset.toFixed(1)}px, 0, 0) skewX(${skew.toFixed(2)}deg)`;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [scrollMetricsRef]);

  const [firstName, ...restNames] = profile.name.trim().split(/\s+/);
  const lastName = restNames.join(' ') || 'STANLEY';
  const featured = projects[0];

  return (
    <section
      id="lab-hero"
      data-lab-chapter="hero"
      data-lab-cursor="DRAG · RIPPLE"
      data-lab-cursor-tone="ghost"
      className="relative flex min-h-[100svh] flex-col justify-between px-5 pt-24 pb-8 sm:px-10 sm:pt-28 lg:px-14"
    >
      {/* Top Asymmetric Technical Manifest */}
      <div className="mx-auto grid w-full max-w-[1440px] grid-cols-1 gap-8 pt-4 md:grid-cols-12 md:items-end md:pt-8">
        <div data-lab-cursor="" className="md:col-span-7">
          <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-2 font-mono text-[11px] uppercase tracking-[0.18em] text-[#9E9B94]">
            <span className="inline-flex items-center gap-2 text-[#F4F2ED]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#FF4D1C]" aria-hidden="true" />
              <span>{profile.availabilityLabel}</span>
            </span>
            <span className="hidden text-white/20 sm:inline">/</span>
            <span className="tabular-nums">{profile.location}</span>
          </div>

          <h1 className="lab-display-type select-none text-[#F4F2ED]">
            <span className="block overflow-hidden">
              <span className="lab-reveal-line block" style={{ animationDelay: '70ms' }}>
                {firstName}
              </span>
            </span>
            <span className="block overflow-hidden">
              <span
                className="lab-reveal-line block text-[#F4F2ED]/88"
                style={{ animationDelay: '150ms' }}
              >
                {lastName}
                <span className="text-[#FF4D1C]">.</span>
              </span>
            </span>
          </h1>
        </div>

        <div data-lab-cursor="" className="flex flex-col justify-end gap-6 md:col-span-5 md:pb-3 md:pl-8">
          <p className="max-w-[38ch] text-base leading-[1.58] text-[#C8C4BC] sm:text-[17px]">
            {profile.intro}
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <LabMagnetic>
              <button
                type="button"
                onClick={() => onJumpSection('lab-work')}
                className="lab-pill-btn lab-pill-btn--primary group"
              >
                <span className="relative z-10 inline-flex items-center gap-2">
                  <span>Selected Work</span>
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
                  onClick={() => onInspectProject(featured)}
                  className="lab-pill-btn lab-pill-btn--ghost"
                >
                  <span className="relative z-10 font-mono text-[11px] uppercase tracking-[0.14em]">
                    Latest — {featured.title.split('—')[0].trim()}
                  </span>
                </button>
              </LabMagnetic>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Velocity-Reactive Editorial Strip */}
      <div data-lab-cursor="" className="mt-14 w-full border-t border-white/[0.1] pt-5">
        <div className="mx-auto mb-3 flex max-w-[1440px] items-center justify-between font-mono text-[10px] uppercase tracking-[0.2em] text-[#8A8882]">
          <span>EDITION 02 // SPATIAL STUDIO</span>
          <span className="hidden sm:inline">{profile.focusSummary}</span>
          <span>SCROLL TO EXPLORE</span>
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
    </section>
  );
}
