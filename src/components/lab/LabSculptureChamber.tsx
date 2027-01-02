import { useRef, type RefObject } from 'react';
import type { LabSceneInteraction } from './LabScene3D';

export interface LabSculptureChamberProps {
  interactionRef: RefObject<LabSceneInteraction>;
  onSpin: (dx: number, dy?: number) => void;
  onTickSound?: () => void;
  className?: string;
}

/**
 * Pure, unobstructed center interactive 3D drag/click hit zone.
 * Zero borders or HUD boxes — drag directly to orbit the centered WebGL monolith,
 * or click to send a clean shockwave pulse through its blocks.
 */
export function LabSculptureChamber({
  interactionRef,
  onSpin,
  onTickSound,
  className = 'col-span-4 h-full',
}: LabSculptureChamberProps) {
  const dragRef = useRef({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
  });

  const handleDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
    };
  };

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d.active) return;
    const dx = e.clientX - d.lastX;
    const dy = e.clientY - d.lastY;
    if (Math.hypot(e.clientX - d.startX, e.clientY - d.startY) > 5) {
      d.moved = true;
      onSpin(dx * 0.042, dy * 0.024);
    }
    d.lastX = e.clientX;
    d.lastY = e.clientY;
  };

  const handleUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d.active) return;
    d.active = false;
    if (!d.moved) {
      const inter = interactionRef.current;
      if (inter) {
        const w = Math.max(1, window.innerWidth);
        const h = Math.max(1, window.innerHeight);
        inter.rippleNdcX = (e.clientX / w) * 2 - 1;
        inter.rippleNdcY = -(e.clientY / h) * 2 + 1;
        inter.rippleNonce += 1;
      }
      onTickSound?.();
    }
  };

  return (
    <div
      role="application"
      aria-label="Interactive 3D monolith — drag to orbit, click to pulse"
      onPointerDown={handleDown}
      onPointerMove={handleMove}
      onPointerUp={handleUp}
      onPointerCancel={handleUp}
      className={`cursor-grab select-none active:cursor-grabbing ${className}`}
    />
  );
}
