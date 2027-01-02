import { useEffect, useState, type RefObject } from 'react';
import { ArrowLeft, ArrowUpRight, Compass, X } from 'lucide-react';
import { LabMagnetic } from '../LabMagnetic';
import { KineticRollText } from '../labKinetic';
import { BrandBadge } from '../../BrandMark';

export type V3Chapter = 'hero' | 'philosophy' | 'work' | 'footer';

export interface V3TopBarProps {
  name: string;
  activeChapter: V3Chapter;
  soundEnabled: boolean;
  progressBarRef: RefObject<HTMLSpanElement | null>;
  mobileProgressBarRef: RefObject<HTMLSpanElement | null>;
  onScrollTop: () => void;
  onJumpSection: (id: string) => void;
  onToggleSound: () => void;
  onBackToLabV2: () => void;
  onEnterExhibition: () => void;
  onExitMinimal: () => void;
  onTickSound: () => void;
}

const CHAPTER_LINKS: ReadonlyArray<{ id: string; index: string; chapter: V3Chapter; label: string }> = [
  { id: 'v3-hero', index: '00', chapter: 'hero', label: 'Overview' },
  { id: 'v3-philosophy', index: '01', chapter: 'philosophy', label: 'Philosophy' },
  { id: 'v3-work', index: '02', chapter: 'work', label: 'Featured Archive' },
  { id: 'v3-footer', index: '03', chapter: 'footer', label: 'Contact' },
];

/**
 * Lusion-style Floating Corner Navigation & Architectural Menu Overlay:
 * Zero opaque full-width header strip — lets the 3D canvas breathe edge-to-edge while
 * anchoring clean floating corner chrome (Wordmark left; Animated Audio Equalizer,
 * "Let's Talk" pill, and "Menu" toggle right) + a whisper-thin right-edge scroll rail.
 */
export function V3TopBar({
  name,
  activeChapter,
  soundEnabled,
  progressBarRef,
  mobileProgressBarRef,
  onScrollTop,
  onJumpSection,
  onToggleSound,
  onBackToLabV2,
  onEnterExhibition,
  onExitMinimal,
  onTickSound,
}: V3TopBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [menuOpen]);

  const handleNavJump = (id: string) => {
    onTickSound();
    setMenuOpen(false);
    if (id === 'v3-hero') onScrollTop();
    else onJumpSection(id);
  };

  return (
    <>
      {/* Whisper-Thin Top-Edge Horizontal Scroll Progress Hairline (Mobile) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[2px] overflow-hidden bg-[var(--v3-border)] md:hidden"
      >
        <span
          ref={mobileProgressBarRef}
          className="block h-full w-full origin-left bg-[#FF4D1C] will-change-transform"
          style={{ transform: 'scaleX(0)' }}
        />
      </div>

      {/* Transparent Floating Corner Header — Zero Full-Width Bar Background */}
      <header
        className="pointer-events-none fixed inset-x-0 top-0 z-40 px-4 pt-3.5 sm:px-10 sm:pt-6 lg:px-14"
        style={{ paddingTop: 'calc(14px + env(safe-area-inset-top, 0px))' }}
      >
        <div className="mx-auto flex max-w-[96rem] items-center justify-between gap-3">
          {/* Left Floating Wordmark */}
          <LabMagnetic strength={0.18} innerStrength={0.08} className="pointer-events-auto shrink-0">
            <button
              type="button"
              onClick={() => handleNavJump('v3-hero')}
              className="group inline-flex min-h-[40px] items-center gap-2 text-left whitespace-nowrap transition-transform duration-150 active:scale-[0.97]"
            >
              <BrandBadge variant="v3" className="h-6 w-6 shrink-0 sm:h-7 sm:w-7" />
              <span className="text-[14px] font-bold tracking-[-0.04em] text-[var(--v3-ink)] uppercase sm:text-base">
                {name}
              </span>
              <span className="font-mono text-[10px] font-semibold tracking-[0.06em] text-[#FF4D1C]">
                03
              </span>
            </button>
          </LabMagnetic>

          {/* Right Lusion Floating Pill Cluster: Audio Equalizer · Let's Talk · Menu */}
          <div className="pointer-events-auto flex shrink-0 items-center gap-2">
            <LabMagnetic strength={0.2}>
              <button
                type="button"
                onClick={onToggleSound}
                aria-pressed={soundEnabled}
                aria-label={soundEnabled ? 'Mute sound' : 'Enable sound'}
                title={soundEnabled ? 'Sound On' : 'Sound Off'}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--v3-border)] bg-[var(--v3-chrome)] text-[var(--v3-ink)] backdrop-blur-xl transition-[background-color,border-color,transform] duration-150 hover:border-[var(--v3-ink)] active:scale-[0.94]"
              >
                <span className={`v3-eq ${soundEnabled ? 'v3-eq--on' : ''}`} aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </span>
              </button>
            </LabMagnetic>

            <LabMagnetic strength={0.2} className="hidden sm:inline-flex">
              <button
                type="button"
                onClick={() => handleNavJump('v3-footer')}
                className="group inline-flex h-10 items-center gap-2 rounded-full bg-[var(--v3-ink)] px-4 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] whitespace-nowrap text-[var(--v3-bg)] transition-[background-color,color,transform] duration-200 hover:bg-[#FF4D1C] hover:text-[#070709] active:scale-[0.95]"
              >
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#FF4D1C] transition-colors group-hover:bg-[#070709]" aria-hidden="true" />
                <KineticRollText text="Let's Talk" />
              </button>
            </LabMagnetic>

            <LabMagnetic strength={0.2}>
              <button
                type="button"
                aria-expanded={menuOpen}
                aria-controls="v3-floating-menu"
                onClick={() => {
                  onTickSound();
                  setMenuOpen((prev) => !prev);
                }}
                className={`group inline-flex h-10 items-center gap-2 rounded-full border px-3.5 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] whitespace-nowrap backdrop-blur-xl transition-[background-color,color,border-color,transform] duration-150 active:scale-[0.95] sm:px-4 ${
                  menuOpen
                    ? 'border-[#FF4D1C] bg-[#FF4D1C] text-[#070709]'
                    : 'border-[var(--v3-border)] bg-[var(--v3-chrome)] text-[var(--v3-ink)] hover:border-[var(--v3-ink)]'
                }`}
              >
                <KineticRollText text={menuOpen ? 'Close' : 'Menu'} />
                {menuOpen ? (
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <span className="inline-flex items-center gap-0.5" aria-hidden="true">
                    <span className="h-1 w-1 rounded-full bg-current" />
                    <span className="h-1 w-1 rounded-full bg-current" />
                  </span>
                )}
              </button>
            </LabMagnetic>
          </div>
        </div>
      </header>

      {/* Whisper-Thin Right-Edge Vertical Scroll Progress Rail (Desktop) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-1/2 right-4 z-30 hidden h-28 w-[2px] -translate-y-1/2 overflow-hidden rounded-full bg-[var(--v3-border)] md:block lg:right-6 3xl:right-10"
      >
        <span
          ref={progressBarRef}
          className="block h-full w-full origin-top bg-[#FF4D1C] will-change-transform"
          style={{ transform: 'scaleY(0)' }}
        />
      </div>

      {/* Origin-Aware Floating Lusion Architectural Menu Panel (pixel-flush with max-w-[96rem] header) */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-[39] bg-black/28 px-4 backdrop-blur-[3px] sm:px-10 lg:px-14"
          onClick={() => setMenuOpen(false)}
        >
          <div
            className="pointer-events-none mx-auto flex max-w-[96rem] justify-end"
            style={{ paddingTop: 'calc(66px + env(safe-area-inset-top, 0px))' }}
          >
            <nav
              id="v3-floating-menu"
              aria-label="Edition 03 Navigation"
              onClick={(e) => e.stopPropagation()}
              className="v3-menu-panel pointer-events-auto w-full overflow-hidden rounded-2xl border border-white/14 bg-[#0A0A0E]/95 p-5 text-[#F4F2ED] shadow-[0_24px_64px_rgba(0,0,0,0.55)] backdrop-blur-2xl sm:mt-2 sm:w-[21.5rem]"
            >
            <div className="divide-y divide-white/10">
              {CHAPTER_LINKS.map((item) => {
                const isActive = activeChapter === item.chapter;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={isActive ? 'location' : undefined}
                    onClick={() => handleNavJump(item.id)}
                    className="group flex min-h-[52px] w-full items-center justify-between py-3 text-left transition-colors active:scale-[0.985]"
                  >
                    <span className="flex items-baseline gap-3">
                      <span
                        className={`font-mono text-[10px] tabular-nums ${
                          isActive ? 'text-[#FF4D1C]' : 'text-white/40 group-hover:text-[#FF4D1C]'
                        }`}
                      >
                        {item.index}
                      </span>
                      <span className="text-xl font-semibold tracking-[-0.03em] text-[#F4F2ED] transition-transform duration-200 group-hover:translate-x-1.5">
                        <KineticRollText text={item.label} />
                      </span>
                    </span>
                    <span
                      className={`h-1.5 w-1.5 rounded-full bg-[#FF4D1C] transition-opacity duration-200 ${
                        isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
            </div>

            <div className="mt-4 grid grid-cols-1 gap-2 border-t border-white/12 pt-4">
              <button
                type="button"
                onClick={() => {
                  onTickSound();
                  setMenuOpen(false);
                  onEnterExhibition();
                }}
                className="group flex items-center justify-between rounded-xl border border-[#2A5BFF]/45 bg-[#2A5BFF]/16 px-3.5 py-2.5 font-mono text-[10px] uppercase tracking-[0.15em] text-[#F4F2ED] transition-[background-color,transform] duration-150 hover:bg-[#2A5BFF] active:scale-[0.97]"
              >
                <span className="inline-flex items-center gap-2">
                  <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>3D Exhibition</span>
                </span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onTickSound();
                    setMenuOpen(false);
                    onBackToLabV2();
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/14 bg-white/[0.04] px-3 py-2.5 font-mono text-[10px] uppercase tracking-[0.14em] text-white/85 transition-[background-color,color,transform] duration-150 hover:bg-white/12 hover:text-white active:scale-[0.97]"
                >
                  <ArrowLeft className="h-3 w-3 text-[#FF4D1C]" aria-hidden="true" />
                  <span>Lab v2</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onExitMinimal();
                  }}
                  className="inline-flex items-center justify-center rounded-xl border border-white/12 px-3 py-2.5 font-mono text-[10px] uppercase tracking-[0.14em] text-white/70 transition-[background-color,color,transform] duration-150 hover:bg-white/10 hover:text-white active:scale-[0.97]"
                >
                  Minimal v1
                </button>
              </div>
            </div>
          </nav>
          </div>
        </div>
      )}
    </>
  );
}
