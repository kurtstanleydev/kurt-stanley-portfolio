import { useEffect, useRef, useState } from 'react';
import type { ContributionDay } from '../../utils/githubClient';
import type { WrappedSlideTheme } from './wrappedThemes';

const SHORT_DATE_FMT = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});

function formatDayShort(iso: string): string {
  const dt = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(dt.getTime()) ? iso : SHORT_DATE_FMT.format(dt);
}

/**
 * 01 · Prologue — Optimized 60 FPS 52-Week Orbital Chronograph (Canvas)
 * Zero per-frame allocations (pre-allocated typed arrays), breathing harmonic
 * waves, pulsing gold peak tips, and an orbiting comet along the annual ring.
 */
export function YearOrbitVisual({
  weeklyTotals,
  theme,
}: {
  weeklyTotals: number[];
  theme: WrappedSlideTheme;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const series =
      weeklyTotals.length > 0
        ? weeklyTotals.slice(-52)
        : Array.from({ length: 52 }, (_, i) => ((i * 19 + 11) % 38) + 8);
    const count = series.length;
    const maxVal = Math.max(...series, 1);
    const norms = new Float32Array(count);
    const tipX = new Float32Array(count);
    const tipY = new Float32Array(count);
    for (let i = 0; i < count; i += 1) norms[i] = series[i] / maxVal;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = 360;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cx = size / 2;
    const cy = size / 2;
    const innerR = 72;
    const maxSpan = 74;
    const orbitR = innerR + maxSpan;
    const twoPi = Math.PI * 2;
    const halfPi = Math.PI / 2;

    let raf = 0;
    const start = performance.now();

    const draw = (now: number) => {
      const t = reduced ? 2.4 : (now - start) / 1000;
      const enter = Math.min(1, t / 0.9);
      const easeEnter = 1 - Math.pow(1 - enter, 3);
      ctx.clearRect(0, 0, size, size);

      ctx.globalAlpha = 1;
      ctx.strokeStyle = theme.rule;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, innerR, 0, twoPi);
      ctx.stroke();

      ctx.save();
      ctx.setLineDash([2, 6]);
      ctx.beginPath();
      ctx.arc(cx, cy, innerR + maxSpan * 0.52, 0, twoPi);
      ctx.stroke();
      ctx.restore();

      ctx.beginPath();
      ctx.arc(cx, cy, orbitR, 0, twoPi);
      ctx.stroke();

      ctx.fillStyle = theme.muted;
      ctx.font = '400 9.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('JAN', cx, 16);
      ctx.fillText('APR', size - 16, cy);
      ctx.fillText('JUL', cx, size - 16);
      ctx.fillText('OCT', 16, cy);

      const drift = reduced ? 0 : t * 0.08;
      const cometAngle = -halfPi + (reduced ? 1.1 : t * 0.72);
      const cometNorm = (((cometAngle + halfPi) % twoPi) + twoPi) % twoPi;

      ctx.lineCap = 'round';
      for (let i = 0; i < count; i += 1) {
        const baseAngle = (i / count) * twoPi - halfPi + drift;
        const norm = norms[i];
        const wave = reduced ? 0 : Math.sin(t * 2.2 - i * 0.35) * 4;
        const spokePos = (((baseAngle + halfPi) % twoPi) + twoPi) % twoPi;
        let angDist = Math.abs(spokePos - cometNorm);
        if (angDist > Math.PI) angDist = twoPi - angDist;
        const cometBoost = angDist < 0.55 ? 1 - angDist / 0.55 : 0;

        const len = Math.max(6, (norm * maxSpan + wave + cometBoost * 10) * easeEnter);
        const cosA = Math.cos(baseAngle);
        const sinA = Math.sin(baseAngle);
        const x1 = cx + cosA * innerR;
        const y1 = cy + sinA * innerR;
        const x2 = cx + cosA * (innerR + len);
        const y2 = cy + sinA * (innerR + len);
        tipX[i] = x2;
        tipY[i] = y2;

        const isPeak = norm >= 0.72;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.lineWidth = isPeak ? 2.6 : 1.7 + cometBoost * 1.1;
        ctx.strokeStyle = isPeak || cometBoost > 0.45 ? theme.accent : theme.ink;
        ctx.globalAlpha = isPeak ? 0.95 : 0.3 + norm * 0.42 + cometBoost * 0.35;
        ctx.stroke();

        if (isPeak) {
          ctx.beginPath();
          ctx.arc(x2, y2, 2.5 + Math.sin(t * 3 + i) * 0.6, 0, twoPi);
          ctx.fillStyle = theme.accent;
          ctx.globalAlpha = 0.95;
          ctx.fill();
        }
      }

      if (count > 2) {
        ctx.beginPath();
        ctx.moveTo(tipX[0], tipY[0]);
        for (let i = 1; i < count; i += 1) ctx.lineTo(tipX[i], tipY[i]);
        ctx.closePath();
        ctx.strokeStyle = theme.accent;
        ctx.globalAlpha = 0.22;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      for (let s = 0; s < 14; s += 1) {
        const a = cometAngle - (s / 14) * 0.55;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * orbitR, cy + Math.sin(a) * orbitR, 2.4 * (1 - s / 16), 0, twoPi);
        ctx.fillStyle = theme.accent;
        ctx.globalAlpha = (1 - s / 14) * 0.65;
        ctx.fill();
      }

      ctx.globalAlpha = 1;
      ctx.fillStyle = theme.ink;
      ctx.font = '500 28px "Inter", system-ui, sans-serif';
      ctx.fillText('2026', cx, cy - 6);
      ctx.fillStyle = theme.muted;
      ctx.font = '400 9.5px "JetBrains Mono", monospace';
      ctx.fillText('52 WEEKS LIVE', cx, cy + 15);

      if (!reduced && !document.hidden) raf = window.requestAnimationFrame(draw);
    };

    raf = window.requestAnimationFrame(draw);
    const onVis = () => {
      if (!document.hidden && !reduced) {
        window.cancelAnimationFrame(raf);
        raf = window.requestAnimationFrame(draw);
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [weeklyTotals, theme]);

  return (
    <div className="wrapped-fade flex items-center justify-center" style={{ animationDelay: '160ms' }}>
      <canvas
        ref={canvasRef}
        aria-label="Animated 52-week radial output chronograph for 2026"
        className="h-48 w-48 min-[390px]:h-56 min-[390px]:w-56 sm:h-72 sm:w-72 lg:h-[340px] lg:w-[340px] 2xl:h-[390px] 2xl:w-[390px]"
      />
    </div>
  );
}

/**
 * 02 · Volume — Optimized Interactive 365-Day Constellation (Canvas)
 * Precomputed typed geometry (zero per-frame math allocations), diagonal living
 * luminance wave, and mouse + touch drag inspection for mobile & desktop.
 */
export function DaysConstellationVisual({
  allDays,
  activeDays,
  totalDays,
  theme,
}: {
  allDays: ContributionDay[];
  activeDays: number;
  totalDays: number;
  theme: WrappedSlideTheme;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointerRef = useRef<{ x: number; y: number } | null>(null);
  const [hoveredDay, setHoveredDay] = useState<string | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const days =
      allDays.length > 0
        ? allDays.slice(0, 365)
        : Array.from({ length: 365 }, (_, i) => ({
            date: `2026-${i}`,
            count: i % 4 === 0 ? 0 : (i % 15) + 2,
            level: (i % 4 === 0 ? 0 : ((i % 4) as 1 | 2 | 3 | 4)) as 0 | 1 | 2 | 3 | 4,
          }));

    const count = days.length;
    const cols = 20;
    const rows = Math.ceil(count / cols);
    const gap = 16;
    const pad = 16;
    const w = pad * 2 + (cols - 1) * gap;
    const h = pad * 2 + (rows - 1) * gap;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Precompute all dot coordinates, radii, delays, and formatted labels once
    const cxArr = new Float32Array(count);
    const cyArr = new Float32Array(count);
    const baseRArr = new Float32Array(count);
    const delayArr = new Float32Array(count);
    const phaseArr = new Float32Array(count);
    const labels: string[] = new Array(count);

    for (let i = 0; i < count; i += 1) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      cxArr[i] = pad + col * gap;
      cyArr[i] = pad + row * gap;
      delayArr[i] = (col + row) * 0.014;
      phaseArr[i] = col * 0.28 + row * 0.24;
      const d = days[i];
      baseRArr[i] = d.count === 0 ? 2.1 : d.level >= 4 ? 4.3 : 2.5 + d.level * 0.45;
      labels[i] = `${formatDayShort(d.date)} · ${d.count} ${d.count === 1 ? 'commit' : 'commits'}`;
    }

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const twoPi = Math.PI * 2;
    let raf = 0;
    let lastHoverIdx = -1;
    const start = performance.now();

    const draw = (now: number) => {
      const t = reduced ? 2 : (now - start) / 1000;
      ctx.clearRect(0, 0, w, h);

      const ptr = pointerRef.current;
      let nearestIdx = -1;
      let nearestDistSq = 20 * 20;

      for (let i = 0; i < count; i += 1) {
        const enter = Math.max(0, Math.min(1, (t - delayArr[i]) / 0.35));
        if (enter <= 0) continue;

        const cx = cxArr[i];
        const cy = cyArr[i];
        const day = days[i];
        const isRest = day.count === 0;
        const isPeak = day.level >= 4;
        const wave = reduced ? 0 : Math.sin(t * 2.1 - phaseArr[i]);

        let hoverBoost = 0;
        if (ptr) {
          const dx = ptr.x - cx;
          const dy = ptr.y - cy;
          const distSq = dx * dx + dy * dy;
          if (distSq < 46 * 46) {
            const dist = Math.sqrt(distSq);
            hoverBoost = (1 - dist / 46) ** 2;
            if (distSq < nearestDistSq) {
              nearestDistSq = distSq;
              nearestIdx = i;
            }
          }
        }

        const r = (baseRArr[i] + (isPeak ? wave * 0.6 : wave * 0.25) + hoverBoost * 2.4) * enter;

        if (isPeak && !reduced) {
          const pulse = 0.5 + 0.5 * Math.sin(t * 2.6 + i * 0.7);
          ctx.beginPath();
          ctx.arc(cx, cy, r + 2.8 * pulse, 0, twoPi);
          ctx.fillStyle = theme.accent;
          ctx.globalAlpha = 0.16 * (1 - pulse * 0.5);
          ctx.fill();
        }

        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(0.5, r), 0, twoPi);
        if (isRest) {
          ctx.strokeStyle = theme.ink;
          ctx.globalAlpha = 0.16 + hoverBoost * 0.35;
          ctx.lineWidth = 1;
          ctx.stroke();
        } else {
          ctx.fillStyle = isPeak || hoverBoost > 0.55 ? theme.accent : theme.ink;
          ctx.globalAlpha = isPeak ? 0.96 : Math.min(1, 0.26 + day.level * 0.2 + wave * 0.08 + hoverBoost * 0.4);
          ctx.fill();
        }
      }

      if (nearestIdx !== lastHoverIdx) {
        lastHoverIdx = nearestIdx;
        setHoveredDay(nearestIdx >= 0 ? labels[nearestIdx] : null);
      }

      if (!reduced && !document.hidden) raf = window.requestAnimationFrame(draw);
    };

    raf = window.requestAnimationFrame(draw);
    const onVis = () => {
      if (!document.hidden && !reduced) {
        window.cancelAnimationFrame(raf);
        raf = window.requestAnimationFrame(draw);
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [allDays, theme]);

  const updatePointer = (el: HTMLCanvasElement, clientX: number, clientY: number) => {
    const rect = el.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    pointerRef.current = {
      x: ((clientX - rect.left) * el.width) / (dpr * rect.width),
      y: ((clientY - rect.top) * el.height) / (dpr * rect.height),
    };
  };

  const restDays = Math.max(0, totalDays - activeDays);

  return (
    <div className="wrapped-fade flex flex-col items-center lg:items-end" style={{ animationDelay: '160ms' }}>
      <canvas
        ref={canvasRef}
        data-wrapped-interactive="true"
        onMouseMove={(e) => updatePointer(e.currentTarget, e.clientX, e.clientY)}
        onMouseLeave={() => {
          pointerRef.current = null;
          setHoveredDay(null);
        }}
        onTouchStart={(e) => {
          const touch = e.touches[0];
          if (touch) updatePointer(e.currentTarget, touch.clientX, touch.clientY);
        }}
        onTouchMove={(e) => {
          const touch = e.touches[0];
          if (touch) updatePointer(e.currentTarget, touch.clientX, touch.clientY);
        }}
        onTouchEnd={() => {
          pointerRef.current = null;
          setHoveredDay(null);
        }}
        aria-label={`Interactive 365-day matrix showing ${activeDays} active days out of ${totalDays}`}
        className="w-full max-w-[290px] cursor-crosshair touch-pan-y min-[390px]:max-w-[330px] sm:max-w-[380px]"
      />

      <div
        className="mt-2.5 flex min-h-[16px] flex-wrap items-center justify-center gap-x-4 gap-y-1 font-mono text-[10px] uppercase tracking-[0.14em] tabular-nums lg:justify-end"
        style={{ color: theme.muted }}
      >
        {hoveredDay ? (
          <span style={{ color: theme.accent }}>{hoveredDay}</span>
        ) : (
          <>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: theme.accent }} />
              <span>Peak</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: theme.ink }} />
              <span>{activeDays} Active</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full border" style={{ borderColor: theme.muted }} />
              <span>{restDays} Rest</span>
            </span>
          </>
        )}
      </div>
    </div>
  );
}
