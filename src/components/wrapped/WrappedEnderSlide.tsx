import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { MaskLine, type WrappedSlideProps } from './WrappedSlides';

export interface WrappedEnderSlideProps extends WrappedSlideProps {
  onContinueToKeepsake: () => void;
}

/**
 * Full-bleed 60 FPS nocturnal-to-dawn orbital horizon Canvas.
 * Pre-allocated Float32Arrays (zero per-frame GC), pointer-reactive light motes,
 * and a real-time dawn swell when stepping into 2027 / Keepsake.
 */
function EpilogueHorizonCanvas({
  accent,
  ink,
  warpRef,
}: {
  accent: string;
  ink: string;
  warpRef: { current: number };
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const count = 68;
    const px = new Float32Array(count);
    const py = new Float32Array(count);
    const pSpeed = new Float32Array(count);
    const pRadius = new Float32Array(count);
    const pPhase = new Float32Array(count);
    const pDepth = new Float32Array(count);
    const pWarm = new Uint8Array(count);

    for (let i = 0; i < count; i += 1) {
      const s1 = Math.sin(i * 12.9898 + 4.1414) * 43758.5453;
      const s2 = Math.sin(i * 78.233 + 1.913) * 29173.1234;
      const r1 = s1 - Math.floor(s1);
      const r2 = s2 - Math.floor(s2);
      px[i] = r1;
      py[i] = r2;
      pDepth[i] = 0.45 + (i % 5) * 0.22;
      pSpeed[i] = (0.014 + (i % 7) * 0.0045) * pDepth[i];
      pRadius[i] = 0.7 + (i % 4) * 0.48;
      pPhase[i] = r1 * Math.PI * 2;
      pWarm[i] = i % 3 === 0 ? 1 : 0;
    }

    let w = 0;
    let h = 0;
    let dpr = 1;
    let arcGrad: CanvasGradient | null = null;
    let bloomGrad: CanvasGradient | null = null;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      w = Math.max(320, Math.round(rect.width));
      h = Math.max(480, Math.round(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const hy = h * 0.84;
      arcGrad = ctx.createLinearGradient(w * 0.06, hy, w * 0.94, hy);
      arcGrad.addColorStop(0, 'transparent');
      arcGrad.addColorStop(0.22, accent);
      arcGrad.addColorStop(0.5, ink);
      arcGrad.addColorStop(0.78, accent);
      arcGrad.addColorStop(1, 'transparent');

      bloomGrad = ctx.createRadialGradient(w * 0.5, hy + 16, 12, w * 0.5, hy, Math.max(w, h) * 0.55);
      bloomGrad.addColorStop(0, 'rgba(232, 201, 126, 0.26)');
      bloomGrad.addColorStop(0.35, 'rgba(232, 201, 126, 0.09)');
      bloomGrad.addColorStop(0.72, 'rgba(19, 36, 118, 0.04)');
      bloomGrad.addColorStop(1, 'transparent');
    };

    resize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(canvas);

    const pointer = { x: 0.5, y: 0.5, active: false };
    const onPointerMove = (e: PointerEvent) => {
      pointer.x = e.clientX / Math.max(window.innerWidth, 1);
      pointer.y = e.clientY / Math.max(window.innerHeight, 1);
      pointer.active = true;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const twoPi = Math.PI * 2;
    let raf = 0;
    let lastNow = performance.now();
    const start = lastNow;
    let smoothWarp = 0;

    const draw = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000));
      lastNow = now;
      const t = reduced ? 2.2 : (now - start) / 1000;
      const enter = Math.min(1, t / 1.3);
      const easeEnter = 1 - Math.pow(1 - enter, 3);

      smoothWarp += (warpRef.current - smoothWarp) * Math.min(1, dt * 7);
      const speedMul = 1 + smoothWarp * 5.2;

      ctx.clearRect(0, 0, w, h);

      const hy = h * 0.84;
      const curveLift = Math.min(44, h * 0.052);
      const breathe = reduced ? 1 : 0.9 + 0.1 * Math.sin(t * 1.1);

      // Soft nocturnal-to-dawn radial bloom rising off the horizon
      if (bloomGrad) {
        ctx.save();
        ctx.globalAlpha = easeEnter * Math.min(1, breathe * (0.85 + smoothWarp * 0.55));
        ctx.fillStyle = bloomGrad;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }

      // Faint subtle vertical cathedral light rays breathing above the center horizon
      const rayCount = 5;
      for (let r = 0; r < rayCount; r += 1) {
        const offset = (r - 2) * (w * 0.11);
        const sway = reduced ? 0 : Math.sin(t * 0.55 + r * 1.4) * 18;
        const rx = w * 0.5 + offset + sway;
        ctx.beginPath();
        ctx.moveTo(rx, hy - curveLift * 0.65);
        ctx.lineTo(rx + offset * 0.35, h * 0.16);
        ctx.strokeStyle = accent;
        ctx.lineWidth = 1;
        ctx.globalAlpha = easeEnter * (0.035 + smoothWarp * 0.06);
        ctx.stroke();
      }

      // Rising starlight motes & pointer-reactive silk drift
      const ptrX = pointer.x * w;
      const ptrY = pointer.y * h;
      for (let i = 0; i < count; i += 1) {
        if (!reduced) {
          py[i] -= pSpeed[i] * speedMul * dt;
          if (py[i] < 0.03) {
            py[i] = 0.84;
          }
        }
        let x = px[i] * w + (reduced ? 0 : Math.sin(t * 0.8 + pPhase[i]) * 9 * pDepth[i]);
        let y = py[i] * h;

        if (pointer.active && !reduced) {
          const dx = ptrX - x;
          const dy = ptrY - y;
          const distSq = dx * dx + dy * dy;
          if (distSq < 170 * 170 && distSq > 1) {
            const pull = (1 - Math.sqrt(distSq) / 170) * 12;
            x += (dx / Math.sqrt(distSq)) * pull;
            y += (dy / Math.sqrt(distSq)) * pull;
          }
        }

        if (y > hy + 8) continue;
        const edgeFade = Math.min(1, (hy - y) / 70) * Math.min(1, y / 60);
        const twinkle = reduced ? 0.72 : 0.42 + 0.58 * Math.sin(t * 2 + pPhase[i]);
        const alpha = easeEnter * edgeFade * twinkle * (pWarm[i] ? 0.88 : 0.5);

        if (smoothWarp > 0.15) {
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x, y + 6 + smoothWarp * 24 * pDepth[i]);
          ctx.strokeStyle = pWarm[i] ? accent : ink;
          ctx.lineWidth = pRadius[i] * 0.9;
          ctx.globalAlpha = alpha * 0.75;
          ctx.stroke();
        }

        ctx.beginPath();
        ctx.arc(x, y, pRadius[i], 0, twoPi);
        ctx.fillStyle = pWarm[i] ? accent : ink;
        ctx.globalAlpha = alpha;
        ctx.fill();
      }

      // Gently curved planetary horizon arc drawing outward from center
      const span = w * 0.44 * easeEnter;
      const lx = w * 0.5 - span;
      const rx = w * 0.5 + span;
      if (arcGrad) {
        ctx.globalAlpha = 0.82 + smoothWarp * 0.18;
        ctx.strokeStyle = arcGrad;
        ctx.lineWidth = 1.2 + smoothWarp * 1.1;
        ctx.beginPath();
        ctx.moveTo(lx, hy + 8);
        ctx.quadraticCurveTo(w * 0.5, hy - curveLift, rx, hy + 8);
        ctx.stroke();
      }

      // Luminous travelling dawn glint along the horizon arc
      if (!reduced) {
        const u = ((t * 0.2) % 1.35) - 0.175;
        if (u >= 0 && u <= 1) {
          const inv = 1 - u;
          const gx = inv * inv * lx + 2 * inv * u * (w * 0.5) + u * u * rx;
          const gy = inv * inv * (hy + 8) + 2 * inv * u * (hy - curveLift) + u * u * (hy + 8);
          ctx.beginPath();
          ctx.arc(gx, gy, 8, 0, twoPi);
          ctx.fillStyle = accent;
          ctx.globalAlpha = Math.sin(u * Math.PI) * 0.22;
          ctx.fill();
          ctx.beginPath();
          ctx.arc(gx, gy, 2.3, 0, twoPi);
          ctx.fillStyle = ink;
          ctx.globalAlpha = Math.sin(u * Math.PI) * 0.9;
          ctx.fill();
        }
      }

      if (!reduced && !document.hidden) raf = window.requestAnimationFrame(draw);
    };

    raf = window.requestAnimationFrame(draw);
    const onVis = () => {
      if (!document.hidden && !reduced) {
        lastNow = performance.now();
        window.cancelAnimationFrame(raf);
        raf = window.requestAnimationFrame(draw);
      }
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('visibilitychange', onVis);
      ro?.disconnect();
    };
  }, [accent, ink, warpRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 h-full w-full"
    />
  );
}

/**
 * 09 — Epilogue / Curtain Call
 * Full-bleed living planetary horizon, cycling 2026 memory reel, self-drawing
 * handwritten monogram, and a dawn-swell transition into the Keepsake.
 */
export function WrappedEnderSlide({
  stats,
  theme,
  profileName,
  onContinueToKeepsake,
}: WrappedEnderSlideProps) {
  const [memoryIdx, setMemoryIdx] = useState(0);
  const [isStepping, setIsStepping] = useState(false);
  const warpRef = useRef(0);
  const stepTimerRef = useRef<number | undefined>(undefined);

  const memories = useMemo(
    () => [
      `${stats.totalContributions.toLocaleString()} moments shipped`,
      `${stats.longestStreak} unbroken days`,
      `${stats.peakCount} commits on ${stats.peakDateLabel}`,
      `${stats.projects2026.length} real systems live`,
      `LikhangKamay · Aether · IT OJT`,
    ],
    [stats]
  );

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => {
      setMemoryIdx((prev) => (prev + 1) % memories.length);
    }, 2200);
    return () => window.clearInterval(id);
  }, [memories.length]);

  useEffect(() => () => window.clearTimeout(stepTimerRef.current), []);

  const handleStepInto2027 = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isStepping) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      onContinueToKeepsake();
      return;
    }
    setIsStepping(true);
    warpRef.current = 1;
    stepTimerRef.current = window.setTimeout(() => {
      onContinueToKeepsake();
    }, 420);
  };

  return (
    <div
      className={`relative flex h-full w-full flex-col justify-between py-2 transition-opacity duration-300 sm:py-6 ${
        isStepping ? 'opacity-80' : 'opacity-100'
      }`}
    >
      {/* Full-bleed viewport horizon & starfield */}
      <EpilogueHorizonCanvas accent={theme.accent} ink={theme.ink} warpRef={warpRef} />

      <div
        className="wrapped-fade relative z-10 flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.18em]"
        style={{ color: theme.accent }}
      >
        <span>09 — Epilogue</span>
        <span style={{ color: theme.muted }}>2026 → 2027</span>
      </div>

      {/* Centered poetic finale */}
      <div className="relative z-10 my-auto flex flex-col items-center text-center">
        {/* Softly cycling 2026 memory echo */}
        <div
          className="wrapped-fade flex h-6 items-center justify-center font-mono text-[10px] uppercase tracking-[0.22em] sm:text-[11px]"
          style={{ color: theme.muted, animationDelay: '60ms' }}
        >
          <span key={memoryIdx} className="wrapped-memory-echo">
            {memories[memoryIdx]}
          </span>
        </div>

        <h2
          className="mt-4 text-[clamp(2.9rem,11vw,7.2rem)] leading-[0.88] font-medium tracking-[-0.052em]"
          style={{ color: theme.ink }}
        >
          <MaskLine delay={140}>Still just</MaskLine>
          <MaskLine delay={260} style={{ color: theme.accent }}>
            getting started.
          </MaskLine>
        </h2>

        <p
          className="wrapped-fade mt-5 max-w-[44ch] text-sm leading-relaxed sm:mt-6 sm:text-base"
          style={{ color: theme.muted, animationDelay: '420ms' }}
        >
          Every late-night deploy, every broken build, and every commit in 2026 was only the warmup.
          Next up: graduating in April, engineering deeper systems, and seeing how far this craft goes.
        </p>

        {/* Self-drawing calligraphic KST signature mark */}
        <div className="wrapped-fade mt-6 flex flex-col items-center sm:mt-7" style={{ animationDelay: '520ms' }}>
          <svg
            viewBox="0 0 180 42"
            className="h-9 w-36 sm:h-10 sm:w-40"
            aria-label={`${profileName} signature`}
          >
            <path
              d="M 16 32 C 18 22, 22 10, 26 8 M 38 11 C 30 16, 23 21, 20 23 C 26 24, 32 30, 39 32 M 58 13 C 51 11, 46 15, 48 19 C 50 23, 62 21, 61 28 C 60 33, 49 33, 45 29 M 74 13 L 96 12 M 85 13 C 83 21, 82 28, 81 33 M 104 26 C 122 23, 144 20, 166 22"
              fill="none"
              stroke={theme.accent}
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              pathLength={400}
              className="wrapped-sig-draw"
            />
          </svg>
          <span
            className="mt-1 font-mono text-[9.5px] uppercase tracking-[0.2em]"
            style={{ color: theme.muted }}
          >
            {profileName} · Cavite, PH
          </span>
        </div>

        {/* Dawn-swell portal trigger into Keepsake */}
        <button
          type="button"
          data-wrapped-interactive="true"
          onPointerEnter={() => {
            if (!isStepping) warpRef.current = 0.35;
          }}
          onPointerLeave={() => {
            if (!isStepping) warpRef.current = 0;
          }}
          onClick={handleStepInto2027}
          className="wrapped-fade group mt-7 inline-flex min-h-[46px] touch-manipulation items-center gap-2.5 rounded-full border px-7 py-2.5 text-xs font-medium tracking-[0.03em] transition-all duration-300 hover:scale-[1.02] hover:bg-[#E8C97E] hover:text-[#06070B] active:scale-[0.97] sm:mt-8"
          style={{
            borderColor: 'rgba(232, 201, 126, 0.4)',
            backgroundColor: 'rgba(232, 201, 126, 0.06)',
            color: theme.accent,
            animationDelay: '660ms',
          }}
        >
          <span>{isStepping ? 'Opening 2026 Keepsake...' : 'Step into 2027'}</span>
          <ArrowRight
            className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1"
            aria-hidden="true"
          />
        </button>
      </div>

      {/* Quiet year handoff markers aligned to the horizon */}
      <div
        className="wrapped-fade relative z-10 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.18em] sm:text-[11px]"
        style={{ animationDelay: '740ms' }}
      >
        <span style={{ color: theme.muted }}>2026 Closed</span>
        <span style={{ color: theme.accent }}>2027 Opening</span>
      </div>
    </div>
  );
}
