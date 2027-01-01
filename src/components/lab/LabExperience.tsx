import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { usePortfolio } from '../../context/PortfolioContext';
import type { ProjectItem } from '../../data/portfolio';
import { useLabInertiaScroll } from './useLabInertiaScroll';
import {
  useLabChapterSpy,
  useLabDomProgress,
  useLabReveal,
  useLabStagePointer,
} from './useLabReveal';
import type { LabSceneInteraction } from './LabScene3D';
import { LabIntroCurtain } from './LabIntroCurtain';
import { LabExitCurtain } from './LabExitCurtain';
import { LabTopBar, type LabChapter } from './LabTopBar';
import { LabLusionHero } from './LabLusionHero';
import { LabManifestoAct } from './LabManifestoAct';
import { LabWorkGallery } from './LabWorkGallery';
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
const LazyLabExhibition = lazy(() =>
  loadExhibition().then((m) => ({ default: m.LabExhibition }))
);

export interface LabExperienceProps {
  open: boolean;
  onClose: () => void;
}

const REDUCED_CLOSE_MS = 220;

export function LabExperience({ open, onClose }: LabExperienceProps) {
  const { data } = usePortfolio();
  const portalRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const soundRef = useRef<LabSoundEngine | null>(null);

  const [rendered, setRendered] = useState(open);
  const [phase, setPhase] = useState<'entering' | 'open' | 'sealing-exit' | 'closing'>('entering');
  const [worldMode, setWorldMode] = useState<'editorial' | 'world'>('editorial');
  const { vault, runVaultSwap, resetVault } = useLabVaultTransition();
  const [introActive, setIntroActive] = useState(false);
  const [exitActive, setExitActive] = useState(false);
  const [stageSealedHidden, setStageSealedHidden] = useState(false);
  const [introRunKey, setIntroRunKey] = useState(0);
  const [heroRevealed, setHeroRevealed] = useState(false);
  const [activeChapter, setActiveChapter] = useState<LabChapter>('hero');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const soundPrefRef = useRef(true);
  const [inspectedProject, setInspectedProject] = useState<ProjectItem | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  const interactionRef = useRef<LabSceneInteraction>({
    rippleNonce: 0,
    rippleNdcX: 0,
    rippleNdcY: 0,
    spinImpulseX: 0,
    spinImpulseY: 0,
  });

  if (!soundRef.current && typeof window !== 'undefined') soundRef.current = createLabSoundEngine();
  useEffect(() => () => { soundRef.current?.dispose(); soundRef.current = null; }, []);

  const galleryItems = useMemo(
    () =>
      data.projects
        .filter((p) => Boolean(p.imageUrl))
        .map((p) => ({ id: p.id, imageUrl: p.imageUrl as string })),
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
    if (worldMode !== 'editorial' || vault) return;
    exhibitionChunkPrefetched = true;
    void loadExhibition();
    setInspectedProject(null);
    soundRef.current?.playIntroRelease();
    soundRef.current?.stopAllContinuous();
    runVaultSwap('05 // Spatial Exhibition', 'Entering Museum', () => setWorldMode('world'), 460, 720);
  }, [runVaultSwap, vault, worldMode]);

  const isEditorialActive =
    rendered && phase === 'open' && worldMode === 'editorial' && !vault;

  const domProgress = useLabDomProgress(portalRef, scrollRef, soundRef);
  const { resetDomProgress } = domProgress;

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
        resetDomProgress();
        metricsRef.current.darkness = 0;
        metricsRef.current.manifestoProgress = 0;
        setActiveChapter('hero');
        setWorldMode('editorial');
        if (soundPrefRef.current) soundRef.current?.startAmbient();
      },
      410,
      700
    );
  }, [metricsRef, resetDomProgress, resetOverscroll, runVaultSwap]);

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
          resetDomProgress();
          metricsRef.current.darkness = 0;
          metricsRef.current.manifestoProgress = 0;
          portalRef.current?.focus({ preventScroll: true });
        });
      });
      return () => {
        window.cancelAnimationFrame(raf1);
        if (raf2) window.cancelAnimationFrame(raf2);
      };
    }

    if (rendered) {
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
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
  }, [metricsRef, open, rendered, resetDomProgress, resetVault, scrollToTop]);

  // Smoothly mute continuous Lab audio whenever the browser tab is backgrounded
  useEffect(() => {
    if (!rendered) return;
    const onVisibility = () => soundRef.current?.setMutedTemporarily(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      soundRef.current?.setMutedTemporarily(false);
    };
  }, [rendered]);

  const triggerClose = useCallback(() => {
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

  const handleInspectProject = useCallback((project: ProjectItem) => {
    soundRef.current?.playOpen();
    setInspectedProject(project);
  }, []);
  const handleCloseCaseStudy = useCallback(() => {
    soundRef.current?.playClose();
    setInspectedProject(null);
  }, []);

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
      ref={portalRef}
      tabIndex={-1}
      data-lab-tone="light"
      role="dialog"
      aria-modal="true"
      aria-label="KST Spatial Studio — Experimental Portfolio Edition"
      className={`${portalClass} outline-none`}
    >
      <div className={stageClass}>
        {!stageSealedHidden && worldMode !== 'world' && (
          <Suspense fallback={null}>
            <LazyLabScene3D
              active={rendered}
              galleryItems={galleryItems}
              scrollMetricsRef={metricsRef}
              interactionRef={interactionRef}
              onCollisionBump={handleTickSound}
            />
          </Suspense>
        )}

        {!stageSealedHidden && worldMode !== 'world' && (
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
              <LabLusionHero
                profile={data.profile}
                projects={data.projects}
                revealed={heroRevealed}
                onJumpSection={scrollToElement}
                onInspectProject={handleInspectProject}
                onTickSound={handleTickSound}
              />
              <LabManifestoAct scrollMetricsRef={metricsRef} />
              <LabWorkGallery
                projects={data.projects}
                onInspectProject={handleInspectProject}
                onTickSound={handleTickSound}
              />
              <LabClosingStage
                contact={data.contact}
                overscrollBarRef={domProgress.overscrollBarRef}
                overscrollLabelRef={domProgress.overscrollLabelRef}
                mobileOverscrollBarRef={domProgress.mobileOverscrollBarRef}
                mobileOverscrollLabelRef={domProgress.mobileOverscrollLabelRef}
                onEnterWorld={launchExhibition}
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
