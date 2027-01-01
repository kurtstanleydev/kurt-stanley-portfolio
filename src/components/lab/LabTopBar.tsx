import type { RefObject } from 'react';
import { ArrowLeft, ArrowUpRight, Volume2, VolumeX } from 'lucide-react';
import { LabMagnetic } from './LabMagnetic';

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
  return (
    <>
      <header className="lab-topbar">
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
              <span className="inline-flex h-6 items-center rounded-sm bg-[#F4F2ED] px-1.5 font-mono text-[10px] font-semibold tracking-[-0.02em] text-[#070709]">
                {initials}
              </span>
              <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#F4F2ED]/85 transition-colors group-hover:text-white sm:tracking-[0.18em]">
                Studio Lab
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
                    className={`inline-flex items-center gap-1.5 py-1 font-mono text-[11px] uppercase tracking-[0.16em] transition-[color,transform] duration-150 active:scale-[0.96] ${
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
                    <span>{item.label}</span>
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

          <div className="flex items-center gap-1.5 sm:gap-2">
            <LabMagnetic strength={0.22}>
              <button
                type="button"
                onMouseEnter={onPrefetchV3}
                onFocus={onPrefetchV3}
                onClick={() => {
                  onTickSound();
                  onEnterV3();
                }}
                className="group inline-flex h-8 items-center gap-1.5 rounded-full border border-[#2A5BFF]/45 bg-[#2A5BFF]/12 px-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[#F4F2ED] transition-[background-color,border-color,transform] duration-150 hover:border-[#2A5BFF] hover:bg-[#2A5BFF] hover:text-white active:scale-[0.95] sm:px-3"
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
                <span>Exit</span>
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

      {/* Whisper-thin mobile thumb-zone floating chapter dock */}
      {!hideMobileDock && (
        <nav
          aria-label="Mobile Lab chapters"
          className="lab-mobile-dock lg:hidden"
        >
          <div className="flex h-11 items-center gap-0.5 rounded-full border border-white/[0.13] bg-[#09090C]/82 px-1.5 shadow-[0_12px_32px_rgba(0,0,0,0.65)] backdrop-blur-2xl">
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
                  className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 font-mono text-[10px] uppercase tracking-[0.13em] transition-[color,background-color,transform] duration-150 active:scale-[0.96] ${
                    isActive
                      ? 'bg-[#F4F2ED] font-semibold text-[#070709]'
                      : 'text-[#A09C94]'
                  }`}
                >
                  {isActive && (
                    <span className="h-1 w-1 rounded-full bg-[#FF4D1C]" aria-hidden="true" />
                  )}
                  <span>{item.label}</span>
                </button>
              );
            })}
            <span className="mx-1 h-3 w-px bg-white/[0.12]" aria-hidden="true" />
            <span
              ref={mobileProgressLabelRef}
              className="w-7 pr-1 text-center font-mono text-[10px] text-[#7E7B74] tabular-nums"
            >
              00%
            </span>
          </div>
        </nav>
      )}
    </>
  );
}
