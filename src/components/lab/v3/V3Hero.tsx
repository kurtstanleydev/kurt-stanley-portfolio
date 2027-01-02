import { useRef } from 'react';
import { ArrowDownRight, Sparkles } from 'lucide-react';
import type { PortfolioData, ProjectItem } from '../../../data/portfolio';
import { LabMagnetic } from '../LabMagnetic';
import { KineticRollText } from '../labKinetic';
import type { V3PhysicsMode } from './v3PhysicsCluster';

export interface V3HeroProps {
  profile: PortfolioData['profile'];
  projects: ProjectItem[];
  revealed: boolean;
  physicsMode: V3PhysicsMode;
  onChangePhysicsMode: (mode: V3PhysicsMode) => void;
  onScatterBurst: () => void;
  onTouchDrag3D?: (clientX: number, clientY: number) => void;
  onTouchEnd3D?: () => void;
  onTouchTap3D?: (clientX: number, clientY: number) => void;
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
  onTouchDrag3D,
  onTouchEnd3D,
  onTouchTap3D,
  onJumpSection,
  onInspectProject,
  onTickSound,
}: V3HeroProps) {
  const [firstName, ...rest] = profile.name.trim().split(/\s+/);
  const lastName = rest.join(' ') || 'STANLEY';
  const featured = projects[0];
  const activeModeIdx = Math.max(0, MODES.findIndex((m) => m.id === physicsMode));

  const touchStateRef = useRef({ active: false, moved: false, startX: 0, startY: 0, startedAt: 0 });

  const handleArenaDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse') return;
    touchStateRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      startedAt: performance.now(),
    };
    onTouchDrag3D?.(e.clientX, e.clientY);
  };

  const handleArenaMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = touchStateRef.current;
    if (!s.active || e.pointerType === 'mouse') return;
    if (Math.hypot(e.clientX - s.startX, e.clientY - s.startY) > 6) s.moved = true;
    onTouchDrag3D?.(e.clientX, e.clientY);
  };

  const handleArenaUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = touchStateRef.current;
    if (!s.active || e.pointerType === 'mouse') return;
    s.active = false;
    onTouchEnd3D?.();
    if (!s.moved && performance.now() - s.startedAt < 260) {
      onTouchTap3D?.(e.clientX, e.clientY);
    }
  };

  return (
    <section
      id="v3-hero"
      data-v3-chapter="hero"
      className="relative flex min-h-[100svh] flex-col justify-between px-4 pt-[68px] sm:px-10 sm:pt-24 sm:pb-10 lg:px-14"
      style={{ paddingBottom: 'calc(24px + env(safe-area-inset-bottom, 0px))' }}
    >
      {/* Top Telemetry (desktop keeps inline physics playground; mobile stays whisper-clean poster space) */}
      <div className="mx-auto flex w-full max-w-[96rem] items-center justify-between gap-3 font-mono text-[0.625rem] uppercase tracking-[0.12em] text-[var(--v3-muted)] sm:text-[0.6875rem] sm:tracking-[0.18em]">
        <span className="inline-flex min-w-0 items-center gap-2 text-[var(--v3-ink)]">
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#1A4BFF]" aria-hidden="true" />
          <span className="truncate">{profile.availabilityLabel}</span>
        </span>

        {/* Desktop & Tablet Physics Switcher (preserved cleanly) */}
        <div
          role="group"
          aria-label="3D physics field mode"
          className="hidden items-center gap-0.5 rounded-full border border-[var(--v3-border)] bg-[var(--v3-chrome)] p-1 backdrop-blur-md sm:inline-flex"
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
                className={`min-h-[30px] rounded-full px-3 py-1 font-mono text-[10px] uppercase tracking-[0.14em] whitespace-nowrap transition-[color,background-color,transform] duration-150 active:scale-[0.95] ${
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
            className="ml-0.5 inline-flex min-h-[30px] items-center gap-1 rounded-full bg-[#FF4D1C] px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] whitespace-nowrap text-[#070709] transition-transform duration-150 hover:opacity-90 active:scale-[0.94]"
          >
            <Sparkles className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
            <span>Burst</span>
          </button>
        </div>
      </div>

      {/* Center Unobstructed Touch-Interactive 3D Arena + Monumental Poster Typography */}
      <div
        onPointerDown={handleArenaDown}
        onPointerMove={handleArenaMove}
        onPointerUp={handleArenaUp}
        onPointerCancel={handleArenaUp}
        style={{ touchAction: 'pan-y' }}
        className="relative my-auto flex min-h-[44svh] flex-1 flex-col items-center justify-end pb-3 text-center sm:min-h-[46svh] sm:pb-4 lg:justify-center lg:py-6"
      >
        <h1 className="v3-hero-display v3-hero-aura pointer-events-none select-none text-[var(--v3-ink)]">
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

      {/* Mobile Thumb-Zone Floating Physics Field Switcher with Sliding Pill */}
      <div
        role="group"
        aria-label="Mobile 3D physics field mode"
        className="mx-auto mb-4 flex w-full max-w-[356px] items-center gap-1 rounded-full border border-[var(--v3-border)] bg-[var(--v3-chrome)] p-1 shadow-[0_8px_24px_rgba(9,9,12,0.06)] backdrop-blur-xl sm:hidden"
      >
        <div className="relative grid flex-1 grid-cols-3 items-center">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-0 bottom-0 left-0 w-1/3 rounded-full bg-[var(--v3-ink)] transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] will-change-transform"
            style={{ transform: `translate3d(${activeModeIdx * 100}%, 0, 0)` }}
          />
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
                className={`relative z-10 min-h-[34px] rounded-full px-1 text-center font-mono text-[9.5px] uppercase tracking-[0.1em] whitespace-nowrap transition-[color,transform] duration-200 active:scale-[0.95] ${
                  active ? 'font-semibold text-[var(--v3-bg)]' : 'text-[var(--v3-muted)]'
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={onScatterBurst}
          aria-label="Scatter 3D sculptures"
          className="inline-flex min-h-[34px] shrink-0 items-center justify-center gap-1 rounded-full bg-[#FF4D1C] px-3 font-mono text-[9.5px] font-semibold uppercase tracking-[0.1em] whitespace-nowrap text-[#070709] transition-transform duration-150 active:scale-[0.93]"
        >
          <Sparkles className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
          <span>Burst</span>
        </button>
      </div>

      {/* Bottom Asymmetric Editorial Footer Bar */}
      <div className="mx-auto grid w-full max-w-[96rem] grid-cols-1 items-end gap-4 border-t border-[var(--v3-border)] pt-4 sm:gap-5 sm:pt-5 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-6">
          <p className="max-w-[44ch] text-[13.5px] leading-[1.58] text-[var(--v3-muted)] sm:text-[15px]">
            {profile.intro}
          </p>
        </div>

        <div className="grid grid-cols-2 items-center gap-2.5 sm:flex sm:flex-wrap lg:col-span-6 lg:justify-end">
          <LabMagnetic strength={0.22} className="w-full sm:w-auto">
            <button
              type="button"
              onClick={() => {
                onTickSound();
                onJumpSection('v3-work');
              }}
              className="v3-pill v3-pill--solid group w-full px-3 sm:w-auto sm:px-[22px]"
            >
              <span className="relative z-10 inline-flex items-center gap-1.5 whitespace-nowrap text-[13px] sm:gap-2 sm:text-sm">
                <KineticRollText text="Featured Work" />
                <span className="font-mono text-[10px] opacity-70 tabular-nums sm:text-[11px]">
                  ({String(projects.length).padStart(2, '0')})
                </span>
                <ArrowDownRight
                  className="h-3.5 w-3.5 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:translate-y-0.5 sm:h-4 sm:w-4"
                  aria-hidden="true"
                />
              </span>
            </button>
          </LabMagnetic>

          {featured && (
            <LabMagnetic strength={0.2} className="w-full sm:w-auto">
              <button
                type="button"
                onClick={() => onInspectProject(featured)}
                className="v3-pill v3-pill--outline group w-full px-3 sm:w-auto sm:px-[22px]"
              >
                <span className="relative z-10 truncate font-mono text-[10px] uppercase tracking-[0.12em] sm:text-[11px] sm:tracking-[0.14em]">
                  <KineticRollText text={featured.title.split('—')[0].trim()} />
                </span>
              </button>
            </LabMagnetic>
          )}
        </div>
      </div>
    </section>
  );
}
