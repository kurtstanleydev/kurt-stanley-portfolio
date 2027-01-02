import type { RefObject } from 'react';
import { ArrowLeft, ArrowUpRight, Volume2, VolumeX } from 'lucide-react';
import { LabMagnetic } from './LabMagnetic';
import { DecodeMonoText, KineticRollText } from './labKinetic';
import { BrandBadge } from '../BrandMark';

export type LabChapter = 'hero' | 'work' | 'practice' | 'contact';

export interface LabTopBarProps {
  initials: string;
  activeChapter: LabChapter;
  soundEnabled: boolean;
  hideMobileDock: boolean;
  progressLabelRef: RefObject<HTMLSpanElement | null>;
  mobileProgressLabelRef: RefObject<HTMLSpanElement | null>;
  progressBarRef: RefObject<HTMLSpanElement | null>;
  closeBtnRef: RefObject<HTMLButtonElement | null>;
  onScrollTop: () => void;
  onJumpSection: (id: string) => void;
  onToggleSound: () => void;
  onEnterV3: () => void;
  onPrefetchV3?: () => void;
  onClose: (e?: React.MouseEvent<HTMLButtonElement>) => void;
  onTickSound: () => void;
}

const NAV_ITEMS: ReadonlyArray<{ id: string; chapter: LabChapter; label: string }> = [
  { id: 'lab-work', chapter: 'work', label: 'Work' },
  { id: 'lab-practice', chapter: 'practice', label: 'Practice' },
  { id: 'lab-contact', chapter: 'contact', label: 'Contact' },
];

export function LabTopBar({
  initials,
  activeChapter,
  soundEnabled,
  hideMobileDock,
  progressLabelRef,
  mobileProgressLabelRef,
  progressBarRef,
  closeBtnRef,
  onScrollTop,
  onJumpSection,
  onToggleSound,
  onEnterV3,
  onPrefetchV3,
  onClose,
  onTickSound,
}: LabTopBarProps) {
  const activeDockIndex = NAV_ITEMS.findIndex((item) => item.chapter === activeChapter);

  return (
    <>
      <header className="lab-topbar">
        <div className="mx-auto flex h-14 max-w-[96rem] items-center justify-between px-4 sm:h-16 sm:px-10 lg:px-14">
          <LabMagnetic strength={0.18} innerStrength={0.08}>
            <button
              type="button"
              onClick={() => {
                onTickSound();
                onScrollTop();
              }}
              className="group inline-flex min-h-[40px] items-center gap-2 text-left transition-transform duration-150 active:scale-[0.97] sm:gap-2.5"
            >
              <BrandBadge variant="lab" className="h-7 w-7 shrink-0" title={initials} />
              <span className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#F4F2ED]/88 transition-colors group-hover:text-white lg:hidden">
                Lab <span className="text-[#FF4D1C]">02</span>
              </span>
              <span className="hidden font-mono text-[11px] uppercase tracking-[0.18em] text-[#F4F2ED]/85 transition-colors group-hover:text-white lg:inline">
                <DecodeMonoText text="Studio Lab" />
              </span>
            </button>
          </LabMagnetic>

          <nav aria-label="Lab chapters" className="hidden items-center gap-6 lg:flex">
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
                    className={`group inline-flex items-center gap-1.5 py-1 font-mono text-[11px] uppercase tracking-[0.16em] transition-[color,transform] duration-150 active:scale-[0.96] ${
                      isActive
                        ? 'text-[#F4F2ED]'
                        : 'text-[#8F8B83] hover:text-[#F4F2ED]'
                    }`}
                  >
                    <span
                      className={`h-1 w-1 rounded-full bg-[#FF4D1C] transition-opacity duration-200 ${
                        isActive ? 'opacity-100' : 'opacity-0'
                      }`}
                      aria-hidden="true"
                    />
                    <KineticRollText text={item.label} />
                  </button>
                </LabMagnetic>
              );
            })}
            <span className="h-3 w-px bg-white/15" aria-hidden="true" />
            <span
              ref={progressLabelRef}
              className="w-8 text-right font-mono text-[11px] text-[#78756E] tabular-nums"
            >
              00%
            </span>
          </nav>

          {/* Mobile & Portrait Tablet Unified Glass Pill Chrome */}
          <div className="flex items-center gap-1 rounded-full border border-white/[0.12] bg-[#0B0B0F]/82 p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] backdrop-blur-xl lg:hidden">
            <button
              type="button"
              onMouseEnter={onPrefetchV3}
              onFocus={onPrefetchV3}
              onClick={() => {
                onTickSound();
                onEnterV3();
              }}
              className="inline-flex h-8 items-center gap-1 rounded-full bg-[#2A5BFF]/22 px-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#F4F2ED] transition-[background-color,transform] duration-150 active:scale-[0.94]"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#2A5BFF]" aria-hidden="true" />
              <span>v3</span>
              <ArrowUpRight className="h-2.5 w-2.5 opacity-80" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onToggleSound}
              aria-pressed={soundEnabled}
              aria-label={soundEnabled ? 'Mute sound' : 'Enable sound'}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#F4F2ED] transition-[background-color,transform] duration-150 active:scale-[0.92] active:bg-white/10"
            >
              <span className={`lab-eq ${soundEnabled ? 'lab-eq--on' : ''}`} aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-8 items-center gap-1 rounded-full bg-white/[0.06] px-2.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#E6E3DC] transition-[background-color,transform] duration-150 active:scale-[0.94]"
            >
              <ArrowLeft className="h-3 w-3 text-[#FF4D1C]" aria-hidden="true" />
              <span>Exit</span>
            </button>
          </div>

          {/* Desktop Action Cluster (100% preserved) */}
          <div className="hidden items-center gap-2 lg:flex">
            <LabMagnetic strength={0.22}>
              <button
                type="button"
                onMouseEnter={onPrefetchV3}
                onFocus={onPrefetchV3}
                onClick={() => {
                  onTickSound();
                  onEnterV3();
                }}
                className="group inline-flex h-8 items-center gap-1.5 rounded-full border border-[#2A5BFF]/45 bg-[#2A5BFF]/12 px-3 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[#F4F2ED] transition-[background-color,border-color,transform] duration-150 hover:border-[#2A5BFF] hover:bg-[#2A5BFF] hover:text-white active:scale-[0.95]"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#2A5BFF] transition-colors group-hover:bg-white" aria-hidden="true" />
                <span>v3</span>
                <ArrowUpRight
                  className="h-3 w-3 opacity-75 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100"
                  aria-hidden="true"
                />
              </button>
            </LabMagnetic>

            <span className="h-3.5 w-px bg-white/15" aria-hidden="true" />

            <LabMagnetic strength={0.2}>
              <button
                type="button"
                onClick={onToggleSound}
                aria-pressed={soundEnabled}
                aria-label={soundEnabled ? 'Mute sound' : 'Enable sound'}
                title={soundEnabled ? 'Sound on' : 'Sound off'}
                className={`relative inline-flex h-9 w-9 items-center justify-center rounded-md transition-[color,background-color,transform] duration-150 active:scale-[0.94] ${
                  soundEnabled
                    ? 'text-[#F4F2ED] hover:bg-white/[0.06]'
                    : 'text-[#78756E] hover:bg-white/[0.06] hover:text-[#F4F2ED]'
                }`}
              >
                {soundEnabled ? (
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <VolumeX className="h-4 w-4" aria-hidden="true" />
                )}
                {soundEnabled && (
                  <span
                    className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-[#FF4D1C]"
                    aria-hidden="true"
                  />
                )}
              </button>
            </LabMagnetic>

            <span className="h-3.5 w-px bg-white/15" aria-hidden="true" />

            <LabMagnetic strength={0.22}>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={onClose}
                className="group inline-flex h-9 items-center gap-1.5 rounded-md px-2 font-mono text-[11px] uppercase tracking-[0.16em] text-[#C8C4BC] transition-[color,background-color,transform] duration-150 hover:bg-white/[0.06] hover:text-[#F4F2ED] active:scale-[0.96]"
              >
                <ArrowLeft
                  className="h-3.5 w-3.5 text-[#FF4D1C] transition-transform duration-200 group-hover:-translate-x-0.5"
                  aria-hidden="true"
                />
                <KineticRollText text="Exit" />
              </button>
            </LabMagnetic>
          </div>
        </div>

        <div className="h-px w-full bg-white/[0.08]">
          <span
            ref={progressBarRef}
            className="block h-full w-full origin-left bg-[#FF4D1C] will-change-transform"
            style={{ transform: 'scaleX(0)' }}
          />
        </div>
      </header>

      {/* Dynamic-Island-inspired Mobile & Portrait Tablet Floating Chapter Dock with Sliding Capsule */}
      {!hideMobileDock && (
        <nav
          aria-label="Mobile Lab chapters"
          className="lab-mobile-dock lg:hidden"
        >
          <div className="flex h-12 items-center gap-1 rounded-full border border-white/[0.15] bg-[#09090D]/86 p-1.5 shadow-[0_14px_38px_rgba(0,0,0,0.72),inset_0_1px_0_rgba(255,255,255,0.16)] backdrop-blur-2xl">
            <div className="relative grid grid-cols-3 items-center">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-0 bottom-0 left-0 w-1/3 rounded-full bg-[#F4F2ED] transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] will-change-transform"
                style={{
                  transform: `translate3d(${Math.max(0, activeDockIndex) * 100}%, 0, 0)`,
                  opacity: activeDockIndex >= 0 ? 1 : 0,
                }}
              />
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
                    className={`relative z-10 inline-flex h-9 w-[82px] items-center justify-center gap-1.5 rounded-full font-mono text-[10px] uppercase tracking-[0.12em] transition-[color,transform] duration-200 active:scale-[0.95] sm:w-[92px] ${
                      isActive ? 'font-semibold text-[#070709]' : 'text-[#A8A49C]'
                    }`}
                  >
                    {isActive && (
                      <span className="h-1 w-1 rounded-full bg-[#FF4D1C]" aria-hidden="true" />
                    )}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
            <span className="mx-0.5 h-3.5 w-px bg-white/[0.14]" aria-hidden="true" />
            <span
              ref={mobileProgressLabelRef}
              className="w-8 pr-1.5 text-center font-mono text-[10px] text-[#8E8B84] tabular-nums"
            >
              00%
            </span>
          </div>
        </nav>
      )}
    </>
  );
}
