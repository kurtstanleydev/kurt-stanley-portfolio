import { ArrowDownRight, Sparkles } from 'lucide-react';
import type { PortfolioData, ProjectItem } from '../../../data/portfolio';
import { LabMagnetic } from '../LabMagnetic';
import type { V3PhysicsMode } from './v3PhysicsCluster';

export interface V3HeroProps {
  profile: PortfolioData['profile'];
  projects: ProjectItem[];
  revealed: boolean;
  physicsMode: V3PhysicsMode;
  onChangePhysicsMode: (mode: V3PhysicsMode) => void;
  onScatterBurst: () => void;
  onJumpSection: (id: string) => void;
  onInspectProject: (project: ProjectItem) => void;
  onTickSound: () => void;
}

const MODES: ReadonlyArray<{ id: V3PhysicsMode; label: string }> = [
  { id: 'magnetic', label: 'Magnetic' },
  { id: 'zero-g', label: 'Zero-G' },
  { id: 'vortex', label: 'Vortex' },
];

export function V3Hero({
  profile,
  projects,
  revealed,
  physicsMode,
  onChangePhysicsMode,
  onScatterBurst,
  onJumpSection,
  onInspectProject,
  onTickSound,
}: V3HeroProps) {
  const [firstName, ...rest] = profile.name.trim().split(/\s+/);
  const lastName = rest.join(' ') || 'STANLEY';
  const featured = projects[0];

  return (
    <section
      id="v3-hero"
      data-v3-chapter="hero"
      className="relative flex min-h-[100svh] flex-col justify-between px-5 pt-20 pb-24 sm:px-10 sm:pt-24 sm:pb-10 lg:px-14"
    >
      {/* Top Studio Telemetry + Live Interactive 3D Physics Mode Playground Switcher */}
      <div className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-3 font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--v3-muted)] sm:text-[11px]">
        <span className="inline-flex items-center gap-2 text-[var(--v3-ink)]">
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#1A4BFF]" aria-hidden="true" />
          <span>{profile.availabilityLabel}</span>
        </span>

        {/* Interactive Lusion Physics Playground Controls */}
        <div
          role="group"
          aria-label="3D physics field mode"
          className="inline-flex items-center gap-0.5 rounded-full border border-[var(--v3-border)] bg-[var(--v3-chrome)] p-1 backdrop-blur-md"
        >
          {MODES.map((m) => {
            const active = physicsMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  if (!active) onTickSound();
                  onChangePhysicsMode(m.id);
                }}
                className={`rounded-full px-2.5 py-1 font-mono text-[9.5px] uppercase tracking-[0.14em] transition-[color,background-color,transform] duration-150 active:scale-[0.95] sm:px-3 sm:text-[10px] ${
                  active
                    ? 'bg-[var(--v3-ink)] font-semibold text-[var(--v3-bg)]'
                    : 'text-[var(--v3-muted)] hover:text-[var(--v3-ink)]'
                }`}
              >
                {m.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={onScatterBurst}
            aria-label="Scatter 3D sculptures"
            className="ml-0.5 inline-flex items-center gap-1 rounded-full bg-[#FF4D1C] px-2.5 py-1 font-mono text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[#070709] transition-transform duration-150 hover:opacity-90 active:scale-[0.94] sm:text-[10px]"
          >
            <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
            <span>Burst</span>
          </button>
        </div>
      </div>

      {/* Center Unobstructed Interactive Physics Arena */}
      <div className="relative my-auto flex min-h-[38svh] flex-1 flex-col items-center justify-center py-6 text-center sm:min-h-[46svh]">
        <h1 className="v3-hero-display pointer-events-none select-none text-[var(--v3-ink)]">
          <span className="lab-text-mask block">
            <span
              className={revealed ? 'lab-reveal-line block' : 'block translate-y-[105%] opacity-0'}
              style={revealed ? { animationDelay: '220ms' } : undefined}
            >
              {firstName}
            </span>
          </span>
          <span className="lab-text-mask block">
            <span
              className={revealed ? 'lab-reveal-line block' : 'block translate-y-[105%] opacity-0'}
              style={revealed ? { animationDelay: '340ms' } : undefined}
            >
              {lastName}
              <span className="text-[#1A4BFF]">.</span>
            </span>
          </span>
        </h1>
      </div>

      {/* Bottom Asymmetric Editorial Footer Bar */}
      <div className="mx-auto grid w-full max-w-[1440px] grid-cols-1 items-end gap-5 border-t border-[var(--v3-border)] pt-5 md:grid-cols-12 md:gap-8">
        <div className="md:col-span-5">
          <p className="max-w-[38ch] text-sm leading-[1.6] text-[var(--v3-muted)] sm:text-[15px]">
            {profile.intro}
          </p>
        </div>

        <div className="hidden items-center justify-center md:col-span-3 md:flex">
          <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--v3-muted)]">
            Swipe or click to disturb 3D
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 md:col-span-4 md:justify-end">
          <LabMagnetic strength={0.22}>
            <button
              type="button"
              onClick={() => {
                onTickSound();
                onJumpSection('v3-work');
              }}
              className="v3-pill v3-pill--solid group"
            >
              <span className="relative z-10 inline-flex items-center gap-2">
                <span>Featured Work</span>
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
                className="v3-pill v3-pill--outline"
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
