import { useCallback, useEffect, useRef, type ReactNode } from 'react';

export interface LabMagneticProps {
  children: ReactNode;
  className?: string;
  strength?: number;
  innerStrength?: number;
}

/**
 * Dennis Snellenberg-inspired dual-layer magnetic pull wrapper.
 * Smoothly translates outer chrome and inner copy on fine-pointer hover devices
 * and springs cleanly back on leave. Zero effect on touch or reduced-motion devices.
 */
export function LabMagnetic({
  children,
  className = '',
  strength = 0.28,
  innerStrength = 0.14,
}: LabMagneticProps) {
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);
  const currentRef = useRef({ x: 0, y: 0, ix: 0, iy: 0 });
  const targetRef = useRef({ x: 0, y: 0, ix: 0, iy: 0 });
  const activeRef = useRef(false);

  const canMagnet = useCallback(() => {
    if (typeof window === 'undefined') return false;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  }, []);

  const ensureLoop = useCallback(() => {
    if (rafRef.current) return;
    const step = () => {
      const c = currentRef.current;
      const t = targetRef.current;
      const ease = activeRef.current ? 0.18 : 0.12;
      c.x += (t.x - c.x) * ease;
      c.y += (t.y - c.y) * ease;
      c.ix += (t.ix - c.ix) * ease;
      c.iy += (t.iy - c.iy) * ease;

      if (outerRef.current) {
        outerRef.current.style.transform = `translate3d(${c.x.toFixed(2)}px, ${c.y.toFixed(2)}px, 0)`;
      }
      if (innerRef.current) {
        innerRef.current.style.transform = `translate3d(${c.ix.toFixed(2)}px, ${c.iy.toFixed(2)}px, 0)`;
      }

      const settled =
        !activeRef.current &&
        Math.abs(c.x) < 0.08 &&
        Math.abs(c.y) < 0.08 &&
        Math.abs(c.ix) < 0.08 &&
        Math.abs(c.iy) < 0.08;

      if (settled) {
        c.x = 0;
        c.y = 0;
        c.ix = 0;
        c.iy = 0;
        if (outerRef.current) outerRef.current.style.transform = '';
        if (innerRef.current) innerRef.current.style.transform = '';
        rafRef.current = 0;
        return;
      }

      rafRef.current = window.requestAnimationFrame(step);
    };
    rafRef.current = window.requestAnimationFrame(step);
  }, []);

  const onPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!canMagnet() || !outerRef.current) return;
      const rect = outerRef.current.getBoundingClientRect();
      const dx = e.clientX - (rect.left + rect.width * 0.5);
      const dy = e.clientY - (rect.top + rect.height * 0.5);
      activeRef.current = true;
      targetRef.current = {
        x: dx * strength,
        y: dy * strength,
        ix: dx * innerStrength,
        iy: dy * innerStrength,
      };
      ensureLoop();
    },
    [canMagnet, ensureLoop, innerStrength, strength]
  );

  const onPointerLeave = useCallback(() => {
    activeRef.current = false;
    targetRef.current = { x: 0, y: 0, ix: 0, iy: 0 };
    if (rafRef.current || currentRef.current.x !== 0 || currentRef.current.y !== 0) {
      ensureLoop();
    }
  }, [ensureLoop]);

  useEffect(() => {
    return () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const hasDisplayClass = /\b(hidden|block|flex|inline-flex|grid|inline-grid)\b/.test(className);
  const outerClass = `${hasDisplayClass ? '' : 'inline-flex '}will-change-transform ${className}`.trim();

  return (
    <div
      ref={outerRef}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      className={outerClass}
    >
      <div ref={innerRef} className="inline-flex w-full items-center justify-center will-change-transform">
        {children}
      </div>
    </div>
  );
}
