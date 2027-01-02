import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { usePortfolio } from '../../context/PortfolioContext';
import { usePortfolioFavicon } from '../../utils/favicon';
import type { ProjectItem } from '../../data/portfolio';
import { useLabInertiaScroll } from './useLabInertiaScroll';
import { spawnLabRippleRing, useLabChapterSpy, useLabDomProgress, useLabPortalRuntime, useLabReveal, useLabStagePointer } from './useLabReveal';
import type { LabHoverMediaState, LabSceneInteraction } from './LabScene3D';
import { LabIntroCurtain } from './LabIntroCurtain';
import { LabExitCurtain } from './LabExitCurtain';
import { LabTopBar, type LabChapter } from './LabTopBar';
import { LabEditorialHero } from './LabEditorialHero';
import { LabWorkIndex } from './LabWorkIndex';
import { LabPracticeSection } from './LabPracticeSection';
import { LabClosingStage } from './LabClosingStage';
import { LabCaseStudy } from './LabCaseStudy';
import { LabTransitionCurtain, useLabVaultTransition } from './LabTransitionCurtain';
import { createLabSoundEngine, type LabSoundEngine } from './labSound';
import './labExperience.css';

const LazyLabScene3D = lazy(() =>
  import('./LabScene3D').then((m) => ({ default: m.LabScene3D }))
);

let exhibitionChunkPrefetched = false;
const loadExhibition = () => import('./exhibition/LabExhibition');
const LazyLabExhibition = lazy(() => loadExhibition().then((m) => ({ default: m.LabExhibition })));

let v3ChunkPrefetched = false;
const loadV3 = () => import('./v3/V3Experience');
const LazyV3Experience = lazy(() => loadV3().then((m) => ({ default: m.V3Experience })));
const prefetchV3 = () => {
  if (!v3ChunkPrefetched) {
    v3ChunkPrefetched = true;
    void loadV3();
  }
};

export interface LabExperienceProps {
  open: boolean;
  onClose: () => void;
}

const REDUCED_CLOSE_MS = 220;

export function LabExperience({ open, onClose }: LabExperienceProps) {
  const { data } = usePortfolio();
  const scrollRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const soundRef = useRef<LabSoundEngine | null>(null);
  const domProgress = useLabDomProgress(scrollRef, soundRef);

  const [rendered, setRendered] = useState(open);
  const [phase, setPhase] = useState<'entering' | 'open' | 'sealing-exit' | 'closing'>('entering');
  const [worldMode, setWorldMode] = useState<'editorial' | 'world' | 'v3'>('editorial');
  usePortfolioFavicon(rendered ? (worldMode === 'v3' ? 'v3' : worldMode === 'world' ? 'exhibition' : 'lab') : null);
  const { vault, runVaultSwap, resetVault } = useLabVaultTransition();
  const [introActive, setIntroActive] = useState(false);
  const [exitActive, setExitActive] = useState(false);
  const [stageSealedHidden, setStageSealedHidden] = useState(false);
  const [introRunKey, setIntroRunKey] = useState(0);
  const [heroRevealed, setHeroRevealed] = useState(false);
  const [activeChapter, setActiveChapter] = useState<LabChapter>('hero');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const soundPrefRef = useRef(true);
  const [highlightedSkill, setHighlightedSkill] = useState<string | null>(null);
  const [inspectedProject, setInspectedProject] = useState<ProjectItem | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  const hoverMediaRef = useRef<LabHoverMediaState>({ imageUrl: null, moodHex: '#FF4D1C', active: false });
  const interactionRef = useRef<LabSceneInteraction>({ rippleNonce: 0, rippleNdcX: 0, rippleNdcY: 0, spinImpulseX: 0, spinImpulseY: 0 });

  if (!soundRef.current && typeof window !== 'undefined') soundRef.current = createLabSoundEngine();
  useEffect(() => () => { soundRef.current?.dispose(); soundRef.current = null; }, []);

  const preloadUrls = useMemo(
    () => data.projects.map((p) => p.imageUrl).filter((url): url is string => Boolean(url)),
    [data.projects]
  );

  // Prefetch the lazy 3D exhibition chunk once the visitor reaches Contact
  useEffect(() => {
    if (activeChapter === 'contact' && !exhibitionChunkPrefetched) {
      exhibitionChunkPrefetched = true;
      void loadExhibition();
    }
  }, [activeChapter]);

  const launchExhibition = useCallback(() => {
    if (worldMode === 'world' || vault) return;
    exhibitionChunkPrefetched = true;
    void loadExhibition();
    hoverMediaRef.current.active = false;
    setInspectedProject(null);
    soundRef.current?.playIntroRelease();
    soundRef.current?.stopAllContinuous();
    runVaultSwap('06 // Spatial Exhibition', 'Entering Museum', () => setWorldMode('world'), 460, 720);
  }, [runVaultSwap, vault, worldMode]);

  const launchV3 = useCallback(() => {
    if (worldMode === 'v3' || vault) return;
    prefetchV3();
    hoverMediaRef.current.active = false;
    setInspectedProject(null);
    soundRef.current?.stopAllContinuous();
    setWorldMode('v3');
  }, [vault, worldMode]);

  const isEditorialActive =
    rendered && phase === 'open' && worldMode === 'editorial' && !vault;

  const { metricsRef, scrollToTop, scrollToElement, resetOverscroll } = useLabInertiaScroll(
    scrollRef,
    isEditorialActive,
    domProgress.handleProgressDom,
    launchExhibition
  );

  const handleBackFromWorld = useCallback(() => {
    soundRef.current?.playExitVault();
    runVaultSwap(
      'Returning',
      'Studio Lab',
      () => {
        resetOverscroll();
        domProgress.resetDomProgress();
        setActiveChapter('hero');
        setWorldMode('editorial');
        if (soundPrefRef.current) soundRef.current?.startAmbient();
      },
      410,
      700
    );
  }, [domProgress, resetOverscroll, runVaultSwap]);

  useLabReveal(scrollRef, isEditorialActive);
  useLabChapterSpy<LabChapter>(scrollRef, isEditorialActive, setActiveChapter);

  useEffect(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (open) {
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      setWorldMode('editorial');
      resetVault();
      setExitActive(false);
      setStageSealedHidden(false);
      setActiveChapter('hero');
      setIntroActive(!reducedMotion);
      setHeroRevealed(reducedMotion);
      if (!reducedMotion) setIntroRunKey((k) => k + 1);
      setRendered(true);
      setPhase('entering');

      const wantSound = soundPrefRef.current;
      setSoundEnabled(wantSound);
      if (wantSound) {
        soundRef.current?.setEnabled(true);
        if (reducedMotion) soundRef.current?.startAmbient();
        else soundRef.current?.startIntroScore();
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
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      hoverMediaRef.current.active = false;
      setIntroActive(false);
      resetVault();
      soundRef.current?.playExitVault();
      soundRef.current?.stopAllContinuous();

      if (reducedMotion) {
        setPhase('closing');
        closeTimerRef.current = window.setTimeout(() => {
          setRendered(false);
          setWorldMode('editorial');
          setInspectedProject(null);
        }, REDUCED_CLOSE_MS);
      } else {
        setPhase('sealing-exit');
        setExitActive(true);
      }
    }
  }, [open, rendered, resetVault, scrollToTop]);

  const triggerClose = useCallback(() => {
    hoverMediaRef.current.active = false;
    setInspectedProject(null);
    onClose();
  }, [onClose]);

  const handleCloseCaseStudy = useCallback(() => {
    soundRef.current?.playClose();
    setInspectedProject(null);
  }, []);

  useLabPortalRuntime(
    rendered,
    worldMode === 'editorial',
    Boolean(inspectedProject),
    soundRef,
    handleCloseCaseStudy,
    onClose
  );

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      soundPrefRef.current = next;
      soundRef.current?.setEnabled(next);
      if (next) soundRef.current?.playTick();
      return next;
    });
  }, []);

  const handleTickSound = useCallback(() => soundRef.current?.playTick(), []);
  const handleCopyChime = useCallback(() => soundRef.current?.playChime(), []);
  const handleRippleSound = useCallback(() => soundRef.current?.playRipple(), []);
  const handleOpenSound = useCallback(() => soundRef.current?.playOpen(), []);
  const handleCloseSound = useCallback(() => soundRef.current?.playClose(), []);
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
    spawnLabRippleRing(clientX, clientY);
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
  const handleSelectSkill = useCallback(
    (skill: string) => {
      setHighlightedSkill((prev) => (prev === skill ? null : skill));
      scrollToElement('lab-work');
    },
    [scrollToElement]
  );

  const handleIntroBeat = useCallback((i: number) => soundRef.current?.playIntroBeat(i), []);
  const handleIntroWord = useCallback((b: number, w: number, dim: boolean) => soundRef.current?.playIntroWord(b, w, dim), []);
  const handleIntroSuspenseSwell = useCallback(() => soundRef.current?.playIntroSuspenseSwell(), []);
  const handleIntroBeatAccent = useCallback(() => soundRef.current?.playIntroLock(), []);
  const handleIntroRevealStart = useCallback(() => {
    setHeroRevealed(true);
    soundRef.current?.playIntroRelease();
    soundRef.current?.startAmbient();
  }, []);
  const handleIntroComplete = useCallback(() => setIntroActive(false), []);

  const handleExitSealed = useCallback(() => {
    setStageSealedHidden(true);
    setPhase('closing');
  }, []);
  const handleExitComplete = useCallback(() => {
    setExitActive(false);
    setStageSealedHidden(false);
    setRendered(false);
    setWorldMode('editorial');
    setInspectedProject(null);
  }, []);

  if (!rendered || typeof document === 'undefined') return null;

  const isPortalShown = phase === 'open' || phase === 'sealing-exit' || (phase === 'closing' && exitActive);
  const portalClass = `lab-portal${isPortalShown ? ' lab-portal--open' : ''}${phase === 'closing' ? ' lab-portal--closing' : ''}`;
  const stageClass = `lab-stage${stageSealedHidden ? ' lab-stage--hidden' : ''}${introActive && !heroRevealed ? ' lab-stage--primed' : ''}${introActive && heroRevealed ? ' lab-stage--revealing' : ''}${phase === 'sealing-exit' ? ' lab-stage--exiting' : ''}`;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="KST Spatial Studio — Experimental Portfolio Edition"
      className={portalClass}
    >
      <div className={stageClass}>
        {!stageSealedHidden && worldMode === 'editorial' && (
          <Suspense fallback={null}>
            <LazyLabScene3D
              active={rendered}
              paused={Boolean(inspectedProject)}
              preloadUrls={preloadUrls}
              scrollMetricsRef={metricsRef}
              hoverMediaRef={hoverMediaRef}
              interactionRef={interactionRef}
            />
          </Suspense>
        )}

        {!stageSealedHidden && worldMode === 'editorial' && (
          <>
            <div className="lab-vignette" aria-hidden="true" />
            <div className="lab-grain" aria-hidden="true" />
          </>
        )}

        {!stageSealedHidden && worldMode === 'editorial' && (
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
              onEnterV3={launchV3}
              onPrefetchV3={prefetchV3}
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
                onTickSound={handleTickSound}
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
                onEnterWorld={launchExhibition}
                onEnterV3={launchV3}
                onExitLab={triggerClose}
                onCopyChime={handleCopyChime}
                onTickSound={handleTickSound}
              />
            </div>

            <div
              ref={domProgress.overscrollVeilRef}
              className="lab-overscroll-veil"
              aria-hidden="true"
            />
            <LabCaseStudy
              project={inspectedProject}
              projects={data.projects}
              onClose={handleCloseCaseStudy}
              onSelectProject={handleInspectProject}
              onTickSound={handleTickSound}
            />
          </>
        )}

        {!stageSealedHidden && worldMode === 'v3' && (
          <Suspense fallback={<div className="fixed inset-0 z-50 bg-[#040407]" />}>
            <LazyV3Experience
              data={data}
              soundEnabled={soundEnabled}
              soundRef={soundRef}
              onToggleSound={toggleSound}
              onBackToLabV2={handleBackFromWorld}
              onEnterExhibition={launchExhibition}
              onExitMinimal={triggerClose}
            />
          </Suspense>
        )}

        {!stageSealedHidden && worldMode === 'world' && (
          <Suspense
            fallback={
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#040508] font-mono text-[11px] uppercase tracking-[0.24em] text-[#9E9B94]">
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
              onTickSound={handleTickSound}
              onOpenSound={handleOpenSound}
              onCloseSound={handleCloseSound}
            />
          </Suspense>
        )}

        {vault && <LabTransitionCurtain phase={vault.phase} kicker={vault.kicker} title={vault.title} />}

        {exitActive && (
          <LabExitCurtain
            onSealed={handleExitSealed}
            onWordReveal={(wIdx) => soundRef.current?.playIntroWord(0, wIdx, false)}
            onDotReveal={(dIdx) => soundRef.current?.playIntroWord(1, dIdx, true)}
            onSuspenseSwell={handleIntroSuspenseSwell}
            onRightReveal={handleIntroBeatAccent}
            onSplitStart={() => soundRef.current?.playIntroRelease()}
            onComplete={handleExitComplete}
          />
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
