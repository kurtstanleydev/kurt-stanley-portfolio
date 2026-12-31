import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { usePortfolio } from '../../context/PortfolioContext';
import type { ProjectItem } from '../../data/portfolio';
import { useLabInertiaScroll } from './useLabInertiaScroll';
import { useLabChapterSpy, useLabDomProgress, useLabReveal, useLabStagePointer } from './useLabReveal';
import type { LabHoverMediaState, LabSceneInteraction } from './LabScene3D';
import { LabIntroCurtain } from './LabIntroCurtain';
import { LabTopBar, type LabChapter } from './LabTopBar';
import { LabEditorialHero } from './LabEditorialHero';
import { LabWorkIndex } from './LabWorkIndex';
import { LabPracticeSection } from './LabPracticeSection';
import { LabClosingStage } from './LabClosingStage';
import { LabCaseStudy } from './LabCaseStudy';
import { createLabSoundEngine, type LabSoundEngine } from './labSound';
import './labExperience.css';

const LazyLabScene3D = lazy(() =>
  import('./LabScene3D').then((m) => ({ default: m.LabScene3D }))
);

let exhibitionChunkPrefetched = false;
const loadExhibition = () => import('./exhibition/LabExhibition');
const LazyLabExhibition = lazy(() =>
  loadExhibition().then((m) => ({ default: m.LabExhibition }))
);

export interface LabExperienceProps {
  open: boolean;
  onClose: () => void;
}

const CLOSE_ANIMATION_MS = 480;
const WORLD_WARP_MS = 340;

export function LabExperience({ open, onClose }: LabExperienceProps) {
  const { data } = usePortfolio();
  const scrollRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const soundRef = useRef<LabSoundEngine | null>(null);
  const domProgress = useLabDomProgress(scrollRef, soundRef);

  const [rendered, setRendered] = useState(open);
  const [phase, setPhase] = useState<'entering' | 'open' | 'closing'>('entering');
  const [worldMode, setWorldMode] = useState<'editorial' | 'warping' | 'world'>('editorial');
  const [introActive, setIntroActive] = useState(false);
  const [introRunKey, setIntroRunKey] = useState(0);
  const [heroRevealed, setHeroRevealed] = useState(false);
  const [activeChapter, setActiveChapter] = useState<LabChapter>('hero');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const soundPrefRef = useRef(true);
  const [highlightedSkill, setHighlightedSkill] = useState<string | null>(null);
  const [inspectedProject, setInspectedProject] = useState<ProjectItem | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const warpTimerRef = useRef<number | null>(null);

  const hoverMediaRef = useRef<LabHoverMediaState>({
    imageUrl: null,
    moodHex: '#FF4D1C',
    active: false,
  });

  const interactionRef = useRef<LabSceneInteraction>({
    rippleNonce: 0,
    rippleNdcX: 0,
    rippleNdcY: 0,
    spinImpulseX: 0,
    spinImpulseY: 0,
  });

  if (!soundRef.current && typeof window !== 'undefined') {
    soundRef.current = createLabSoundEngine();
  }

  useEffect(() => {
    return () => {
      soundRef.current?.dispose();
      soundRef.current = null;
    };
  }, []);

  const preloadUrls = useMemo(
    () =>
      data.projects
        .map((p) => p.imageUrl)
        .filter((url): url is string => Boolean(url)),
    [data.projects]
  );

  // Prefetch the lazy 3D exhibition chunk once the visitor reaches Contact
  useEffect(() => {
    if (activeChapter === 'contact' && !exhibitionChunkPrefetched) {
      exhibitionChunkPrefetched = true;
      void loadExhibition();
    }
  }, [activeChapter]);

  const launchDrivingWorld = useCallback(() => {
    setWorldMode((prev) => {
      if (prev !== 'editorial') return prev;
      exhibitionChunkPrefetched = true;
      void loadExhibition();
      hoverMediaRef.current.active = false;
      setInspectedProject(null);
      soundRef.current?.playIntroRelease();
      soundRef.current?.stopAllContinuous();
      if (warpTimerRef.current !== null) window.clearTimeout(warpTimerRef.current);
      warpTimerRef.current = window.setTimeout(() => {
        setWorldMode('world');
      }, WORLD_WARP_MS);
      return 'warping';
    });
  }, []);

  const isEditorialActive = rendered && phase !== 'closing' && worldMode === 'editorial';

  const { metricsRef, scrollToTop, scrollToElement, resetOverscroll } = useLabInertiaScroll(
    scrollRef,
    isEditorialActive,
    domProgress.handleProgressDom,
    launchDrivingWorld
  );

  const handleBackFromWorld = useCallback(() => {
    if (warpTimerRef.current !== null) {
      window.clearTimeout(warpTimerRef.current);
      warpTimerRef.current = null;
    }
    resetOverscroll();
    if (scrollRef.current) scrollRef.current.style.transform = '';
    setActiveChapter('hero');
    setWorldMode('editorial');
    if (soundPrefRef.current) {
      soundRef.current?.startAmbient();
    }
  }, [resetOverscroll]);

  useLabReveal(scrollRef, isEditorialActive);
  useLabChapterSpy<LabChapter>(scrollRef, isEditorialActive, setActiveChapter);

  useEffect(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (warpTimerRef.current !== null) {
      window.clearTimeout(warpTimerRef.current);
      warpTimerRef.current = null;
    }

    if (open) {
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      setWorldMode('editorial');
      setActiveChapter('hero');
      setIntroActive(!reducedMotion);
      setHeroRevealed(reducedMotion);
      if (!reducedMotion) {
        setIntroRunKey((k) => k + 1);
      }
      setRendered(true);
      setPhase('entering');

      const wantSound = soundPrefRef.current;
      setSoundEnabled(wantSound);
      if (wantSound) {
        soundRef.current?.setEnabled(true);
        if (reducedMotion) {
          soundRef.current?.startAmbient();
        } else {
          soundRef.current?.startIntroScore();
        }
      }

      let raf2 = 0;
      const raf1 = window.requestAnimationFrame(() => {
        raf2 = window.requestAnimationFrame(() => {
          setPhase('open');
          scrollToTop(true);
          closeBtnRef.current?.focus({ preventScroll: true });
        });
      });
      return () => {
        window.cancelAnimationFrame(raf1);
        if (raf2) window.cancelAnimationFrame(raf2);
      };
    }

    if (rendered) {
      hoverMediaRef.current.active = false;
      setIntroActive(false);
      setWorldMode('editorial');
      soundRef.current?.playClose();
      soundRef.current?.stopAllContinuous();
      setPhase('closing');
      closeTimerRef.current = window.setTimeout(() => {
        setRendered(false);
        setInspectedProject(null);
      }, CLOSE_ANIMATION_MS);
    }
  }, [open, rendered, scrollToTop]);

  // Smoothly mute continuous Lab audio whenever the browser tab is backgrounded
  useEffect(() => {
    if (!rendered) return;
    const onVisibility = () => {
      soundRef.current?.setMutedTemporarily(document.hidden);
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      soundRef.current?.setMutedTemporarily(false);
    };
  }, [rendered]);

  const triggerClose = useCallback(() => {
    hoverMediaRef.current.active = false;
    setInspectedProject(null);
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (!rendered) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || worldMode === 'world') return;
      e.preventDefault();
      if (inspectedProject) {
        soundRef.current?.playClose();
        setInspectedProject(null);
      } else {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [rendered, inspectedProject, worldMode, onClose]);

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      soundPrefRef.current = next;
      soundRef.current?.setEnabled(next);
      return next;
    });
  }, []);

  const handleTickSound = useCallback(() => soundRef.current?.playTick(), []);
  const handleCopyChime = useCallback(() => soundRef.current?.playChime(), []);
  const handleRippleSound = useCallback(() => soundRef.current?.playRipple(), []);

  const stagePointer = useLabStagePointer(
    Boolean(inspectedProject) || worldMode !== 'editorial',
    interactionRef,
    handleRippleSound
  );

  const handleMobileMoodChange = useCallback((moodHex: string) => {
    hoverMediaRef.current.moodHex = moodHex;
  }, []);
  const handleMobileSpin = useCallback((dx: number, dy = 0) => {
    interactionRef.current.spinImpulseX += dx;
    interactionRef.current.spinImpulseY += dy;
  }, []);
  const handleMobileRipple = useCallback((clientX: number, clientY: number) => {
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    interactionRef.current.rippleNdcX = (clientX / w) * 2 - 1;
    interactionRef.current.rippleNdcY = -(clientY / h) * 2 + 1;
    interactionRef.current.rippleNonce += 1;
    soundRef.current?.playRipple();
  }, []);

  const handleHoverProject = useCallback((project: ProjectItem | null, moodHex?: string) => {
    if (!project || !project.imageUrl) {
      hoverMediaRef.current.active = false;
      hoverMediaRef.current.moodHex = '#FF4D1C';
      return;
    }
    hoverMediaRef.current.imageUrl = project.imageUrl;
    hoverMediaRef.current.moodHex = moodHex ?? '#FF4D1C';
    hoverMediaRef.current.active = true;
  }, []);

  const handleInspectProject = useCallback((project: ProjectItem) => {
    hoverMediaRef.current.active = false;
    soundRef.current?.playOpen();
    setInspectedProject(project);
  }, []);
  const handleCloseCaseStudy = useCallback(() => {
    soundRef.current?.playClose();
    setInspectedProject(null);
  }, []);
  const handleSelectSkill = useCallback(
    (skill: string) => {
      setHighlightedSkill((prev) => (prev === skill ? null : skill));
      scrollToElement('lab-work');
    },
    [scrollToElement]
  );

  const handleIntroBeat = useCallback((i: number) => soundRef.current?.playIntroBeat(i), []);
  const handleIntroWord = useCallback(
    (b: number, w: number, dim: boolean) => soundRef.current?.playIntroWord(b, w, dim),
    []
  );
  const handleIntroSuspenseSwell = useCallback(
    () => soundRef.current?.playIntroSuspenseSwell(),
    []
  );
  const handleIntroBeatAccent = useCallback(() => soundRef.current?.playIntroLock(), []);
  const handleIntroRevealStart = useCallback(() => {
    setHeroRevealed(true);
    soundRef.current?.playIntroRelease();
    soundRef.current?.startAmbient();
  }, []);
  const handleIntroComplete = useCallback(() => setIntroActive(false), []);

  if (!rendered || typeof document === 'undefined') return null;

  const portalClass = [
    'lab-portal',
    phase === 'open' ? 'lab-portal--open' : '',
    phase === 'closing' ? 'lab-portal--closing' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const stageClass = [
    'lab-stage',
    introActive && !heroRevealed ? 'lab-stage--primed' : '',
    introActive && heroRevealed ? 'lab-stage--revealing' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="KST Spatial Studio — Experimental Portfolio Edition"
      className={portalClass}
    >
      <div className={stageClass}>
        {worldMode !== 'world' && (
          <Suspense fallback={null}>
            <LazyLabScene3D
              active={rendered}
              preloadUrls={preloadUrls}
              scrollMetricsRef={metricsRef}
              hoverMediaRef={hoverMediaRef}
              interactionRef={interactionRef}
            />
          </Suspense>
        )}

        <div className="lab-vignette" aria-hidden="true" />
        <div className="lab-grain" aria-hidden="true" />

        {worldMode !== 'world' && (
          <>
            <LabTopBar
              initials={data.profile.initials}
              activeChapter={activeChapter}
              soundEnabled={soundEnabled}
              hideMobileDock={Boolean(inspectedProject)}
              progressLabelRef={domProgress.progressLabelRef}
              mobileProgressLabelRef={domProgress.mobileProgressLabelRef}
              progressBarRef={domProgress.progressBarRef}
              closeBtnRef={closeBtnRef}
              onScrollTop={() => scrollToTop(false)}
              onJumpSection={scrollToElement}
              onToggleSound={toggleSound}
              onClose={triggerClose}
              onTickSound={handleTickSound}
            />

            <div
              ref={scrollRef}
              onPointerDown={stagePointer.onPointerDown}
              onPointerMove={stagePointer.onPointerMove}
              onPointerUp={stagePointer.onPointerUp}
              onPointerCancel={stagePointer.onPointerUp}
              className="lab-scroll"
            >
              <LabEditorialHero
                profile={data.profile}
                projects={data.projects}
                revealed={heroRevealed}
                scrollMetricsRef={metricsRef}
                onJumpSection={scrollToElement}
                onInspectProject={handleInspectProject}
                onHeroSpin={handleMobileSpin}
                onHeroRipple={handleMobileRipple}
              />

              <LabWorkIndex
                projects={data.projects}
                highlightedSkill={highlightedSkill}
                scrollMetricsRef={metricsRef}
                onClearSkill={() => setHighlightedSkill(null)}
                onHoverProject={handleHoverProject}
                onInspectProject={handleInspectProject}
                onMobileMoodChange={handleMobileMoodChange}
                onMobileSwipeSpin={handleMobileSpin}
                onTickSound={handleTickSound}
              />

              <LabPracticeSection
                services={data.services}
                experience={data.experience}
                skills={data.skills}
                highlightedSkill={highlightedSkill}
                onSelectSkill={handleSelectSkill}
                onTickSound={handleTickSound}
              />

              <LabClosingStage
                contact={data.contact}
                overscrollBarRef={domProgress.overscrollBarRef}
                overscrollLabelRef={domProgress.overscrollLabelRef}
                mobileOverscrollBarRef={domProgress.mobileOverscrollBarRef}
                mobileOverscrollLabelRef={domProgress.mobileOverscrollLabelRef}
                onEnterWorld={launchDrivingWorld}
                onExitLab={triggerClose}
                onCopyChime={handleCopyChime}
              />
            </div>

            <LabCaseStudy
              project={inspectedProject}
              projects={data.projects}
              onClose={handleCloseCaseStudy}
              onSelectProject={handleInspectProject}
            />
          </>
        )}

        {worldMode === 'warping' && (
          <div className="lab-world-warp" aria-hidden="true">
            <span className="font-mono text-[11px] uppercase tracking-[0.28em] text-[#FF4D1C]">
              Entering 3D Exhibition
            </span>
          </div>
        )}

        {worldMode === 'world' && (
          <Suspense
            fallback={
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#050508] font-mono text-[11px] uppercase tracking-[0.24em] text-[#9E9B94]">
                Preparing Exhibition…
              </div>
            }
          >
            <LazyLabExhibition
              data={data}
              soundEnabled={soundEnabled}
              onToggleSound={toggleSound}
              onBackToLab={handleBackFromWorld}
              onExitMinimal={triggerClose}
            />
          </Suspense>
        )}

        {introActive && (
          <LabIntroCurtain
            runKey={introRunKey}
            onBeat={handleIntroBeat}
            onWordReveal={handleIntroWord}
            onSuspenseSwell={handleIntroSuspenseSwell}
            onBeatAccent={handleIntroBeatAccent}
            onRevealStart={handleIntroRevealStart}
            onComplete={handleIntroComplete}
          />
        )}
      </div>
    </div>,
    document.body
  );
}
