import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type TouchEvent as ReactTouchEvent,
} from 'react';
import { ArrowLeft, ArrowRight, Pause, Play, X } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import {
  fetchGitHubActivity,
  getCachedGitHubActivity,
  type GitHubActivityPayload,
} from '../../utils/githubClient';
import { trackEvent } from '../../utils/analytics';
import { usePortfolioFavicon } from '../../utils/favicon';
import { buildWrapped2026Stats } from './wrappedStats';
import { WRAPPED_SLIDES } from './wrappedThemes';
import { WrappedIntroCurtain } from './WrappedIntroCurtain';
import {
  MomentumSlide,
  PrologueSlide,
  RhythmSlide,
  ShippedSlide,
  VolumeSlide,
} from './WrappedSlides';
import {
  CraftSlide,
  FinaleSlide,
  MilestonesSlide,
  SignatureSlide,
} from './WrappedSlidesPart2';
import { WrappedEnderSlide } from './WrappedEnderSlide';
import './wrapped.css';

export interface WrappedExperienceProps {
  onClose: () => void;
}

type WrappedPhase = 'intro' | 'entering' | 'playing';

const TOTAL_SLIDES = WRAPPED_SLIDES.length;

function extractGitHubHandle(url: string | undefined, fallback = 'kurtstanleydev'): string {
  if (!url) return fallback;
  const match = /github\.com\/([a-zA-Z0-9-]+)/i.exec(url);
  return match?.[1] || fallback;
}

export function WrappedExperience({ onClose }: WrappedExperienceProps) {
  usePortfolioFavicon('wrapped');
  const { data: portfolio } = usePortfolio();
  const [phase, setPhase] = useState<WrappedPhase>('intro');
  const [slideIdx, setSlideIdx] = useState(0);
  const [slideRunNonce, setSlideRunNonce] = useState(0);
  const [isPaused, setIsPaused] = useState(() =>
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  const [activity, setActivity] = useState<GitHubActivityPayload | null>(() =>
    getCachedGitHubActivity(2026)
  );
  const [isLoadingGitHub, setIsLoadingGitHub] = useState(() => !getCachedGitHubActivity(2026));

  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const slideStageRef = useRef<HTMLDivElement>(null);
  const beginTimerRef = useRef<number | undefined>(undefined);

  const theme = WRAPPED_SLIDES[slideIdx] ?? WRAPPED_SLIDES[0];
  const isFinale = slideIdx === TOTAL_SLIDES - 1;
  const isPlaying = phase === 'playing';
  const handle = useMemo(
    () => activity?.username || extractGitHubHandle(portfolio.contact.githubUrl),
    [activity?.username, portfolio.contact.githubUrl]
  );

  // Lock background scroll, clear scrollbar gutter for edge-to-edge bleed, and update title
  useEffect(() => {
    trackEvent('wrapped_2026_opened');
    const prevOverflow = document.body.style.overflow;
    const prevGutter = document.documentElement.style.scrollbarGutter;
    const prevTitle = document.title;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.scrollbarGutter = 'auto';
    document.title = `${portfolio.profile.name} — 2026 Wrapped`;
    return () => {
      window.clearTimeout(beginTimerRef.current);
      document.body.style.overflow = prevOverflow;
      document.documentElement.style.scrollbarGutter = prevGutter;
      document.title = prevTitle;
    };
  }, [portfolio.profile.name]);

  // Fetch full 2026 calendar immediately while visitor watches the intro curtain
  useEffect(() => {
    const cached = getCachedGitHubActivity(2026);
    if (cached) {
      setActivity(cached);
      setIsLoadingGitHub(false);
      return;
    }

    let cancelled = false;
    setIsLoadingGitHub(true);
    void fetchGitHubActivity(2026)
      .then((payload) => {
        if (!cancelled) setActivity(payload);
      })
      .catch((err) => {
        console.warn('2026 Wrapped GitHub fetch failed:', err);
      })
      .finally(() => {
        if (!cancelled) setIsLoadingGitHub(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const stats = useMemo(
    () => buildWrapped2026Stats(portfolio, activity),
    [portfolio, activity]
  );

  // Warm 2026 project thumbnails right before Chapter 05 so crossfades are instant
  const preloadedThumbsRef = useRef(false);
  useEffect(() => {
    if (!isPlaying || slideIdx < 2 || preloadedThumbsRef.current) return;
    preloadedThumbsRef.current = true;
    stats.projects2026.forEach((p) => {
      if (!p.imageUrl) return;
      const img = new Image();
      img.decoding = 'async';
      img.src = p.imageUrl;
    });
  }, [isPlaying, slideIdx, stats.projects2026]);

  const handleBegin = useCallback(() => {
    if (phase !== 'intro') return;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setPhase('playing');
      setSlideIdx(0);
      setSlideRunNonce((n) => n + 1);
      return;
    }
    setPhase('entering');
    beginTimerRef.current = window.setTimeout(() => {
      setPhase('playing');
      setSlideIdx(0);
      setSlideRunNonce((n) => n + 1);
    }, 460);
  }, [phase]);

  const goToSlide = useCallback((nextIdx: number) => {
    const clamped = Math.max(0, Math.min(TOTAL_SLIDES - 1, nextIdx));
    setSlideIdx(clamped);
    setSlideRunNonce((n) => n + 1);
    if (slideStageRef.current) slideStageRef.current.scrollTop = 0;
  }, []);

  const handleNext = useCallback(() => {
    setSlideIdx((prev) => {
      if (prev >= TOTAL_SLIDES - 1) return prev;
      setSlideRunNonce((n) => n + 1);
      if (slideStageRef.current) slideStageRef.current.scrollTop = 0;
      return prev + 1;
    });
  }, []);

  const handlePrev = useCallback(() => {
    setSlideIdx((prev) => {
      if (prev <= 0) return prev;
      setSlideRunNonce((n) => n + 1);
      if (slideStageRef.current) slideStageRef.current.scrollTop = 0;
      return prev - 1;
    });
  }, []);

  const handleReplay = useCallback(() => {
    setIsPaused(false);
    goToSlide(0);
  }, [goToSlide]);

  // Keyboard support across intro & playing phases
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return;
      }

      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      if (phase === 'intro') {
        if ((e.key === 'Enter' || e.key === ' ') && !target?.closest('button, a')) {
          e.preventDefault();
          handleBegin();
        }
        return;
      }

      if (phase !== 'playing') return;

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNext();
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
        return;
      }
      if (e.key === ' ' && !target?.closest('button, a')) {
        e.preventDefault();
        setIsPaused((p) => !p);
        return;
      }
      if (/^[0-9]$/.test(e.key)) {
        const num = e.key === '0' ? 9 : Number(e.key) - 1;
        if (num < TOTAL_SLIDES) {
          e.preventDefault();
          goToSlide(num);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, onClose, handleBegin, handleNext, handlePrev, goToSlide]);

  const handleStageClick = useCallback(
    (e: ReactMouseEvent<HTMLDivElement>) => {
      if (!isPlaying) return;
      const target = e.target instanceof Element ? e.target : null;
      if (target?.closest('a, button, [data-wrapped-interactive="true"]')) return;
      if (window.getSelection()?.toString()) return;

      const rect = e.currentTarget.getBoundingClientRect();
      const relX = (e.clientX - rect.left) / Math.max(rect.width, 1);
      if (relX < 0.28) handlePrev();
      else if (!isFinale) handleNext();
    },
    [isPlaying, handleNext, handlePrev, isFinale]
  );

  const handleTouchStart = useCallback((e: ReactTouchEvent<HTMLDivElement>) => {
    const t = e.touches[0];
    if (!t) return;
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  }, []);

  const handleTouchEnd = useCallback(
    (e: ReactTouchEvent<HTMLDivElement>) => {
      if (!isPlaying) return;
      const start = touchStartRef.current;
      touchStartRef.current = null;
      const t = e.changedTouches[0];
      if (!start || !t) return;
      const dx = t.clientX - start.x;
      const dy = t.clientY - start.y;
      if (Math.abs(dx) < 46 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
      if (dx < 0) handleNext();
      else handlePrev();
    },
    [isPlaying, handleNext, handlePrev]
  );

  const shellBg = phase === 'intro' ? '#070709' : theme.bg;
  const shellInk = phase === 'intro' ? '#F5F2EB' : theme.ink;
  const atmosphereGlow =
    phase === 'intro'
      ? 'radial-gradient(58% 48% at 50% 42%, rgba(245, 242, 235, 0.055), transparent 72%)'
      : `radial-gradient(64% 58% at 82% 18%, ${theme.glow}, transparent 70%)`;

  const slideProps = {
    stats,
    theme,
    profileName: portfolio.profile.name,
    handle,
    isLoadingGitHub,
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${portfolio.profile.name} 2026 Wrapped`}
      className="wrapped-shell"
      style={{ backgroundColor: shellBg, color: shellInk }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Subtle single-point studio light wash (zero grid lines, zero clutter) */}
      <div
        aria-hidden="true"
        className="wrapped-atmosphere"
        style={{ backgroundImage: atmosphereGlow }}
      />

      {!isPlaying ? (
        <WrappedIntroCurtain
          isLeaving={phase === 'entering'}
          onBegin={handleBegin}
          onClose={onClose}
        />
      ) : (
        <>
          {/* Whisper-thin segmented progress hairlines + minimal editorial header */}
          <header className="relative z-20 mx-auto w-full max-w-5xl px-5 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-10 sm:pt-6 2xl:max-w-[1200px] 3xl:max-w-[1320px]">
            <div
              className="grid gap-1.5"
              style={{ gridTemplateColumns: `repeat(${TOTAL_SLIDES}, minmax(0, 1fr))` }}
              role="tablist"
              aria-label="2026 Wrapped chapters"
            >
              {WRAPPED_SLIDES.map((s, idx) => {
                const isPast = idx < slideIdx;
                const isActive = idx === slideIdx;
                const shouldAutoRun = isActive && !isFinale;
                return (
                  <button
                    key={s.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={`Chapter ${s.chapter}: ${s.label}`}
                    onClick={() => goToSlide(idx)}
                    className="py-2 focus-visible:outline-2 focus-visible:outline-offset-2"
                  >
                    <span
                      className="block h-[2px] w-full overflow-hidden rounded-full"
                      style={{ backgroundColor: theme.progressTrack }}
                    >
                      {isPast ? (
                        <span
                          className="block h-full w-full"
                          style={{ backgroundColor: theme.progressFill }}
                        />
                      ) : shouldAutoRun ? (
                        <span
                          key={`${s.id}-${slideRunNonce}`}
                          onAnimationEnd={handleNext}
                          className={`wrapped-progress-active block h-full w-full ${
                            isPaused ? 'wrapped-progress-paused' : ''
                          }`}
                          style={{
                            backgroundColor: theme.progressFill,
                            animationDuration: `${s.durationMs}ms`,
                          }}
                        />
                      ) : isActive ? (
                        <span
                          className="block h-full w-full"
                          style={{ backgroundColor: theme.progressFill }}
                        />
                      ) : null}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-1 flex items-center justify-between gap-3">
              <span
                className="font-mono text-[11px] uppercase tracking-[0.16em] tabular-nums"
                style={{ color: theme.muted }}
              >
                {portfolio.profile.name} · {theme.chapter} / {String(TOTAL_SLIDES).padStart(2, '0')}
              </span>

              <div className="flex items-center gap-3">
                {!isFinale && (
                  <button
                    type="button"
                    onClick={() => setIsPaused((p) => !p)}
                    aria-label={isPaused ? 'Resume story playback' : 'Pause story playback'}
                    title={isPaused ? 'Resume (Space)' : 'Pause (Space)'}
                    className="inline-flex h-8 w-8 items-center justify-center transition-opacity hover:opacity-100"
                    style={{ color: theme.ink, opacity: 0.65 }}
                  >
                    {isPaused ? (
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close 2026 Wrapped and return to portfolio"
                  title="Close (Esc)"
                  className="inline-flex h-8 items-center gap-1 font-mono text-[11px] uppercase tracking-[0.14em] transition-opacity hover:opacity-100"
                  style={{ color: theme.ink, opacity: 0.65 }}
                >
                  <span className="hidden sm:inline">Close</span>
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </header>

          {/* Uncluttered editorial story stage */}
          <main
            ref={slideStageRef}
            onClick={handleStageClick}
            className="no-scrollbar relative z-10 mx-auto flex min-h-0 w-full max-w-5xl flex-1 cursor-pointer overflow-y-auto px-5 py-4 sm:px-10 sm:py-6 2xl:max-w-[1200px] 3xl:max-w-[1320px]"
          >
            <div key={`${theme.id}-${slideRunNonce}`} className="flex min-h-full w-full flex-col">
              {slideIdx === 0 && <PrologueSlide {...slideProps} />}
              {slideIdx === 1 && <VolumeSlide {...slideProps} />}
              {slideIdx === 2 && <MomentumSlide {...slideProps} />}
              {slideIdx === 3 && <RhythmSlide {...slideProps} />}
              {slideIdx === 4 && <ShippedSlide {...slideProps} />}
              {slideIdx === 5 && <CraftSlide {...slideProps} />}
              {slideIdx === 6 && <MilestonesSlide {...slideProps} />}
              {slideIdx === 7 && <SignatureSlide {...slideProps} />}
              {slideIdx === 8 && (
                <WrappedEnderSlide {...slideProps} onContinueToKeepsake={handleNext} />
              )}
              {slideIdx === 9 && (
                <FinaleSlide {...slideProps} onReplay={handleReplay} onExit={onClose} />
              )}
            </div>
          </main>

          {/* Minimal borderless ghost navigation footer */}
          <footer className="relative z-20 mx-auto flex w-full max-w-5xl items-center justify-between px-5 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:px-10 sm:pb-6 2xl:max-w-[1200px] 3xl:max-w-[1320px]">
            <button
              type="button"
              onClick={handlePrev}
              disabled={slideIdx === 0}
              aria-label="Previous chapter"
              className="inline-flex min-h-[38px] items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] opacity-65 transition-opacity hover:opacity-100 disabled:pointer-events-none disabled:opacity-0"
              style={{ color: theme.ink }}
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Previous</span>
            </button>

            <button
              type="button"
              onClick={handleNext}
              disabled={isFinale}
              aria-label="Next chapter"
              className="inline-flex min-h-[38px] items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] opacity-80 transition-opacity hover:opacity-100 disabled:pointer-events-none disabled:opacity-0"
              style={{ color: theme.ink }}
            >
              <span>Next</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </footer>
        </>
      )}
    </div>
  );
}
