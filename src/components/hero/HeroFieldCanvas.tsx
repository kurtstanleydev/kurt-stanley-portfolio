import { useEffect, useRef } from 'react';

interface LatticeNode {
  bx: number;
  by: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  major: boolean;
  col: number;
  row: number;
}

interface PulseWave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  strength: number;
}

const MAX_RIPPLES = 3;

function readIsDark(): boolean {
  if (typeof document === 'undefined') return true;
  const root = document.documentElement;
  if (root.classList.contains('dark')) return true;
  if (root.classList.contains('light')) return false;
  const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  return meta?.content !== 'light';
}

/**
 * Restrained monochrome interactive architectural field behind Minimal v1's Hero.
 * Features a spring-damped coordinate lattice, subtle pointer gravity + local tension
 * hairlines, and click contour ripples. Auto-pauses off-screen, on hidden tabs, during
 * theme iris transitions, and under prefers-reduced-motion.
 */
export function HeroFieldCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.parentElement;
    if (!canvas || !host) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const reducedMotionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    let prefersReduced = reducedMotionMq.matches;
    let isDark = readIsDark();
    let isVisible = true;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let spacing = 56;
    let cols = 0;
    let rows = 0;
    let nodes: LatticeNode[] = [];
    const ripples: PulseWave[] = [];

    const pointer = {
      active: false,
      x: -9999,
      y: -9999,
      tx: -9999,
      ty: -9999,
      energy: 0,
    };

    let rafId = 0;
    let lastTime = performance.now();

    const rebuildGrid = () => {
      const rect = host.getBoundingClientRect();
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      const rootRem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      spacing = Math.max(44, Math.round(rootRem * (width < 640 ? 3.5 : 3.75)));
      cols = Math.max(2, Math.ceil(width / spacing) + 1);
      rows = Math.max(2, Math.ceil(height / spacing) + 1);

      const offsetX = (width - (cols - 1) * spacing) * 0.5;
      const offsetY = (height - (rows - 1) * spacing) * 0.5;

      const next: LatticeNode[] = new Array(cols * rows);
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          const bx = offsetX + c * spacing;
          const by = offsetY + r * spacing;
          next[r * cols + c] = {
            bx,
            by,
            x: bx,
            y: by,
            vx: 0,
            vy: 0,
            major: c % 3 === 0 && r % 3 === 0,
            col: c,
            row: r,
          };
        }
      }
      nodes = next;
    };

    const drawFrame = (now: number, dt: number, staticOnly = false) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const inkRgb = isDark ? '250, 250, 250' : '9, 9, 11';
      const radius = Math.max(175, spacing * 3.6);
      const radiusSq = radius * radius;
      const t = now * 0.00055;

      if (!staticOnly) {
        const targetEnergy = pointer.active ? 1 : 0;
        pointer.energy += (targetEnergy - pointer.energy) * Math.min(1, dt * 7.5);
        if (pointer.active) {
          if (pointer.x < -1000) {
            pointer.x = pointer.tx;
            pointer.y = pointer.ty;
          } else {
            const ease = Math.min(1, dt * 14);
            pointer.x += (pointer.tx - pointer.x) * ease;
            pointer.y += (pointer.ty - pointer.y) * ease;
          }
        }

        for (let i = ripples.length - 1; i >= 0; i -= 1) {
          const rp = ripples[i];
          rp.radius += dt * Math.max(360, spacing * 7.5);
          rp.strength *= Math.pow(0.14, dt);
          if (rp.radius >= rp.maxRadius || rp.strength < 0.015) {
            ripples.splice(i, 1);
          }
        }

        const stiffness = 62;
        const damping = Math.pow(0.018, dt);

        for (let i = 0; i < nodes.length; i += 1) {
          const n = nodes[i];
          let targetX = n.bx;
          let targetY = n.by;

          if (pointer.energy > 0.01) {
            const dx = n.bx - pointer.x;
            const dy = n.by - pointer.y;
            const distSq = dx * dx + dy * dy;
            if (distSq < radiusSq && distSq > 1) {
              const dist = Math.sqrt(distSq);
              const falloff = 1 - dist / radius;
              const smooth = falloff * falloff * (3 - 2 * falloff);
              const pull = smooth * spacing * 0.24 * pointer.energy;
              targetX -= (dx / dist) * pull;
              targetY -= (dy / dist) * pull;
            }
          }

          for (let rIdx = 0; rIdx < ripples.length; rIdx += 1) {
            const rp = ripples[rIdx];
            const dx = n.bx - rp.x;
            const dy = n.by - rp.y;
            const dist = Math.hypot(dx, dy);
            const band = Math.abs(dist - rp.radius);
            const bandWidth = spacing * 1.45;
            if (band < bandWidth && dist > 1) {
              const wave = Math.cos((band / bandWidth) * (Math.PI * 0.5));
              const push = wave * wave * rp.strength * spacing * 0.34;
              targetX += (dx / dist) * push;
              targetY += (dy / dist) * push;
            }
          }

          n.vx = (n.vx + (targetX - n.x) * stiffness * dt) * damping;
          n.vy = (n.vy + (targetY - n.y) * stiffness * dt) * damping;
          n.x += n.vx * dt;
          n.y += n.vy * dt;
        }
      }

      // Soft radial monochrome spotlight under cursor
      if (!staticOnly && pointer.energy > 0.02) {
        const glowRadius = radius * 1.05;
        const grad = ctx.createRadialGradient(
          pointer.x,
          pointer.y,
          0,
          pointer.x,
          pointer.y,
          glowRadius
        );
        const peakAlpha = (isDark ? 0.045 : 0.032) * pointer.energy;
        grad.addColorStop(0, `rgba(${inkRgb}, ${peakAlpha.toFixed(4)})`);
        grad.addColorStop(0.55, `rgba(${inkRgb}, ${(peakAlpha * 0.28).toFixed(4)})`);
        grad.addColorStop(1, `rgba(${inkRgb}, 0)`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      }

      // Subtle expanding contour rings from clicks
      for (let i = 0; i < ripples.length; i += 1) {
        const rp = ripples[i];
        const ringAlpha = (isDark ? 0.18 : 0.15) * rp.strength;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${inkRgb}, ${ringAlpha.toFixed(4)})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Local lattice hairlines (quiet ambient mesh + crisp illumination near pointer/ripples)
      ctx.lineWidth = 0.75;
      const baseLineAlpha = isDark ? 0.026 : 0.034;

      for (let i = 0; i < nodes.length; i += 1) {
        const n = nodes[i];
        let lift = 0;
        if (!staticOnly && pointer.energy > 0.01) {
          const distSq = (n.x - pointer.x) ** 2 + (n.y - pointer.y) ** 2;
          if (distSq < radiusSq) {
            const f = 1 - Math.sqrt(distSq) / radius;
            lift = f * f * pointer.energy;
          }
        }

        const lineAlpha = baseLineAlpha + lift * (isDark ? 0.135 : 0.125);

        if (n.col + 1 < cols) {
          const right = nodes[i + 1];
          ctx.beginPath();
          ctx.moveTo(n.x, n.y);
          ctx.lineTo(right.x, right.y);
          ctx.strokeStyle = `rgba(${inkRgb}, ${lineAlpha.toFixed(4)})`;
          ctx.stroke();
        }

        if (n.row + 1 < rows) {
          const down = nodes[i + cols];
          ctx.beginPath();
          ctx.moveTo(n.x, n.y);
          ctx.lineTo(down.x, down.y);
          ctx.strokeStyle = `rgba(${inkRgb}, ${lineAlpha.toFixed(4)})`;
          ctx.stroke();
        }

        // Whisper-slow ambient contour shimmer across coordinate nodes
        const shimmer = staticOnly
          ? 0.5
          : 0.5 + 0.5 * Math.sin(t + n.col * 0.42 + n.row * 0.31);
        const dotAlpha =
          (isDark ? 0.08 : 0.095) +
          shimmer * (isDark ? 0.045 : 0.04) +
          lift * (isDark ? 0.42 : 0.36);

        if (n.major) {
          const arm = 2.6 + lift * 2.2;
          ctx.beginPath();
          ctx.moveTo(n.x - arm, n.y);
          ctx.lineTo(n.x + arm, n.y);
          ctx.moveTo(n.x, n.y - arm);
          ctx.lineTo(n.x, n.y + arm);
          ctx.strokeStyle = `rgba(${inkRgb}, ${Math.min(0.65, dotAlpha * 1.25).toFixed(4)})`;
          ctx.lineWidth = 0.85;
          ctx.stroke();
          ctx.lineWidth = 0.75;
        } else {
          ctx.fillStyle = `rgba(${inkRgb}, ${Math.min(0.62, dotAlpha).toFixed(4)})`;
          const dotSize = 1 + lift * 0.85;
          ctx.beginPath();
          ctx.arc(n.x, n.y, dotSize, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    const tick = (now: number) => {
      rafId = 0;
      if (!isVisible || document.hidden || prefersReduced) return;
      if (!document.documentElement.classList.contains('theme-transitioning')) {
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;
        drawFrame(now, dt, false);
      } else {
        lastTime = now;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (prefersReduced) {
        drawFrame(performance.now(), 0.016, true);
        return;
      }
      if (rafId !== 0 || !isVisible || document.hidden) return;
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(tick);
    };

    const stopLoop = () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || prefersReduced) return;
      const rect = host.getBoundingClientRect();
      pointer.tx = e.clientX - rect.left;
      pointer.ty = e.clientY - rect.top;
      pointer.active = true;
    };

    const onPointerLeave = () => {
      pointer.active = false;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (prefersReduced) return;
      const target = e.target instanceof Element ? e.target : null;
      if (target?.closest('a, button, aside, input, textarea, select')) return;
      const rect = host.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      if (ripples.length >= MAX_RIPPLES) ripples.shift();
      ripples.push({
        x,
        y,
        radius: 6,
        maxRadius: Math.max(width, height) * 0.65,
        strength: 1,
      });
    };

    const onVisibilityChange = () => {
      if (document.hidden) stopLoop();
      else startLoop();
    };

    const onMotionPrefChange = () => {
      prefersReduced = reducedMotionMq.matches;
      if (prefersReduced) {
        stopLoop();
        drawFrame(performance.now(), 0.016, true);
      } else {
        startLoop();
      }
    };

    rebuildGrid();

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            rebuildGrid();
            if (prefersReduced) drawFrame(performance.now(), 0.016, true);
          })
        : null;
    resizeObserver?.observe(host);

    const intersectionObserver =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              isVisible = entries.some((entry) => entry.isIntersecting);
              if (isVisible) startLoop();
              else stopLoop();
            },
            { threshold: 0 }
          )
        : null;
    intersectionObserver?.observe(host);

    const themeObserver =
      typeof MutationObserver !== 'undefined'
        ? new MutationObserver(() => {
            const nextDark = readIsDark();
            if (nextDark !== isDark) {
              isDark = nextDark;
              if (prefersReduced) drawFrame(performance.now(), 0.016, true);
            }
          })
        : null;
    themeObserver?.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    host.addEventListener('pointermove', onPointerMove, { passive: true });
    host.addEventListener('pointerleave', onPointerLeave, { passive: true });
    host.addEventListener('pointerdown', onPointerDown, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);
    reducedMotionMq.addEventListener('change', onMotionPrefChange);

    startLoop();

    return () => {
      stopLoop();
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      themeObserver?.disconnect();
      host.removeEventListener('pointermove', onPointerMove);
      host.removeEventListener('pointerleave', onPointerLeave);
      host.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      reducedMotionMq.removeEventListener('change', onMotionPrefChange);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="hero-field-canvas pointer-events-none absolute inset-0 z-0 h-full w-full"
    />
  );
}
