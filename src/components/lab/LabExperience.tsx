import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { usePortfolio } from '../../context/PortfolioContext';
import type { ProjectItem } from '../../data/portfolio';
import { useLabInertiaScroll } from './useLabInertiaScroll';
import { useLabReveal } from './useLabReveal';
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

export interface LabOrigin {
  x: number;
  y: number;
}

export interface LabExperienceProps {
  open: boolean;
  origin: LabOrigin;
  onClose: () => void;
}

const CLOSE_ANIMATION_MS = 560;
const INTERACTIVE_SELECTOR =
  'button, a, input, textarea, select, video, [role="button"], [data-lab-native-scroll="true"]';

export function LabExperience({ open, origin, onClose }: LabExperienceProps) {
  const { data } = usePortfolio();
  const scrollRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const progressBarRef = useRef<HTMLSpanElement>(null);
  const progressLabelRef = useRef<HTMLSpanElement>(null);
  const mobileProgressLabelRef = useRef<HTMLSpanElement>(null);
  const soundRef = useRef<LabSoundEngine | null>(null);

  const [rendered, setRendered] = useState(open);
  const [phase, setPhase] = useState<'entering' | 'open' | 'closing'>('entering');
  const [activeOrigin, setActiveOrigin] = useState<LabOrigin>(origin);
  const [introActive, setIntroActive] = useState(false);
  const [introRunKey, setIntroRunKey] = useState(0);
  const [heroRevealed, setHeroRevealed] = useState(false);
  const [activeChapter, setActiveChapter] = useState<LabChapter>('hero');
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [highlightedSkill, setHighlightedSkill] = useState<string | null>(null);
  const [inspectedProject, setInspectedProject] = useState<ProjectItem | null>(null);
  const closeTimerRef = useRef<number | null>(null);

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

  const dragStateRef = useRef({
    active: false,
    moved: false,
    isFinePointer: false,
    startedAt: 0,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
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

  const handleProgressDom = useCallback((progress: number) => {
    if (progressBarRef.current) {
      progressBarRef.current.style.transform = `scaleX(${progress.toFixed(4)})`;
    }
    const pctText = `${String(Math.round(progress * 100)).padStart(2, '0')}%`;
    if (progressLabelRef.current) {
      progressLabelRef.current.textContent = pctText;
    }
    if (mobileProgressLabelRef.current) {
      mobileProgressLabelRef.current.textContent = pctText;
    }
  }, []);

  const isActiveStage = rendered && phase !== 'closing';

  const { metricsRef, scrollToTop, scrollToElement } = useLabInertiaScroll(
    scrollRef,
    isActiveStage,
    handleProgressDom
  );

  useLabReveal(scrollRef, isActiveStage);

  // Active chapter spy for architectural top rail
  useEffect(() => {
    const root = scrollRef.current;
    if (!isActiveStage || !root || typeof IntersectionObserver === 'undefined') return;

    const chapters = Array.from(root.querySelectorAll<HTMLElement>('[data-lab-chapter]'));
    if (chapters.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        let bestId: LabChapter | null = null;
        let bestRatio = 0;
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= bestRatio) {
            bestRatio = entry.intersectionRatio;
            const id = entry.target.getAttribute('data-lab-chapter') as LabChapter | null;
            if (id) bestId = id;
          }
        }
        if (bestId) setActiveChapter(bestId);
      },
      {
        root,
        rootMargin: '-28% 0px -48% 0px',
        threshold: [0.05, 0.2, 0.5],
      }
    );

    chapters.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [isActiveStage]);

  useEffect(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }

    if (open) {
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      setActiveOrigin(origin);
      setActiveChapter('hero');
      setIntroActive(!reducedMotion);
      setHeroRevealed(reducedMotion);
      if (!reducedMotion) {
        setIntroRunKey((k) => k + 1);
      }
      setRendered(true);
      setPhase('entering');
      let raf2 = 0;
      const raf1 = window.requestAnimationFrame(() => {
        raf2 = window.requestAnimationFrame(() => {
          setPhase('open');
          scrollToTop(true);
          soundRef.current?.playOpen();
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
      soundRef.current?.playClose();
      setPhase('closing');
      closeTimerRef.current = window.setTimeout(() => {
        setRendered(false);
        setInspectedProject(null);
      }, CLOSE_ANIMATION_MS);
    }
  }, [open, origin, rendered, scrollToTop]);

  const triggerClose = useCallback(
    (e?: React.MouseEvent<HTMLButtonElement>) => {
      if (e) {
        const rect = e.currentTarget.getBoundingClientRect();
        setActiveOrigin({
          x: Math.round(rect.left + rect.width * 0.5),
          y: Math.round(rect.top + rect.height * 0.5),
        });
      }
      hoverMediaRef.current.active = false;
      setInspectedProject(null);
      onClose();
    },
    [onClose]
  );

  useEffect(() => {
    if (!rendered) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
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
  }, [rendered, inspectedProject, onClose]);

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      soundRef.current?.setEnabled(next);
      return next;
    });
  }, []);

  const handleTickSound = useCallback(() => {
    soundRef.current?.playTick();
  }, []);

  const handleCopyChime = useCallback(() => {
    soundRef.current?.playChime();
  }, []);

  const handleStagePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.button !== 0 || inspectedProject) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest(INTERACTIVE_SELECTOR)) return;

      dragStateRef.current = {
        active: true,
        moved: false,
        isFinePointer: e.pointerType === 'mouse' || e.pointerType === 'pen',
        startedAt: performance.now(),
        startX: e.clientX,
        startY: e.clientY,
        lastX: e.clientX,
        lastY: e.clientY,
      };
    },
    [inspectedProject]
  );

  const handleStagePointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active) return;

    const dx = e.clientX - drag.lastX;
    const dy = e.clientY - drag.lastY;
    const dist = Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY);
    if (dist > 6) {
      drag.moved = true;
      // Keep mobile touch scrolling 100% pure native momentum without 3D drag jitter
      if (drag.isFinePointer) {
        interactionRef.current.spinImpulseX += dx * 0.015;
        interactionRef.current.spinImpulseY += dy * 0.012;
      }
    }
    drag.lastX = e.clientX;
    drag.lastY = e.clientY;
  }, []);

  const handleStagePointerUp = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active) return;
    drag.active = false;

    const elapsedMs = performance.now() - drag.startedAt;
    if (!drag.moved && elapsedMs < 260) {
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      interactionRef.current.rippleNdcX = (e.clientX / w) * 2 - 1;
      interactionRef.current.rippleNdcY = -(e.clientY / h) * 2 + 1;
      interactionRef.current.rippleNonce += 1;
      soundRef.current?.playRipple();
    }
  }, []);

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

  const handleHoverProject = useCallback(
    (project: ProjectItem | null, moodHex?: string) => {
      if (!project || !project.imageUrl) {
        hoverMediaRef.current.active = false;
        hoverMediaRef.current.moodHex = '#FF4D1C';
        return;
      }
      hoverMediaRef.current.imageUrl = project.imageUrl;
      hoverMediaRef.current.moodHex = moodHex ?? '#FF4D1C';
      hoverMediaRef.current.active = true;
    },
    []
  );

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

  const handleIntroRevealStart = useCallback(() => {
    setHeroRevealed(true);
  }, []);

  const handleIntroComplete = useCallback(() => {
    setIntroActive(false);
  }, []);

  if (!rendered || typeof document === 'undefined') return null;

  const portalClass = [
    'lab-portal',
    phase === 'open' ? 'lab-portal--open' : '',
    phase === 'closing' ? 'lab-portal--closing' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="KST Spatial Studio — Experimental Portfolio Edition"
      className={portalClass}
      style={
        {
          '--lab-origin-x': `${activeOrigin.x}px`,
          '--lab-origin-y': `${activeOrigin.y}px`,
        } as React.CSSProperties
      }
    >
      <div className="lab-stage">
        <Suspense fallback={null}>
          <LazyLabScene3D
            active={rendered}
            preloadUrls={preloadUrls}
            scrollMetricsRef={metricsRef}
            hoverMediaRef={hoverMediaRef}
            interactionRef={interactionRef}
          />
        </Suspense>

        <div className="lab-vignette" aria-hidden="true" />
        <div className="lab-grain" aria-hidden="true" />

        <LabTopBar
          initials={data.profile.initials}
          activeChapter={activeChapter}
          soundEnabled={soundEnabled}
          hideMobileDock={Boolean(inspectedProject)}
          progressLabelRef={progressLabelRef}
          mobileProgressLabelRef={mobileProgressLabelRef}
          progressBarRef={progressBarRef}
          closeBtnRef={closeBtnRef}
          onScrollTop={() => scrollToTop(false)}
          onJumpSection={scrollToElement}
          onToggleSound={toggleSound}
          onClose={triggerClose}
          onTickSound={handleTickSound}
        />

        <div
          ref={scrollRef}
          onPointerDown={handleStagePointerDown}
          onPointerMove={handleStagePointerMove}
          onPointerUp={handleStagePointerUp}
          onPointerCancel={handleStagePointerUp}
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
            profile={data.profile}
            contact={data.contact}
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

        {introActive && (
          <LabIntroCurtain
            runKey={introRunKey}
            onRevealStart={handleIntroRevealStart}
            onComplete={handleIntroComplete}
          />
        )}
      </div>
    </div>,
    document.body
  );
}
