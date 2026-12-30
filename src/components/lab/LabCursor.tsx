import { useEffect, useRef } from 'react';

export interface LabCursorProps {
  active: boolean;
}

/**
 * Dennis Snellenberg-style inertia-lagged contextual cursor pill.
 * Desktop fine-pointer only; reads [data-lab-cursor] via event delegation
 * so pointer movement causes zero React re-renders.
 */
export function LabCursor({ active }: LabCursorProps) {
  const pillRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!active || typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    const pill = pillRef.current;
    const labelEl = labelRef.current;
    if (!pill || !labelEl) return;

    let targetX = window.innerWidth * 0.5;
    let targetY = window.innerHeight * 0.5;
    let curX = targetX;
    let curY = targetY;
    let visible = false;
    let currentLabel = '';
    let currentTone = 'accent';
    let initialized = false;

    const updateFromElement = (target: EventTarget | null) => {
      const el =
        target instanceof Element ? target.closest<HTMLElement>('[data-lab-cursor]') : null;
      const nextLabel = el?.getAttribute('data-lab-cursor')?.trim() ?? '';
      const nextTone = el?.getAttribute('data-lab-cursor-tone') ?? 'accent';

      if (nextLabel !== currentLabel) {
        currentLabel = nextLabel;
        labelEl.textContent = nextLabel;
      }
      if (nextTone !== currentTone) {
        currentTone = nextTone;
        pill.dataset.tone = nextTone;
      }
      visible = nextLabel.length > 0;
      pill.dataset.visible = visible ? 'true' : 'false';
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      targetX = e.clientX;
      targetY = e.clientY;
      if (!initialized) {
        curX = targetX;
        curY = targetY;
        initialized = true;
      }
      updateFromElement(e.target);
    };

    const onPointerLeave = () => {
      visible = false;
      pill.dataset.visible = 'false';
    };

    const onPointerDown = () => {
      pill.dataset.pressed = 'true';
    };

    const onPointerUp = () => {
      pill.dataset.pressed = 'false';
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('mouseleave', onPointerLeave);
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (!document.hidden && initialized) {
        const ease = 1 - Math.exp(-15 * dt);
        curX += (targetX - curX) * ease;
        curY += (targetY - curY) * ease;

        const offsetX = 18;
        const offsetY = 18;
        pill.style.transform = `translate3d(${(curX + offsetX).toFixed(1)}px, ${(curY + offsetY).toFixed(1)}px, 0)`;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('mouseleave', onPointerLeave);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [active]);

  return (
    <div
      ref={pillRef}
      aria-hidden="true"
      data-visible="false"
      data-tone="accent"
      data-pressed="false"
      className="lab-cursor-pill"
    >
      <span ref={labelRef} className="lab-cursor-label" />
    </div>
  );
}
