import { ArrowDownRight } from 'lucide-react';
import type { PortfolioData, ProjectItem } from '../../data/portfolio';
import { LabMagnetic } from './LabMagnetic';

export interface LabLusionHeroProps {
  profile: PortfolioData['profile'];
  projects: ProjectItem[];
  revealed?: boolean;
  onJumpSection: (id: string) => void;
  onInspectProject: (project: ProjectItem) => void;
  onTickSound?: () => void;
}

/**
 * Act I — Lusion-Grade Alabaster Sculptural Hero.
 * Lets the live interactive glossy PBR physics swarm own the full center canvas,
 * framed by giant Swiss-editorial typography and whisper-clean corner telemetry.
 */
export function LabLusionHero({
  profile,
  projects,
  revealed = true,
  onJumpSection,
  onInspectProject,
  onTickSound,
}: LabLusionHeroProps) {
  const [firstName, ...rest] = profile.name.trim().split(/\s+/);
  const lastName = rest.join(' ') || 'STANLEY';
  const featured = projects[0];

  return (
    <section
      id="lab-hero"
      data-lab-chapter="hero"
      className="relative flex min-h-[100svh] flex-col justify-between px-5 pt-20 pb-24 sm:px-10 sm:pt-24 sm:pb-10 lg:px-14"
    >
      {/* Top quiet architectural strip */}
      <div className="mx-auto flex w-full max-w-[1440px] items-start justify-between gap-4 font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--lab-muted)] sm:text-[11px]">
        <span className="inline-flex items-center gap-2 text-[var(--lab-ink)]">
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#FF4D1C]" aria-hidden="true" />
          <span>{profile.availabilityLabel}</span>
        </span>
        <span className="hidden text-right tabular-nums sm:inline">
          14.3294° N · 120.9367° E — PH
        </span>
      </div>

      {/* Center Unobstructed Interactive Physics Arena (tapping blasts the 3D glossy cluster!) */}
      <div className="relative my-auto flex min-h-[38svh] flex-1 flex-col items-center justify-center py-6 text-center sm:min-h-[46svh]">
        <h1 className="lab-lusion-hero-type pointer-events-none select-none text-[var(--lab-ink)]">
          <span className="lab-text-mask block">
            <span
              className={revealed ? 'lab-reveal-line block' : 'block translate-y-[105%] opacity-0'}
              style={revealed ? { animationDelay: '320ms' } : undefined}
            >
              {firstName}
            </span>
          </span>
          <span className="lab-text-mask block">
            <span
              className={revealed ? 'lab-reveal-line block' : 'block translate-y-[105%] opacity-0'}
              style={revealed ? { animationDelay: '440ms' } : undefined}
            >
              {lastName}
              <span className="text-[#FF4D1C]">.</span>
            </span>
          </span>
        </h1>
      </div>

      {/* Bottom Asymmetric Editorial Footer Bar */}
      <div className="mx-auto grid w-full max-w-[1440px] grid-cols-1 items-end gap-5 border-t border-[var(--lab-border)] pt-5 md:grid-cols-12 md:gap-8">
        <div className="md:col-span-5">
          <p className="max-w-[38ch] text-sm leading-[1.6] text-[var(--lab-muted)] sm:text-[15px]">
            {profile.intro}
          </p>
        </div>

        <div className="hidden items-center justify-center md:col-span-3 md:flex">
          <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--lab-muted)]">
            Move or click to disturb 3D
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 md:col-span-4 md:justify-end">
          <LabMagnetic strength={0.22}>
            <button
              type="button"
              onClick={() => {
                onTickSound?.();
                onJumpSection('lab-work');
              }}
              className="lab-pill-btn lab-pill-btn--primary group"
            >
              <span className="relative z-10 inline-flex items-center gap-2">
                <span>Selected Works</span>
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
            <LabMagnetic strength={0.2}>
              <button
                type="button"
                onClick={() => onInspectProject(featured)}
                className="lab-pill-btn lab-pill-btn--ghost"
              >
                <span className="relative z-10 font-mono text-[11px] uppercase tracking-[0.14em]">
                  {featured.title.split('—')[0].trim()}
                </span>
              </button>
            </LabMagnetic>
          )}
        </div>
      </div>
    </section>
  );
}
