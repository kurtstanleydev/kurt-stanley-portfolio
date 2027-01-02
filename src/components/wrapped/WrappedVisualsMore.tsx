import { useEffect, useRef, useState } from 'react';
import type { ContributionDay } from '../../utils/githubClient';
import type { StackEntry, WeekdayBucket } from './wrappedStats';
import type { WrappedSlideTheme } from './wrappedThemes';

/**
 * 03 · Momentum — Living 60 FPS Streak Seismograph (Canvas)
 * A luminous energy signal continuously races along all 48 consecutive days,
 * firing a sonar halo on the single highest peak day each cycle.
 */
export function StreakPulseVisual({
  streakDays,
  longestStreak,
  peakCount,
  peakDateLabel,
  theme,
}: {
  streakDays: ContributionDay[];
  longestStreak: number;
  peakCount: number;
  peakDateLabel: string;
  theme: WrappedSlideTheme;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const days =
      streakDays.length >= 2
        ? streakDays
        : Array.from({ length: Math.max(longestStreak, 14) }, (_, i) => ({
            date: `day-${i}`,
            count: 8 + ((i * 7) % 24),
            level: 2 as const,
          }));

    const w = 480;
    const h = 250;
    const padX = 20;
    const padTop = 44;
    const baseY = 206;
    const usableH = baseY - padTop;
    const maxVal = Math.max(...days.map((d) => d.count), 1);

    let peakIdx = 0;
    days.forEach((d, idx) => {
      if (d.count > days[peakIdx].count) peakIdx = idx;
    });

    const pts = days.map((d, idx) => ({
      x: padX + (idx / Math.max(days.length - 1, 1)) * (w - padX * 2),
      y: baseY - Math.max(0.08, d.count / maxVal) * usableH,
      count: d.count,
    }));

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Pre-allocate gradient once outside RAF loop (0 GC pressure per frame)
    const areaGrad = ctx.createLinearGradient(0, padTop, 0, baseY);
    areaGrad.addColorStop(0, theme.accent);
    areaGrad.addColorStop(1, 'transparent');

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    const start = performance.now();

    const draw = (now: number) => {
      const t = reduced ? 1.5 : (now - start) / 1000;
      const drawProgress = Math.min(1, t / 0.95);
      const easeProg = 1 - Math.pow(1 - drawProgress, 3);
      ctx.clearRect(0, 0, w, h);

      ctx.strokeStyle = theme.rule;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padX, baseY);
      ctx.lineTo(w - padX, baseY);
      ctx.stroke();

      const cycle = reduced ? peakIdx : ((t * 14) % (pts.length + 10)) - 3;
      const visibleCount = Math.max(2, Math.round(pts.length * easeProg));

      for (let i = 0; i < visibleCount; i += 1) {
        const p = pts[i];
        const nearSignal = Math.max(0, 1 - Math.abs(i - cycle) / 3.5);
        ctx.beginPath();
        ctx.moveTo(p.x, baseY);
        ctx.lineTo(p.x, p.y);
        ctx.strokeStyle = i === peakIdx || nearSignal > 0.3 ? theme.accent : theme.ink;
        ctx.globalAlpha = i === peakIdx ? 0.85 : 0.14 + nearSignal * 0.45;
        ctx.lineWidth = i === peakIdx ? 1.6 : 1;
        ctx.stroke();
      }

      ctx.beginPath();
      for (let i = 0; i < visibleCount; i += 1) {
        if (i === 0) ctx.moveTo(pts[i].x, pts[i].y);
        else ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.lineTo(pts[visibleCount - 1].x, baseY);
      ctx.lineTo(pts[0].x, baseY);
      ctx.closePath();
      ctx.fillStyle = areaGrad;
      ctx.globalAlpha = 0.2;
      ctx.fill();

      ctx.beginPath();
      for (let i = 0; i < visibleCount; i += 1) {
        const breath = reduced ? 0 : Math.sin(t * 2.2 - i * 0.3) * 1.4;
        const y = Math.min(baseY - 4, pts[i].y + breath);
        if (i === 0) ctx.moveTo(pts[i].x, y);
        else ctx.lineTo(pts[i].x, y);
      }
      ctx.strokeStyle = theme.accent;
      ctx.globalAlpha = 0.95;
      ctx.lineWidth = 2.4;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.stroke();

      if (!reduced && cycle >= 0 && cycle < visibleCount - 1) {
        const idx0 = Math.floor(cycle);
        const frac = cycle - idx0;
        const sx = pts[idx0].x + (pts[idx0 + 1].x - pts[idx0].x) * frac;
        const sy = pts[idx0].y + (pts[idx0 + 1].y - pts[idx0].y) * frac;
        ctx.beginPath();
        ctx.arc(sx, sy, 9, 0, Math.PI * 2);
        ctx.fillStyle = theme.accent;
        ctx.globalAlpha = 0.22;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(sx, sy, 3.6, 0, Math.PI * 2);
        ctx.fillStyle = theme.ink;
        ctx.globalAlpha = 1;
        ctx.fill();
      }

      const peakPt = pts[peakIdx];
      if (peakPt && peakIdx < visibleCount) {
        const ripple = reduced ? 0.4 : (t * 0.75) % 1;
        ctx.beginPath();
        ctx.arc(peakPt.x, peakPt.y, 4 + ripple * 18, 0, Math.PI * 2);
        ctx.strokeStyle = theme.accent;
        ctx.globalAlpha = (1 - ripple) * 0.65;
        ctx.lineWidth = 1.4;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(peakPt.x, peakPt.y, 4.2, 0, Math.PI * 2);
        ctx.fillStyle = theme.accent;
        ctx.globalAlpha = 1;
        ctx.fill();

        ctx.fillStyle = theme.accent;
        ctx.font = '500 10.5px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        const labelX = Math.min(w - 78, Math.max(78, peakPt.x));
        ctx.fillText(`PEAK · ${peakPt.count || peakCount} (${peakDateLabel})`, labelX, Math.max(18, peakPt.y - 18));
      }

      ctx.globalAlpha = 1;
      ctx.fillStyle = theme.muted;
      ctx.font = '400 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText('DAY 01', padX, baseY + 22);
      ctx.textAlign = 'center';
      ctx.fillText('LIVE UNBROKEN PULSE', w / 2, baseY + 22);
      ctx.textAlign = 'right';
      ctx.fillText(`DAY ${String(days.length).padStart(2, '0')}`, w - padX, baseY + 22);

      if (!reduced && !document.hidden) {
        raf = window.requestAnimationFrame(draw);
      }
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
  }, [streakDays, longestStreak, peakCount, peakDateLabel, theme]);

  return (
    <div className="wrapped-fade flex w-full max-w-[480px] flex-col" style={{ animationDelay: '160ms' }}>
      <canvas
        ref={canvasRef}
        aria-label={`Animated daily pulse across ${longestStreak} consecutive days`}
        className="h-auto w-full"
      />
    </div>
  );
}

/** 04 · Rhythm — Interactive 7-Day Weekday Cadence Strip */
export function WeekdayCadenceVisual({
  weekdays,
  busiestIndex,
  theme,
}: {
  weekdays: WeekdayBucket[];
  busiestIndex: number;
  theme: WrappedSlideTheme;
}) {
  const maxDay = Math.max(...weekdays.map((w) => w.count), 1);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const active = hoverIdx !== null ? weekdays[hoverIdx] : weekdays[busiestIndex];

  return (
    <div
      className="wrapped-fade flex flex-col items-start lg:items-end"
      data-wrapped-interactive="true"
      style={{ animationDelay: '220ms' }}
    >
      <div className="font-mono text-[10px] uppercase tracking-[0.14em]" style={{ color: theme.muted }}>
        {active ? `${active.label} · ${active.count.toLocaleString()}` : 'Weekly Cadence'}
      </div>
      <div className="mt-2.5 flex items-end gap-2">
        {weekdays.map((day, idx) => {
          const isHighlight = hoverIdx !== null ? idx === hoverIdx : day.index === busiestIndex;
          const hPx = Math.max(10, Math.round((day.count / maxDay) * 48));
          return (
            <button
              key={day.shortLabel}
              type="button"
              onMouseEnter={() => setHoverIdx(idx)}
              onMouseLeave={() => setHoverIdx(null)}
              onFocus={() => setHoverIdx(idx)}
              onBlur={() => setHoverIdx(null)}
              onClick={(e) => {
                e.stopPropagation();
                setHoverIdx((prev) => (prev === idx ? null : idx));
              }}
              aria-label={`${day.label}: ${day.count} contributions`}
              className="flex flex-col items-center gap-1.5"
            >
              <div
                className={`wrapped-bar-grow w-4 rounded-[2px] transition-all duration-200 ${
                  isHighlight ? 'wrapped-peak-breathe' : ''
                }`}
                style={{
                  height: `${hPx}px`,
                  backgroundColor: isHighlight ? theme.accent : 'rgba(244, 243, 238, 0.2)',
                  animationDelay: `${220 + idx * 40}ms`,
                }}
              />
              <span
                className="font-mono text-[9px] uppercase transition-colors"
                style={{ color: isHighlight ? theme.accent : theme.muted }}
              >
                {day.shortLabel.slice(0, 2)}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** 06 · Craft — Living Orbiting Stack Ring */
export function CraftOrbitVisual({
  topStack,
  theme,
}: {
  topStack: StackEntry[];
  theme: WrappedSlideTheme;
}) {
  const nodes = topStack.slice(0, 6);
  return (
    <div className="wrapped-fade mt-4 flex items-center gap-4 sm:mt-6 sm:gap-5" style={{ animationDelay: '300ms' }}>
      <svg viewBox="0 0 112 112" className="h-16 w-16 shrink-0 sm:h-24 sm:w-24" aria-hidden="true">
        <circle cx="56" cy="56" r="46" fill="none" stroke={theme.rule} strokeWidth="1" />
        <circle cx="56" cy="56" r="28" fill="none" stroke={theme.rule} strokeWidth="1" strokeDasharray="2 4" />
        <g className="wrapped-orbit-spin" style={{ transformOrigin: '56px 56px', animationDuration: '26s' }}>
          {nodes.map((node, idx) => {
            const ang = (idx / Math.max(nodes.length, 1)) * Math.PI * 2;
            const r = idx % 2 === 0 ? 46 : 28;
            return (
              <circle
                key={node.name}
                cx={56 + Math.cos(ang) * r}
                cy={56 + Math.sin(ang) * r}
                r={idx === 0 ? 4.4 : 3}
                fill={idx < 2 ? theme.accent : theme.ink}
              />
            );
          })}
        </g>
        <circle cx="56" cy="56" r="5" fill={theme.accent} />
      </svg>
      <div className="font-mono text-[11px] leading-relaxed" style={{ color: theme.muted }}>
        <div className="uppercase tracking-[0.14em]" style={{ color: theme.ink }}>
          Polyglot Orbit
        </div>
        <div>Frontend, APIs, SQL, WebGL &amp; Rust systems rotating in active production.</div>
      </div>
    </div>
  );
}

/** 07 · Milestones — Living 2026 Trajectory Arc with Travelling Light Packet */
export function YearTrajectoryVisual({ theme }: { theme: WrappedSlideTheme }) {
  return (
    <div className="wrapped-fade mt-6 hidden sm:block" style={{ animationDelay: '160ms' }}>
      <svg
        viewBox="0 0 860 68"
        className="h-14 w-full"
        role="img"
        aria-label="Animated 2026 progression arc from Capstone to Systems Leap to OJT"
      >
        <path
          d="M 24 52 Q 240 12, 430 34 T 836 16"
          fill="none"
          stroke={theme.rule}
          strokeWidth="1.2"
          strokeDasharray="3 5"
        />
        <path
          d="M 24 52 Q 240 12, 430 34 T 836 16"
          fill="none"
          stroke={theme.accent}
          strokeWidth="2"
          pathLength={1000}
          className="wrapped-line-draw"
        />
        {[
          { x: 24, y: 52, delay: '0s' },
          { x: 430, y: 34, delay: '1.1s' },
          { x: 836, y: 16, delay: '2.2s' },
        ].map((pt) => (
          <g key={pt.x}>
            <circle
              cx={pt.x}
              cy={pt.y}
              r="9"
              fill={theme.accent}
              fillOpacity="0.2"
              className="wrapped-node-pulse"
              style={{ transformOrigin: `${pt.x}px ${pt.y}px`, animationDelay: pt.delay }}
            />
            <circle cx={pt.x} cy={pt.y} r="3.6" fill={theme.accent} />
          </g>
        ))}
        <circle r="4.5" fill={theme.ink}>
          <animateMotion
            dur="4.4s"
            repeatCount="indefinite"
            path="M 24 52 Q 240 12, 430 34 T 836 16"
          />
        </circle>
      </svg>
    </div>
  );
}
