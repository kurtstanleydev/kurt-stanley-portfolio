import { useCallback, useEffect, useRef, type RefObject } from 'react';

export interface LabScrollMetrics {
  scrollY: number;
  targetY: number;
  maxScroll: number;
  progress: number;
  velocity: number;
}

export interface LabInertiaScrollApi {
  metricsRef: RefObject<LabScrollMetrics>;
  scrollToTop: (immediate?: boolean) => void;
  scrollToElement: (id: string) => void;
}

/**
 * Silky inertia scroll engine for desktop wheel input (Dennis Snellenberg / Lusion feel)
 * while preserving native touch momentum scrolling on phones/tablets.
 * Emits scroll metrics strictly via ref so the 3D WebGL stage and velocity strips run at 60fps
 * with zero React re-renders.
 */
export function useLabInertiaScroll(
  containerRef: RefObject<HTMLDivElement | null>,
  enabled: boolean,
  onProgressDom?: (progress: number, velocity: number) => void
): LabInertiaScrollApi {
  const metricsRef = useRef<LabScrollMetrics>({
    scrollY: 0,
    targetY: 0,
    maxScroll: 1,
    progress: 0,
    velocity: 0,
  });

  const onProgressRef = useRef(onProgressDom);
  onProgressRef.current = onProgressDom;

  const isAnimatingToTargetRef = useRef(false);
  const useWheelInertiaRef = useRef(false);
  const prefersReducedRef = useRef(false);

  const clampTarget = useCallback((el: HTMLDivElement, y: number) => {
    const max = Math.max(1, el.scrollHeight - el.clientHeight);
    metricsRef.current.maxScroll = max;
    return Math.max(0, Math.min(max, y));
  }, []);

  const scrollToTop = useCallback((immediate = false) => {
    const el = containerRef.current;
    if (!el) return;
    metricsRef.current.targetY = 0;
    if (immediate) {
      el.scrollTop = 0;
      metricsRef.current.scrollY = 0;
      metricsRef.current.progress = 0;
      metricsRef.current.velocity = 0;
      isAnimatingToTargetRef.current = false;
    } else if (useWheelInertiaRef.current) {
      isAnimatingToTargetRef.current = true;
    } else {
      el.scrollTo({ top: 0, behavior: prefersReducedRef.current ? 'auto' : 'smooth' });
    }
  }, [containerRef]);

  const scrollToElement = useCallback(
    (id: string) => {
      const el = containerRef.current;
      if (!el) return;
      const target = el.querySelector<HTMLElement>(`#${id}`);
      if (!target) return;
      const elRect = el.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();
      const destY = clampTarget(el, el.scrollTop + (targetRect.top - elRect.top) - 72);
      metricsRef.current.targetY = destY;
      if (useWheelInertiaRef.current) {
        isAnimatingToTargetRef.current = true;
      } else {
        el.scrollTo({ top: destY, behavior: prefersReducedRef.current ? 'auto' : 'smooth' });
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

    const m = metricsRef.current;
    m.scrollY = el.scrollTop;
    m.targetY = el.scrollTop;
    m.maxScroll = Math.max(1, el.scrollHeight - el.clientHeight);
    m.progress = m.scrollY / m.maxScroll;
    m.velocity = 0;

    let rafId = 0;
    let lastScrollTop = el.scrollTop;
    let isPointerDraggingScrollbar = false;

    const onWheel = (e: WheelEvent) => {
      if (!useWheelInertia) return;
      // Allow nested scrollable overlays (like Case Study modal) to scroll natively
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-lab-native-scroll="true"]')) return;

      e.preventDefault();
      let delta = e.deltaY;
      if (e.deltaMode === 1) delta *= 36;
      else if (e.deltaMode === 2) delta *= el.clientHeight * 0.85;

      m.targetY = clampTarget(el, m.targetY + delta * 1.05);
      isAnimatingToTargetRef.current = true;
    };

    const onScroll = () => {
      if (!useWheelInertia || isPointerDraggingScrollbar || !isAnimatingToTargetRef.current) {
        const cur = el.scrollTop;
        m.scrollY = cur;
        m.targetY = cur;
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
        m.targetY = clampTarget(el, m.targetY + step);
        isAnimatingToTargetRef.current = true;
      }
    };

    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const maxScroll = Math.max(1, el.scrollHeight - el.clientHeight);
      m.maxScroll = maxScroll;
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
      onProgressRef.current?.(m.progress, m.velocity);

      rafId = window.requestAnimationFrame(tick);
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('scroll', onScroll, { passive: true });
    el.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('keydown', onKeyDown);
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('scroll', onScroll);
      el.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [clampTarget, containerRef, enabled]);

  return { metricsRef, scrollToTop, scrollToElement };
}
