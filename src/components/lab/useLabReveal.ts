import { useCallback, useEffect, useRef, type PointerEvent as ReactPointerEvent, type RefObject } from 'react';
import type { LabSceneInteraction } from './LabScene3D';
import type { LabSoundEngine } from './labSound';

export function useLabDomProgress(
  scrollRef: RefObject<HTMLDivElement | null>,
  soundRef: RefObject<LabSoundEngine | null>
) {
  const progressBarRef = useRef<HTMLSpanElement>(null);
  const progressLabelRef = useRef<HTMLSpanElement>(null);
  const mobileProgressLabelRef = useRef<HTMLSpanElement>(null);
  const overscrollBarRef = useRef<HTMLSpanElement>(null);
  const overscrollLabelRef = useRef<HTMLSpanElement>(null);
  const mobileOverscrollBarRef = useRef<HTMLSpanElement>(null);
  const mobileOverscrollLabelRef = useRef<HTMLSpanElement>(null);
  const overscrollVeilRef = useRef<HTMLDivElement>(null);
  const lastDomRef = useRef({ pctText: '', overText: '', overActive: false });

  const handleProgressDom = useCallback(
    (progress: number, velocity: number, overscroll: number) => {
      const last = lastDomRef.current;
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${progress.toFixed(4)})`;
      }
      const pctText = `${String(Math.round(progress * 100)).padStart(2, '0')}%`;
      if (pctText !== last.pctText) {
        last.pctText = pctText;
        if (progressLabelRef.current) progressLabelRef.current.textContent = pctText;
        if (mobileProgressLabelRef.current) mobileProgressLabelRef.current.textContent = pctText;
      }

      const overActive = overscroll > 0.002;
      if (overActive || last.overActive) {
        const overScale = `scaleX(${overscroll.toFixed(4)})`;
        const overText =
          overscroll >= 0.96
            ? 'READY'
            : `${String(Math.round(overscroll * 100)).padStart(2, '0')}%`;
        if (overscrollBarRef.current) overscrollBarRef.current.style.transform = overScale;
        if (mobileOverscrollBarRef.current) mobileOverscrollBarRef.current.style.transform = overScale;
        if (overText !== last.overText) {
          last.overText = overText;
          if (overscrollLabelRef.current) overscrollLabelRef.current.textContent = overText;
          if (mobileOverscrollLabelRef.current) mobileOverscrollLabelRef.current.textContent = overText;
        }

        if (scrollRef.current) {
          if (overActive) {
            const liftPx = (-overscroll * 44).toFixed(1);
            const recede = (1 - overscroll * 0.042).toFixed(4);
            scrollRef.current.style.transform = `translate3d(0, ${liftPx}px, 0) scale(${recede})`;
            scrollRef.current.style.opacity = (1 - overscroll * 0.45).toFixed(3);
          } else {
            scrollRef.current.style.transform = '';
            scrollRef.current.style.opacity = '';
          }
        }

        if (overscrollVeilRef.current) {
          if (overActive) {
            overscrollVeilRef.current.style.opacity = Math.min(1, overscroll * 1.4).toFixed(3);
            overscrollVeilRef.current.style.transform = `scaleY(${(overscroll * 0.42).toFixed(4)})`;
          } else {
            overscrollVeilRef.current.style.opacity = '0';
            overscrollVeilRef.current.style.transform = 'scaleY(0)';
          }
        }
        last.overActive = overActive;
      }

      soundRef.current?.setScrollMood(progress, velocity, overscroll);
    },
    [scrollRef, soundRef]
  );

  const resetDomProgress = useCallback(() => {
    if (scrollRef.current) {
      scrollRef.current.style.transform = '';
      scrollRef.current.style.opacity = '';
    }
    if (overscrollVeilRef.current) {
      overscrollVeilRef.current.style.opacity = '0';
      overscrollVeilRef.current.style.transform = 'scaleY(0)';
    }
  }, [scrollRef]);

  return {
    progressBarRef,
    progressLabelRef,
    mobileProgressLabelRef,
    overscrollBarRef,
    overscrollLabelRef,
    mobileOverscrollBarRef,
    mobileOverscrollLabelRef,
    overscrollVeilRef,
    handleProgressDom,
    resetDomProgress,
  };
}

const INTERACTIVE_SELECTOR =
  'button, a, input, textarea, select, video, [role="button"], [data-lab-native-scroll="true"]';

/**
 * Spawns a compositor-only radial pulse ring at (clientX, clientY) when tapping/clicking
 * open stage space to confirm the 3D sculpture ripple visually.
 */
export function spawnLabRippleRing(clientX: number, clientY: number) {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const ring = document.createElement('span');
  ring.className = 'lab-ripple-ring';
  ring.setAttribute('aria-hidden', 'true');
  ring.style.left = `${clientX}px`;
  ring.style.top = `${clientY}px`;
  document.body.appendChild(ring);
  const cleanup = () => {
    if (ring.parentNode) ring.parentNode.removeChild(ring);
  };
  ring.addEventListener('animationend', cleanup, { once: true });
  window.setTimeout(cleanup, 580);
}

/**
 * Handles open-space pointer drag-to-spin (fine pointers) and quick tap/click ripples
 * on the 3D sculpture without interfering with native mobile touch momentum scrolling.
 */
export function useLabStagePointer(
  disabled: boolean,
  interactionRef: RefObject<LabSceneInteraction>,
  onRippleSound: () => void
) {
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

  const onPointerDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (e.button !== 0 || disabled) return;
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
    [disabled]
  );

  const onPointerMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      const drag = dragStateRef.current;
      if (!drag.active) return;

      const dx = e.clientX - drag.lastX;
      const dy = e.clientY - drag.lastY;
      const dist = Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY);
      if (dist > 6) {
        drag.moved = true;
        if (drag.isFinePointer && interactionRef.current) {
          interactionRef.current.spinImpulseX += dx * 0.015;
          interactionRef.current.spinImpulseY += dy * 0.012;
        }
      }
      drag.lastX = e.clientX;
      drag.lastY = e.clientY;
    },
    [interactionRef]
  );

  const onPointerUp = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      const drag = dragStateRef.current;
      if (!drag.active) return;
      drag.active = false;

      const elapsedMs = performance.now() - drag.startedAt;
      if (!drag.moved && elapsedMs < 260 && interactionRef.current) {
        const w = Math.max(1, window.innerWidth);
        const h = Math.max(1, window.innerHeight);
        interactionRef.current.rippleNdcX = (e.clientX / w) * 2 - 1;
        interactionRef.current.rippleNdcY = -(e.clientY / h) * 2 + 1;
        interactionRef.current.rippleNonce += 1;
        spawnLabRippleRing(e.clientX, e.clientY);
        onRippleSound();
      }
    },
    [interactionRef, onRippleSound]
  );

  return { onPointerDown, onPointerMove, onPointerUp };
}

/**
 * Observes [data-lab-reveal] and [data-lab-hairline] elements inside the Lab scroll
 * container, marking them revealed once they enter the viewport.
 */
export function useLabReveal(
  scrollRef: RefObject<HTMLDivElement | null>,
  enabled: boolean
) {
  useEffect(() => {
    const root = scrollRef.current;
    if (!enabled || !root) return;

    const nodes = Array.from(
      root.querySelectorAll<HTMLElement>('[data-lab-reveal], [data-lab-hairline]')
    );
    if (nodes.length === 0) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
      nodes.forEach((n) => n.classList.add('is-revealed'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            observer.unobserve(entry.target);
          }
        }
      },
      {
        root,
        rootMargin: '0px 0px -4% 0px',
        threshold: 0,
      }
    );

    nodes.forEach((n) => observer.observe(n));
    return () => observer.disconnect();
  }, [scrollRef, enabled]);
}

/**
 * Tracks the currently visible [data-lab-chapter] section inside the Lab scroll
 * container to drive the architectural top rail and mobile dock indicators.
 */
export function useLabChapterSpy<T extends string>(
  scrollRef: RefObject<HTMLDivElement | null>,
  enabled: boolean,
  onChange: (chapter: T) => void
) {
  useEffect(() => {
    const root = scrollRef.current;
    if (!enabled || !root || typeof IntersectionObserver === 'undefined') return;

    const chapters = Array.from(root.querySelectorAll<HTMLElement>('[data-lab-chapter]'));
    if (chapters.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        let bestId: T | null = null;
        let bestRatio = 0;
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= bestRatio) {
            bestRatio = entry.intersectionRatio;
            const id = entry.target.getAttribute('data-lab-chapter') as T | null;
            if (id) bestId = id;
          }
        }
        if (bestId) onChange(bestId);
      },
      {
        root,
        rootMargin: '-28% 0px -48% 0px',
        threshold: [0.05, 0.2, 0.5],
      }
    );

    chapters.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [scrollRef, enabled, onChange]);
}

/**
 * Manages global Lab portal side-effects: tab-hidden audio muting, body scroll lock,
 * and Escape key dismissal while in editorial Lab v2 mode.
 */
export function useLabPortalRuntime(
  rendered: boolean,
  isEditorialMode: boolean,
  hasInspectedProject: boolean,
  soundRef: RefObject<LabSoundEngine | null>,
  onCloseProject: () => void,
  onClosePortal: () => void
) {
  useEffect(() => {
    if (!rendered) return;
    const onVisibility = () => soundRef.current?.setMutedTemporarily(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      soundRef.current?.setMutedTemporarily(false);
    };
  }, [rendered, soundRef]);

  useEffect(() => {
    if (!rendered) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || !isEditorialMode) return;
      e.preventDefault();
      if (hasInspectedProject) onCloseProject();
      else onClosePortal();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [rendered, isEditorialMode, hasInspectedProject, onCloseProject, onClosePortal]);
}
