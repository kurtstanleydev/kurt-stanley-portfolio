import { useEffect, useRef } from 'react';

export type FieldMode = 'magnet' | 'repel' | 'vortex' | 'zerog';

interface LabFieldCanvasProps {
  mode: FieldMode;
}

interface Shockwave {
  x: number;
  y: number;
  r: number;
  alpha: number;
  color: string;
}

interface Drifter {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
}

const ACCENTS = ['#3CFF9E', '#FF5C1A', '#4D7CFF', '#F4F6FB'];

/**
 * Full-screen 60fps interactive magnetic vector-needle & gravity particle canvas.
 * Needles rotate smoothly toward/away/around the pointer; clicks spawn kinetic shockwaves.
 */
export function LabFieldCanvas({ mode }: LabFieldCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const modeRef = useRef<FieldMode>(mode);
  modeRef.current = mode;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = Boolean(
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );

    let w = window.innerWidth;
    let h = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const pointer = { x: w * 0.5, y: h * 0.42, active: false, vx: 0, vy: 0 };
    const waves: Shockwave[] = [];

    const drifterCount = w < 640 ? 28 : 54;
    const drifters: Drifter[] = Array.from({ length: drifterCount }, (_, i) => ({
      x: ((i * 197.3) % 1) * w,
      y: ((i * 313.7) % 1) * h,
      vx: (((i * 73) % 100) / 100 - 0.5) * 0.8,
      vy: (((i * 41) % 100) / 100 - 0.5) * 0.8,
      size: 1.5 + (i % 3) * 1.1,
      color: ACCENTS[i % ACCENTS.length],
    }));

    const onMove = (e: PointerEvent) => {
      pointer.vx = e.clientX - pointer.x;
      pointer.vy = e.clientY - pointer.y;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    };

    const onDown = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
      waves.push({
        x: e.clientX,
        y: e.clientY,
        r: 12,
        alpha: 0.72,
        color: modeRef.current === 'repel' ? '#FF5C1A' : modeRef.current === 'vortex' ? '#4D7CFF' : '#3CFF9E',
      });
      if (waves.length > 5) waves.shift();
    };

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });

    let rafId = 0;
    const start = performance.now();

    const frame = (now: number) => {
      const t = (now - start) * 0.001;
      const curMode = modeRef.current;

      ctx.clearRect(0, 0, w, h);

      // 1. Live Magnetic Vector-Needle Lattice
      const step = w < 640 ? 58 : 66;
      const cols = Math.ceil(w / step);
      const rows = Math.ceil(h / step);

      ctx.lineCap = 'round';
      for (let r = 0; r <= rows; r++) {
        const gy = r * step + 18;
        for (let c = 0; c <= cols; c++) {
          const gx = c * step + 18;
          const dx = pointer.x - gx;
          const dy = pointer.y - gy;
          const dist = Math.hypot(dx, dy) || 1;
          const proximity = Math.max(0, 1 - dist / 290);

          let angle = Math.atan2(dy, dx);
          if (curMode === 'repel') angle += Math.PI;
          else if (curMode === 'vortex') angle += Math.PI * 0.5;
          else if (curMode === 'zerog') angle = Math.sin(gx * 0.01 + t) + Math.cos(gy * 0.01 - t * 0.8);

          // Wave deflection
          let waveBoost = 0;
          for (const wv of waves) {
            const wd = Math.hypot(gx - wv.x, gy - wv.y);
            const band = Math.exp(-Math.pow((wd - wv.r) / 48, 2)) * wv.alpha;
            waveBoost += band;
            angle += band * 1.4;
          }

          const len = 5 + proximity * 12 + waveBoost * 10;
          const alpha = 0.09 + proximity * 0.42 + waveBoost * 0.45;
          ctx.strokeStyle =
            waveBoost > 0.12
              ? `rgba(60, 255, 158, ${Math.min(0.85, alpha).toFixed(2)})`
              : proximity > 0.35
                ? curMode === 'repel'
                  ? `rgba(255, 92, 26, ${alpha.toFixed(2)})`
                  : `rgba(77, 124, 255, ${alpha.toFixed(2)})`
                : `rgba(180, 200, 255, ${alpha.toFixed(2)})`;
          ctx.lineWidth = 1 + proximity * 1.1;

          ctx.beginPath();
          ctx.moveTo(gx - Math.cos(angle) * len * 0.5, gy - Math.sin(angle) * len * 0.5);
          ctx.lineTo(gx + Math.cos(angle) * len * 0.5, gy + Math.sin(angle) * len * 0.5);
          ctx.stroke();
        }
      }

      // 2. Kinetic Orbiting / Fleeing Drifter Particles
      for (const p of drifters) {
        const dx = pointer.x - p.x;
        const dy = pointer.y - p.y;
        const dist = Math.hypot(dx, dy) || 1;
        if (pointer.active && dist < 280) {
          const force = (1 - dist / 280) * 0.28;
          if (curMode === 'magnet') {
            p.vx += (dx / dist) * force;
            p.vy += (dy / dist) * force;
          } else if (curMode === 'repel') {
            p.vx -= (dx / dist) * force * 1.6;
            p.vy -= (dy / dist) * force * 1.6;
          } else if (curMode === 'vortex') {
            p.vx += (-dy / dist) * force * 1.2 + (dx / dist) * force * 0.25;
            p.vy += (dx / dist) * force * 1.2 + (dy / dist) * force * 0.25;
          }
        }

        if (!reducedMotion) {
          p.vx *= 0.965;
          p.vy *= 0.965;
          p.x += p.vx + Math.sin(t + p.y * 0.01) * 0.22;
          p.y += p.vy + Math.cos(t * 0.8 + p.x * 0.01) * 0.22;
          if (p.x < -10) p.x = w + 10;
          if (p.x > w + 10) p.x = -10;
          if (p.y < -10) p.y = h + 10;
          if (p.y > h + 10) p.y = -10;
        }

        ctx.fillStyle = p.color;
        ctx.globalAlpha = 0.58;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 3. Expanding Click Shockwaves
      for (let i = waves.length - 1; i >= 0; i--) {
        const wv = waves[i];
        wv.r += 11;
        wv.alpha *= 0.93;
        if (wv.alpha < 0.02) {
          waves.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = wv.color;
        ctx.globalAlpha = wv.alpha;
        ctx.lineWidth = 1.75;
        ctx.beginPath();
        ctx.arc(wv.x, wv.y, wv.r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(frame);
      }
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
    };
  }, []);

  return <canvas ref={canvasRef} className="lab-field-canvas" aria-hidden="true" />;
}
