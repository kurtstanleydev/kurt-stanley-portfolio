import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import type { PortfolioData, ProjectItem } from '../../../data/portfolio';
import { LabCaseStudy } from '../LabCaseStudy';
import type { LabSoundEngine } from '../labSound';
import { useLabInertiaScroll } from '../useLabInertiaScroll';
import { spawnLabRippleRing } from '../useLabReveal';
import { useV3ScrollReveal } from '../labKinetic';
import { V3IntroCurtain } from './V3IntroCurtain';
import { V3Scene3D, type V3SceneInteraction, type V3ScrollState } from './V3Scene3D';
import { V3TopBar, type V3Chapter } from './V3TopBar';
import { V3Hero } from './V3Hero';
import { V3Manifesto } from './V3Manifesto';
import { V3WorkGallery } from './V3WorkGallery';
import { V3Footer } from './V3Footer';
import type { V3PhysicsMode } from './v3PhysicsCluster';
import './v3Experience.css';

export interface V3ExperienceProps {
  data: PortfolioData;
  soundEnabled: boolean;
  soundRef: RefObject<LabSoundEngine | null>;
  onToggleSound: () => void;
  onBackToLabV2: () => void;
  onEnterExhibition: () => void;
  onExitMinimal: () => void;
}

function smoothstep(e0: number, e1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - e0) / Math.max(0.0001, e1 - e0)));
  return t * t * (3 - 2 * t);
}

const INTERACTIVE_SELECTOR =
  'button, a, input, textarea, select, video, [role="button"], [data-lab-native-scroll="true"]';

export function V3Experience({
  data,
  soundEnabled,
  soundRef,
  onToggleSound,
  onBackToLabV2,
  onEnterExhibition,
  onExitMinimal,
}: V3ExperienceProps) {
  const shellRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLSpanElement>(null);
  const mobileProgressBarRef = useRef<HTMLSpanElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  const cursorTextRef = useRef<HTMLSpanElement>(null);

  const [introActive, setIntroActive] = useState(
    () => typeof window !== 'undefined' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  const [revealed, setRevealed] = useState(!introActive);
  const [activeChapter, setActiveChapter] = useState<V3Chapter>('hero');
  const [physicsMode, setPhysicsMode] = useState<V3PhysicsMode>('magnetic');
  const [inspectedProject, setInspectedProject] = useState<ProjectItem | null>(null);

  const scrollStateRef = useRef<V3ScrollState>({ progress: 0, velocity: 0, darkness: 0, cobalt: 0, workWeight: 0, manifestoProgress: 0 });
  const interactionRef = useRef<V3SceneInteraction>({ blastNonce: 0, blastNdcX: 0, blastNdcY: 0, blastPower: 1, touchActive: false, touchNdcX: 0, touchNdcY: 0, touchUvX: 0.5, touchUvY: 0.5, touchMovedAt: 0 });

  const galleryItems = useMemo(
    () => data.projects.filter((p) => Boolean(p.imageUrl)).map((p) => ({ id: p.id, imageUrl: p.imageUrl as string })),
    [data.projects]
  );

  const onTickSound = useCallback(() => soundRef.current?.playTick(), [soundRef]);
  const onRippleSound = useCallback(() => soundRef.current?.playRipple(), [soundRef]);
  const onOpenSound = useCallback(() => soundRef.current?.playOpen(), [soundRef]);
  const onCloseSound = useCallback(() => soundRef.current?.playClose(), [soundRef]);
  const onCopyChime = useCallback(() => soundRef.current?.playChime(), [soundRef]);
  const onScrollMood = useCallback(
    (progress: number, velocity: number) => soundRef.current?.setScrollMood(progress, velocity, 0),
    [soundRef]
  );

  useEffect(() => {
    if (introActive) soundRef.current?.startIntroScore();
    else soundRef.current?.startAmbient();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Escape closes Case Study first, otherwise steps cleanly back to Lab v2
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || introActive) return;
      e.preventDefault();
      e.stopPropagation();
      if (inspectedProject) {
        onCloseSound();
        setInspectedProject(null);
      } else {
        onBackToLabV2();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [inspectedProject, introActive, onBackToLabV2, onCloseSound]);

  // Smooth desktop Lusion cursor ring (0 React re-renders, sleeps when cursor settles)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let tx = -100;
    let ty = -100;
    let cx = -100;
    let cy = -100;
    let rafId = 0;

    const tick = () => {
      rafId = 0;
      const dx = tx - cx;
      const dy = ty - cy;
      if (Math.abs(dx) < 0.15 && Math.abs(dy) < 0.15) {
        cx = tx;
        cy = ty;
      } else {
        cx += dx * 0.22;
        cy += dy * 0.22;
        rafId = window.requestAnimationFrame(tick);
      }
      if (cursorRef.current) {
        cursorRef.current.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`;
      }
    };

    const onMove = (e: PointerEvent) => {
      tx = e.clientX;
      ty = e.clientY;
      const target = e.target as HTMLElement | null;
      const cursorEl = target?.closest<HTMLElement>('[data-v3-cursor]');
      const mode = cursorEl?.dataset.v3Cursor ?? '';
      const label = cursorEl?.dataset.v3CursorLabel ?? (mode === 'view' ? 'VIEW' : '');
      if (cursorRef.current) {
        if (cursorRef.current.dataset.mode !== mode) {
          cursorRef.current.dataset.mode = mode;
        }
        if (cursorTextRef.current && cursorTextRef.current.textContent !== label) {
          cursorTextRef.current.textContent = label;
        }
      }
      if (rafId === 0) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onMove);
    };
  }, []);

  // Cached chapter layout bounds (re-measured only on resize / section height change, zero querySelector per frame)
  const chapterBoundsRef = useRef({
    vh: 1,
    pTop: 0,
    pHeight: 0,
    hasPhilo: false,
    wTop: 0,
    wHeight: 0,
    hasWork: false,
    fTop: 0,
    hasFooter: false,
  });

  useEffect(() => {
    const sc = scrollRef.current;
    if (!sc) return;
    const philo = sc.querySelector<HTMLElement>('#v3-philosophy');
    const work = sc.querySelector<HTMLElement>('#v3-work');
    const footer = sc.querySelector<HTMLElement>('#v3-footer');

    const measure = () => {
      const b = chapterBoundsRef.current;
      b.vh = Math.max(1, sc.clientHeight);
      b.hasPhilo = Boolean(philo);
      if (philo) {
        b.pTop = philo.offsetTop;
        b.pHeight = philo.offsetHeight;
      }
      b.hasWork = Boolean(work);
      if (work) {
        b.wTop = work.offsetTop;
        b.wHeight = work.offsetHeight;
      }
      b.hasFooter = Boolean(footer);
      if (footer) {
        b.fTop = footer.offsetTop;
      }
    };

    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(sc);
    if (philo) ro?.observe(philo);
    if (work) ro?.observe(work);
    if (footer) ro?.observe(footer);
    window.addEventListener('resize', measure, { passive: true });
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  const handleProgressDom = useCallback(
    (progress: number, velocity: number) => {
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleY(${progress.toFixed(4)})`;
      }
      if (mobileProgressBarRef.current) {
        mobileProgressBarRef.current.style.transform = `scaleX(${progress.toFixed(4)})`;
      }

      const sc = scrollRef.current;
      if (sc) {
        const b = chapterBoundsRef.current;
        const vh = b.vh;
        const scrollTop = sc.scrollTop;
        const centerY = scrollTop + vh * 0.5;

        let darkness = 0;
        let cobalt = 0;
        let workWeight = 0;
        let maniProg = 0;

        if (b.hasPhilo) {
          const pTop = b.pTop;
          const pEnd = pTop + b.pHeight;
          const span = Math.min(360, vh * 0.44);
          darkness =
            smoothstep(pTop - span * 0.4, pTop + span * 0.6, centerY) *
            (1 - smoothstep(pEnd - span * 0.6, pEnd + span * 0.4, centerY));
          maniProg = Math.max(0, Math.min(1, (scrollTop - pTop) / Math.max(1, b.pHeight - vh)));
        }

        if (b.hasWork) {
          const wTop = b.wTop;
          const wEnd = wTop + b.wHeight;
          const span = Math.min(340, vh * 0.42);
          workWeight =
            smoothstep(wTop - span * 0.5, wTop + span * 0.5, centerY) *
            (1 - smoothstep(wEnd - span * 0.5, wEnd + span * 0.5, centerY));
        }

        if (b.hasFooter) {
          const span = Math.min(380, vh * 0.46);
          cobalt = smoothstep(b.fTop - span * 0.45, b.fTop + span * 0.55, centerY);
        }

        scrollStateRef.current.progress = progress;
        scrollStateRef.current.velocity = velocity;
        scrollStateRef.current.darkness = darkness;
        scrollStateRef.current.cobalt = cobalt;
        scrollStateRef.current.workWeight = workWeight;
        scrollStateRef.current.manifestoProgress = maniProg;

        const tone = cobalt >= 0.45 ? 'cobalt' : darkness >= 0.45 ? 'dark' : 'light';
        if (shellRef.current && shellRef.current.dataset.v3Tone !== tone) {
          shellRef.current.dataset.v3Tone = tone;
        }

        const nextChap: V3Chapter =
          cobalt >= 0.35
            ? 'footer'
            : workWeight >= 0.35
              ? 'work'
              : darkness >= 0.35
                ? 'philosophy'
                : 'hero';
        setActiveChapter((prev) => (prev === nextChap ? prev : nextChap));
      }

      onScrollMood(progress, velocity);
    },
    [onScrollMood]
  );

  const { scrollToTop, scrollToElement } = useLabInertiaScroll(
    scrollRef,
    !inspectedProject,
    handleProgressDom
  );
  useV3ScrollReveal(scrollRef, `${revealed}`);

  const handleUiFluidKick = useCallback((clientX: number, clientY: number, power = 0.45) => {
    const ref = interactionRef.current;
    ref.blastNdcX = (clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    ref.blastNdcY = -(clientY / Math.max(1, window.innerHeight)) * 2 + 1;
    ref.blastPower = power;
    ref.blastNonce += 1;
  }, []);

  const handleJumpSection = useCallback(
    (id: string) => {
      const offset = id === 'v3-footer' || id === 'v3-philosophy' ? 0 : 48;
      scrollToElement(id, offset);
    },
    [scrollToElement]
  );

  const fireBlastAt = useCallback(
    (clientX: number, clientY: number, power = 1.0) => {
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      interactionRef.current.blastNdcX = (clientX / w) * 2 - 1;
      interactionRef.current.blastNdcY = -(clientY / h) * 2 + 1;
      interactionRef.current.blastPower = power;
      interactionRef.current.blastNonce += 1;
      spawnLabRippleRing(clientX, clientY);
      onRippleSound();
    },
    [onRippleSound]
  );

  const handleStageClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest(INTERACTIVE_SELECTOR)) return;
      fireBlastAt(e.clientX, e.clientY, 1.0);
    },
    [fireBlastAt]
  );

  const handleScatterBurst = useCallback(() => {
    fireBlastAt(window.innerWidth * 0.5, window.innerHeight * 0.42, 1.45);
  }, [fireBlastAt]);

  const handleTouchDrag3D = useCallback((clientX: number, clientY: number) => {
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    interactionRef.current.touchActive = true;
    interactionRef.current.touchNdcX = (clientX / w) * 2 - 1;
    interactionRef.current.touchNdcY = -(clientY / h) * 2 + 1;
    interactionRef.current.touchUvX = clientX / w;
    interactionRef.current.touchUvY = 1 - clientY / h;
    interactionRef.current.touchMovedAt = performance.now();
  }, []);

  const handleTouchEnd3D = useCallback(() => {
    interactionRef.current.touchActive = false;
  }, []);

  const handleTouchTap3D = useCallback(
    (clientX: number, clientY: number) => {
      fireBlastAt(clientX, clientY, 1.15);
    },
    [fireBlastAt]
  );

  const handleSliceStart = useCallback(() => {
    setRevealed(true);
    soundRef.current?.playIntroRelease();
    soundRef.current?.startAmbient();
    // Detonate the 18 glossy PBR physics bodies outward on the exact frame the 5 columns slice!
    interactionRef.current.blastNdcX = 0;
    interactionRef.current.blastNdcY = 0;
    interactionRef.current.blastPower = 1.35;
    interactionRef.current.blastNonce += 1;
  }, [soundRef]);

  const handleJumpManifestoBeat = useCallback((fraction: number) => {
    const sc = scrollRef.current;
    const philo = sc?.querySelector<HTMLElement>('#v3-philosophy');
    if (!sc || !philo) return;
    const span = Math.max(1, philo.offsetHeight - sc.clientHeight);
    const dest = philo.offsetTop + Math.round(span * fraction);
    sc.scrollTo({ top: dest, behavior: 'smooth' });
  }, []);

  const handleInspectProject = useCallback(
    (project: ProjectItem) => {
      onOpenSound();
      setInspectedProject(project);
    },
    [onOpenSound]
  );

  const handleCloseCase = useCallback(() => {
    onCloseSound();
    setInspectedProject(null);
  }, [onCloseSound]);

  return (
    <div
      ref={shellRef}
      data-v3-tone="light"
      aria-label="KST Edition 03 — Beyond Lusion Spatial Experience"
      className="v3-shell"
    >
      <V3Scene3D
        active
        paused={Boolean(inspectedProject)}
        physicsMode={physicsMode}
        galleryItems={galleryItems}
        scrollStateRef={scrollStateRef}
        interactionRef={interactionRef}
        onCollisionBump={onTickSound}
      />

      <V3TopBar
        name={data.profile.name}
        activeChapter={activeChapter}
        soundEnabled={soundEnabled}
        progressBarRef={progressBarRef}
        mobileProgressBarRef={mobileProgressBarRef}
        onScrollTop={() => scrollToTop(false)}
        onJumpSection={handleJumpSection}
        onToggleSound={onToggleSound}
        onBackToLabV2={onBackToLabV2}
        onEnterExhibition={onEnterExhibition}
        onExitMinimal={onExitMinimal}
        onTickSound={onTickSound}
      />

      <div ref={scrollRef} onClick={handleStageClick} className="v3-scroll">
        <V3Hero
          profile={data.profile}
          projects={data.projects}
          revealed={revealed}
          physicsMode={physicsMode}
          onChangePhysicsMode={setPhysicsMode}
          onScatterBurst={handleScatterBurst}
          onTouchDrag3D={handleTouchDrag3D}
          onTouchEnd3D={handleTouchEnd3D}
          onTouchTap3D={handleTouchTap3D}
          onJumpSection={handleJumpSection}
          onInspectProject={handleInspectProject}
          onTickSound={onTickSound}
        />

        <V3Manifesto
          scrollStateRef={scrollStateRef}
          onJumpBeat={handleJumpManifestoBeat}
          onTickSound={onTickSound}
        />

        <V3WorkGallery
          projects={data.projects}
          scrollStateRef={scrollStateRef}
          onInspectProject={handleInspectProject}
          onFluidKick={handleUiFluidKick}
          onTickSound={onTickSound}
        />

        <V3Footer
          contact={data.contact}
          onBackToLabV2={onBackToLabV2}
          onEnterExhibition={onEnterExhibition}
          onExitMinimal={onExitMinimal}
          onFluidKick={handleUiFluidKick}
          onCopyChime={onCopyChime}
          onTickSound={onTickSound}
        />
      </div>

      {/* Desktop Lusion Cursor Ring */}
      {!inspectedProject && !introActive && (
        <div ref={cursorRef} className="v3-cursor" aria-hidden="true">
          <span className="v3-cursor-ring">
            <span ref={cursorTextRef} />
          </span>
        </div>
      )}

      <LabCaseStudy
        project={inspectedProject}
        projects={data.projects}
        onClose={handleCloseCase}
        onSelectProject={handleInspectProject}
        onTickSound={onTickSound}
      />

      {introActive && (
        <V3IntroCurtain
          onBeat={(idx) => soundRef.current?.playIntroBeat(idx)}
          onWordFoley={(idx, accent) => soundRef.current?.playIntroWord(0, idx, !accent)}
          onMoreImpact={() => {
            soundRef.current?.playIntroBeat(2);
            soundRef.current?.playIntroLock();
          }}
          onSuspenseSwell={() => soundRef.current?.playIntroSuspenseSwell()}
          onFineLock={() => soundRef.current?.playIntroLock()}
          onSliceStart={handleSliceStart}
          onComplete={() => setIntroActive(false)}
        />
      )}
    </div>
  );
}
