import type { RefObject } from 'react';
import { ArrowLeft, Volume2, VolumeX } from 'lucide-react';
import { LabMagnetic } from '../LabMagnetic';

export type V3Chapter = 'hero' | 'philosophy' | 'work' | 'footer';

export interface V3TopBarProps {
  initials: string;
  activeChapter: V3Chapter;
  soundEnabled: boolean;
  hideMobileDock: boolean;
  progressLabelRef: RefObject<HTMLSpanElement | null>;
  mobileProgressLabelRef: RefObject<HTMLSpanElement | null>;
  progressBarRef: RefObject<HTMLSpanElement | null>;
  onScrollTop: () => void;
  onJumpSection: (id: string) => void;
  onToggleSound: () => void;
  onBackToLabV2: () => void;
  onExitMinimal: () => void;
  onTickSound: () => void;
}

const NAV_ITEMS: ReadonlyArray<{ id: string; chapter: V3Chapter; label: string }> = [
  { id: 'v3-philosophy', chapter: 'philosophy', label: 'Philosophy' },
  { id: 'v3-work', chapter: 'work', label: 'Work' },
  { id: 'v3-footer', chapter: 'footer', label: 'Contact' },
];

export function V3TopBar({
  initials,
  activeChapter,
  soundEnabled,
  hideMobileDock,
  progressLabelRef,
  mobileProgressLabelRef,
  progressBarRef,
  onScrollTop,
  onJumpSection,
  onToggleSound,
  onBackToLabV2,
  onExitMinimal,
  onTickSound,
}: V3TopBarProps) {
  return (
    <>
      <header className="v3-topbar">
        <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between px-4 sm:h-16 sm:px-10 lg:px-14">
          <LabMagnetic strength={0.18} innerStrength={0.08}>
            <button
              type="button"
              onClick={() => {
                onTickSound();
                onScrollTop();
              }}
              className="group inline-flex min-h-[40px] items-center gap-2 text-left transition-transform duration-150 active:scale-[0.97] sm:gap-2.5"
            >
              <span className="inline-flex h-6 items-center rounded-sm bg-[var(--v3-ink)] px-1.5 font-mono text-[10px] font-semibold tracking-[-0.02em] text-[var(--v3-bg)] transition-colors duration-300">
                {initials}
              </span>
              <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--v3-ink)] opacity-85 transition-opacity group-hover:opacity-100">
                Edition 03
              </span>
            </button>
          </LabMagnetic>

          <nav aria-label="Edition 03 sections" className="hidden items-center gap-6 md:flex">
            {NAV_ITEMS.map((item) => {
              const isActive = activeChapter === item.chapter;
              return (
                <LabMagnetic key={item.id} strength={0.22} innerStrength={0.1}>
                  <button
                    type="button"
                    aria-current={isActive ? 'location' : undefined}
                    onClick={() => {
                      onTickSound();
                      onJumpSection(item.id);
                    }}
                    className={`inline-flex items-center gap-1.5 py-1 font-mono text-[11px] uppercase tracking-[0.16em] transition-[color,transform] duration-150 active:scale-[0.96] ${
                      isActive
                        ? 'text-[var(--v3-ink)]'
                        : 'text-[var(--v3-muted)] hover:text-[var(--v3-ink)]'
                    }`}
                  >
                    <span
                      className={`h-1 w-1 rounded-full bg-[#FF4D1C] transition-opacity duration-200 ${
                        isActive ? 'opacity-100' : 'opacity-0'
                      }`}
                      aria-hidden="true"
                    />
                    <span>{item.label}</span>
                  </button>
                </LabMagnetic>
              );
            })}
            <span className="h-3 w-px bg-[var(--v3-border)]" aria-hidden="true" />
            <span
              ref={progressLabelRef}
              className="w-8 text-right font-mono text-[11px] text-[var(--v3-muted)] tabular-nums"
            >
              00%
            </span>
          </nav>

          <div className="flex items-center gap-1 sm:gap-1.5">
            <LabMagnetic strength={0.2}>
              <button
                type="button"
                onClick={onToggleSound}
                aria-pressed={soundEnabled}
                aria-label={soundEnabled ? 'Mute sound' : 'Enable sound'}
                title={soundEnabled ? 'Sound on' : 'Sound off'}
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-md text-[var(--v3-ink)] transition-[background-color,transform] duration-150 hover:bg-[var(--v3-hover)] active:scale-[0.94]"
              >
                {soundEnabled ? (
                  <>
                    <Volume2 className="h-4 w-4" aria-hidden="true" />
                    <span
                      className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-[#FF4D1C]"
                      aria-hidden="true"
                    />
                  </>
                ) : (
                  <VolumeX className="h-4 w-4 opacity-60" aria-hidden="true" />
                )}
              </button>
            </LabMagnetic>

            <span className="h-3.5 w-px bg-[var(--v3-border)]" aria-hidden="true" />

            <LabMagnetic strength={0.2}>
              <button
                type="button"
                onClick={() => {
                  onTickSound();
                  onBackToLabV2();
                }}
                className="group inline-flex h-9 items-center gap-1.5 rounded-md px-2 font-mono text-[11px] uppercase tracking-[0.15em] text-[var(--v3-ink)] opacity-80 transition-[opacity,background-color,transform] duration-150 hover:bg-[var(--v3-hover)] hover:opacity-100 active:scale-[0.96]"
              >
                <ArrowLeft
                  className="h-3.5 w-3.5 text-[#FF4D1C] transition-transform duration-200 group-hover:-translate-x-0.5"
                  aria-hidden="true"
                />
                <span>Lab v2</span>
              </button>
            </LabMagnetic>

            <button
              type="button"
              onClick={onExitMinimal}
              className="hidden h-9 items-center rounded-md px-2 font-mono text-[11px] uppercase tracking-[0.15em] text-[var(--v3-muted)] transition-[color,background-color,transform] duration-150 hover:bg-[var(--v3-hover)] hover:text-[var(--v3-ink)] active:scale-[0.96] sm:inline-flex"
            >
              Exit
            </button>
          </div>
        </div>

        <div className="h-px w-full bg-[var(--v3-border)]">
          <span
            ref={progressBarRef}
            className="block h-full w-full origin-left bg-[#FF4D1C] will-change-transform"
            style={{ transform: 'scaleX(0)' }}
          />
        </div>
      </header>

      {!hideMobileDock && (
        <nav aria-label="Mobile Edition 03 chapters" className="v3-mobile-dock md:hidden">
          <div className="flex h-11 items-center gap-0.5 rounded-full border border-[var(--v3-border)] bg-[var(--v3-chrome)] px-1.5 shadow-[0_12px_32px_rgba(0,0,0,0.28)] backdrop-blur-2xl transition-colors duration-300">
            {NAV_ITEMS.map((item) => {
              const isActive = activeChapter === item.chapter;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={isActive ? 'location' : undefined}
                  onClick={() => {
                    onTickSound();
                    onJumpSection(item.id);
                  }}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 font-mono text-[10px] uppercase tracking-[0.12em] transition-[color,background-color,transform] duration-150 active:scale-[0.96] ${
                    isActive
                      ? 'bg-[var(--v3-ink)] font-semibold text-[var(--v3-bg)]'
                      : 'text-[var(--v3-muted)]'
                  }`}
                >
                  {isActive && (
                    <span className="h-1 w-1 rounded-full bg-[#FF4D1C]" aria-hidden="true" />
                  )}
                  <span>{item.label}</span>
                </button>
              );
            })}
            <span className="mx-1 h-3 w-px bg-[var(--v3-border)]" aria-hidden="true" />
            <span
              ref={mobileProgressLabelRef}
              className="w-7 pr-1 text-center font-mono text-[10px] text-[var(--v3-muted)] tabular-nums"
            >
              00%
            </span>
          </div>
        </nav>
      )}
    </>
  );
}
