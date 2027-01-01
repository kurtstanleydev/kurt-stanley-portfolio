import { useCallback, useEffect, useRef, type RefObject } from 'react';

export interface LabScrollMetrics {
  scrollY: number;
  targetY: number;
  maxScroll: number;
  progress: number;
  velocity: number;
  overscroll: number;
}

export interface LabInertiaScrollApi {
  metricsRef: RefObject<LabScrollMetrics>;
  scrollToTop: (immediate?: boolean) => void;
  scrollToElement: (id: string, topOffset?: number) => void;
  resetOverscroll: () => void;
}

/**
 * Silky inertia scroll engine for desktop wheel input (Dennis Snellenberg / Lusion feel)
 * while preserving native touch momentum scrolling on phones/tablets.
 * Includes a Lusion-style rubber-band overscroll charge (0 -> 1) past 100% scroll
 * to seamlessly launch the interactive 3D driving playground.
 */
export function useLabInertiaScroll(
  containerRef: RefObject<HTMLDivElement | null>,
  enabled: boolean,
  onProgressDom?: (progress: number, velocity: number, overscroll: number) => void,
  onOverscrollComplete?: () => void
): LabInertiaScrollApi {
  const metricsRef = useRef<LabScrollMetrics>({
    scrollY: 0,
    targetY: 0,
    maxScroll: 1,
    progress: 0,
    velocity: 0,
    overscroll: 0,
  });

  const onProgressRef = useRef(onProgressDom);
  onProgressRef.current = onProgressDom;
  const onOverscrollCompleteRef = useRef(onOverscrollComplete);
  onOverscrollCompleteRef.current = onOverscrollComplete;

  const overscrollTargetRef = useRef(0);
  const overscrollTriggeredRef = useRef(false);
  const lastOverscrollInputAtRef = useRef(0);

  const isAnimatingToTargetRef = useRef(false);
  const useWheelInertiaRef = useRef(false);
  const prefersReducedRef = useRef(false);
  const wakeLoopRef = useRef<(() => void) | null>(null);

  const clampTarget = useCallback((el: HTMLDivElement, y: number) => {
    const max = Math.max(1, el.scrollHeight - el.clientHeight);
    metricsRef.current.maxScroll = max;
    return Math.max(0, Math.min(max, y));
  }, []);

  const resetOverscroll = useCallback(() => {
    overscrollTargetRef.current = 0;
    overscrollTriggeredRef.current = false;
    metricsRef.current.overscroll = 0;
  }, []);

  const scrollToTop = useCallback((immediate = false) => {
    const el = containerRef.current;
    if (!el) return;
    resetOverscroll();
    metricsRef.current.targetY = 0;
    if (immediate) {
      el.scrollTop = 0;
      metricsRef.current.scrollY = 0;
      metricsRef.current.progress = 0;
      metricsRef.current.velocity = 0;
      isAnimatingToTargetRef.current = false;
      onProgressRef.current?.(0, 0, 0);
    } else if (useWheelInertiaRef.current) {
      isAnimatingToTargetRef.current = true;
      wakeLoopRef.current?.();
    } else {
      el.scrollTo({ top: 0, behavior: prefersReducedRef.current ? 'auto' : 'smooth' });
      wakeLoopRef.current?.();
    }
  }, [containerRef, resetOverscroll]);

  const scrollToElement = useCallback(
    (id: string, topOffset = 72) => {
      const el = containerRef.current;
      if (!el) return;
      const target = el.querySelector<HTMLElement>(`#${id}`);
      if (!target) return;
      const elRect = el.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();
      const destY = clampTarget(el, el.scrollTop + (targetRect.top - elRect.top) - topOffset);
      metricsRef.current.targetY = destY;
      if (useWheelInertiaRef.current) {
        isAnimatingToTargetRef.current = true;
        wakeLoopRef.current?.();
      } else {
        el.scrollTo({ top: destY, behavior: prefersReducedRef.current ? 'auto' : 'smooth' });
        wakeLoopRef.current?.();
      }
    },
    [clampTarget, containerRef]
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!enabled || !el) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isFinePointer =
      typeof window !== 'undefined' &&
      window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    const useWheelInertia = isFinePointer && !prefersReduced;
    prefersReducedRef.current = prefersReduced;
    useWheelInertiaRef.current = useWheelInertia;

    let cachedMaxScroll = Math.max(1, el.scrollHeight - el.clientHeight);
    const refreshMaxScroll = () => {
      cachedMaxScroll = Math.max(1, el.scrollHeight - el.clientHeight);
      metricsRef.current.maxScroll = cachedMaxScroll;
    };

    const m = metricsRef.current;
    m.scrollY = el.scrollTop;
    m.targetY = el.scrollTop;
    m.maxScroll = cachedMaxScroll;
    m.progress = m.scrollY / cachedMaxScroll;
    m.velocity = 0;
    m.overscroll = 0;
    overscrollTargetRef.current = 0;
    overscrollTriggeredRef.current = false;

    let rafId = 0;
    let lastScrollTop = el.scrollTop;
    let isPointerDraggingScrollbar = false;
    let touchPullActive = false;
    let touchStartY = 0;
    let lastTime = performance.now();
    let lastReportedProgress = -1;
    let lastReportedVelocity = -1;
    let lastReportedOverscroll = -1;

    const OVERSCROLL_WHEEL_SPAN = 640;
    const OVERSCROLL_TOUCH_SPAN = 200;

    const emitProgress = (force = false) => {
      if (
        force ||
        Math.abs(m.progress - lastReportedProgress) > 0.00005 ||
        Math.abs(m.velocity - lastReportedVelocity) > 0.0004 ||
        Math.abs(m.overscroll - lastReportedOverscroll) > 0.0002
      ) {
        lastReportedProgress = m.progress;
        lastReportedVelocity = m.velocity;
        lastReportedOverscroll = m.overscroll;
        onProgressRef.current?.(m.progress, m.velocity, m.overscroll);
      }
    };

    const wakeLoop = () => {
      if (rafId !== 0) return;
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(tick);
    };
    wakeLoopRef.current = wakeLoop;

    const onWheel = (e: WheelEvent) => {
      // Allow nested scrollable overlays (like Case Study modal) to scroll natively
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-lab-native-scroll="true"]')) return;

      let delta = e.deltaY;
      if (e.deltaMode === 1) delta *= 36;
      else if (e.deltaMode === 2) delta *= el.clientHeight * 0.85;

      refreshMaxScroll();
      const maxScroll = cachedMaxScroll;
      const curScroll = useWheelInertia ? m.scrollY : el.scrollTop;
      const atBottom =
        curScroll >= maxScroll - 18 && (!useWheelInertia || m.targetY >= maxScroll - 3);

      if (atBottom && delta > 0 && !overscrollTriggeredRef.current) {
        e.preventDefault();
        overscrollTargetRef.current = Math.min(
          1,
          overscrollTargetRef.current + delta / OVERSCROLL_WHEEL_SPAN
        );
        lastOverscrollInputAtRef.current = performance.now();
        wakeLoop();
        return;
      }

      if (overscrollTargetRef.current > 0 && delta < 0) {
        e.preventDefault();
        overscrollTargetRef.current = Math.max(
          0,
          overscrollTargetRef.current + (delta * 1.45) / OVERSCROLL_WHEEL_SPAN
        );
        lastOverscrollInputAtRef.current = performance.now();
        wakeLoop();
        if (overscrollTargetRef.current > 0.01) return;
      }

      if (!useWheelInertia) return;
      e.preventDefault();
      m.targetY = clampTarget(el, m.targetY + delta * 1.05);
      isAnimatingToTargetRef.current = true;
      wakeLoop();
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-lab-native-scroll="true"]')) return;
      refreshMaxScroll();
      if (el.scrollTop >= cachedMaxScroll - 6) {
        touchPullActive = true;
        touchStartY = e.touches[0].clientY;
      } else {
        touchPullActive = false;
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!touchPullActive || e.touches.length !== 1 || overscrollTriggeredRef.current) return;
      if (el.scrollTop < cachedMaxScroll - 8) {
        touchPullActive = false;
        overscrollTargetRef.current = 0;
        wakeLoop();
        return;
      }
      const pullUp = touchStartY - e.touches[0].clientY;
      if (pullUp > 10) {
        overscrollTargetRef.current = Math.min(1, (pullUp - 10) / OVERSCROLL_TOUCH_SPAN);
        lastOverscrollInputAtRef.current = performance.now();
        wakeLoop();
      } else {
        overscrollTargetRef.current = 0;
        wakeLoop();
      }
    };

    const onTouchEnd = () => {
      touchPullActive = false;
      if (overscrollTargetRef.current > 0 || m.overscroll > 0) wakeLoop();
    };

    const onScroll = () => {
      if (!useWheelInertia || isPointerDraggingScrollbar || !isAnimatingToTargetRef.current) {
        refreshMaxScroll();
        const cur = el.scrollTop;
        m.scrollY = cur;
        m.targetY = cur;
        wakeLoop();
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      // Detect scrollbar drag near right edge
      if (e.clientX >= el.clientWidth - 20) {
        isPointerDraggingScrollbar = true;
        isAnimatingToTargetRef.current = false;
      }
    };

    const onPointerUp = () => {
      isPointerDraggingScrollbar = false;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (!useWheelInertia) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-lab-native-scroll="true"]')) return;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      const step =
        e.key === 'PageDown'
          ? el.clientHeight * 0.82
          : e.key === 'PageUp'
            ? -el.clientHeight * 0.82
            : e.key === 'Home'
              ? -m.maxScroll
              : e.key === 'End'
                ? m.maxScroll
                : 0;
      if (step !== 0) {
        e.preventDefault();
        refreshMaxScroll();
        m.targetY = clampTarget(el, m.targetY + step);
        isAnimatingToTargetRef.current = true;
        wakeLoop();
      }
    };

    const onResize = () => {
      refreshMaxScroll();
      wakeLoop();
    };

    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    resizeObserver?.observe(el);

    function tick(now: number) {
      rafId = 0;
      if (!el) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const maxScroll = cachedMaxScroll;
      if (m.targetY > maxScroll) m.targetY = maxScroll;

      if (useWheelInertia && isAnimatingToTargetRef.current && !isPointerDraggingScrollbar) {
        const diff = m.targetY - m.scrollY;
        const ease = 1 - Math.exp(-9.2 * dt);
        if (Math.abs(diff) < 0.35) {
          m.scrollY = m.targetY;
          isAnimatingToTargetRef.current = false;
        } else {
          m.scrollY += diff * ease;
        }
        el.scrollTop = m.scrollY;
      } else {
        m.scrollY = el.scrollTop;
        m.targetY = m.scrollY;
      }

      const rawVel = (m.scrollY - lastScrollTop) / (dt * 1000);
      lastScrollTop = m.scrollY;
      // Smooth velocity envelope for shaders and typographic strips
      m.velocity += (rawVel - m.velocity) * Math.min(1, dt * 11);
      if (Math.abs(m.velocity) < 0.0005) m.velocity = 0;

      m.progress = Math.max(0, Math.min(1, m.scrollY / maxScroll));

      // Decay overscroll back to 0 smoothly if user pauses scrolling before reaching 100%
      if (m.progress < 0.985) {
        overscrollTargetRef.current = 0;
      } else if (
        !touchPullActive &&
        !overscrollTriggeredRef.current &&
        overscrollTargetRef.current > 0 &&
        overscrollTargetRef.current < 0.995 &&
        now - lastOverscrollInputAtRef.current > 380
      ) {
        overscrollTargetRef.current = Math.max(0, overscrollTargetRef.current - dt * 1.15);
      }

      const overscrollRate = overscrollTargetRef.current >= 0.995 ? 20 : 12;
      const overscrollEase = 1 - Math.exp(-overscrollRate * dt);
      m.overscroll += (overscrollTargetRef.current - m.overscroll) * overscrollEase;
      if (m.overscroll < 0.001) m.overscroll = 0;

      if (
        !overscrollTriggeredRef.current &&
        overscrollTargetRef.current >= 0.995 &&
        (m.overscroll >= 0.88 || now - lastOverscrollInputAtRef.current > 120)
      ) {
        overscrollTriggeredRef.current = true;
        m.overscroll = 1;
        emitProgress(true);
        onOverscrollCompleteRef.current?.();
        return;
      }

      emitProgress();

      const needsAnotherFrame =
        isAnimatingToTargetRef.current ||
        m.velocity !== 0 ||
        m.overscroll > 0 ||
        overscrollTargetRef.current > 0 ||
        touchPullActive ||
        isPointerDraggingScrollbar;

      if (needsAnotherFrame) {
        rafId = window.requestAnimationFrame(tick);
      }
    }

    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('scroll', onScroll, { passive: true });
    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: true });
    el.addEventListener('touchend', onTouchEnd, { passive: true });
    el.addEventListener('touchcancel', onTouchEnd, { passive: true });
    el.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize, { passive: true });
    emitProgress(true);

    return () => {
      wakeLoopRef.current = null;
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('scroll', onScroll);
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('touchcancel', onTouchEnd);
      el.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
    };
  }, [clampTarget, containerRef, enabled]);

  return { metricsRef, scrollToTop, scrollToElement, resetOverscroll };
}
