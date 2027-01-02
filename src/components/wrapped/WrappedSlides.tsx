import { useEffect, useState, type ReactNode } from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { Wrapped2026Stats } from './wrappedStats';
import type { WrappedSlideTheme } from './wrappedThemes';
import { DaysConstellationVisual, YearOrbitVisual } from './WrappedVisuals';
import { StreakPulseVisual, WeekdayCadenceVisual } from './WrappedVisualsMore';

export function useCountUp(target: number, durationMs = 1050): number {
  const [value, setValue] = useState(target);
  useEffect(() => {
    if (target <= 0 || (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) {
      setValue(target);
      return;
    }
    let raf = 0;
    const start = performance.now();
    setValue(0);
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      setValue(Math.round(target * (1 - Math.pow(1 - t, 3))));
      if (t < 1) raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [target, durationMs]);
  return value;
}

export function MaskLine({
  children, delay = 0, className = '', style,
}: { children: ReactNode; delay?: number; className?: string; style?: React.CSSProperties }) {
  return (
    <span className="block overflow-hidden pb-[0.14em] -mb-[0.14em]">
      <span className={`wrapped-mask-rise block ${className}`} style={{ ...style, animationDelay: `${delay}ms` }}>
        {children}
      </span>
    </span>
  );
}

export interface WrappedSlideProps {
  stats: Wrapped2026Stats;
  theme: WrappedSlideTheme;
  profileName: string;
  handle: string;
  isLoadingGitHub: boolean;
}

/** 01 — Deep Klein Cobalt × Warm Chalk × Gold Prologue + 52-Week Orbital Chronograph */
export function PrologueSlide({ stats, theme }: WrappedSlideProps) {
  return (
    <div className="flex h-full w-full flex-col justify-between py-2 sm:py-6">
      <div className="wrapped-fade font-mono text-[11px] uppercase tracking-[0.18em]" style={{ color: theme.accent }}>
        01 — Prologue
      </div>

      <div className="my-auto grid items-center gap-5 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-7">
          <h1
            className="text-[clamp(2.5rem,9.5vw,6.2rem)] leading-[0.92] font-medium tracking-[-0.048em]"
            style={{ color: theme.ink }}
          >
            <MaskLine delay={60}>2026 was</MaskLine>
            <MaskLine delay={160} style={{ color: theme.accent }}>
              not a quiet year.
            </MaskLine>
          </h1>

          <p
            className="wrapped-fade mt-4 max-w-md text-sm leading-relaxed sm:mt-6 sm:text-base"
            style={{ color: theme.muted, animationDelay: '300ms' }}
          >
            Twelve months of shipping production software, stepping into systems programming, and starting on-site IT OJT.
          </p>
        </div>

        <div className="flex justify-center lg:col-span-5 lg:justify-end">
          <YearOrbitVisual weeklyTotals={stats.weeklyTotals} theme={theme} />
        </div>
      </div>

      <div>
        <div className="wrapped-rule h-px w-full" style={{ backgroundColor: theme.rule, animationDelay: '360ms' }} />
        <div
          className="wrapped-fade mt-3 flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.14em] tabular-nums sm:mt-4"
          style={{ color: theme.muted, animationDelay: '420ms' }}
        >
          <span>{stats.projects2026.length} Products Shipped</span>
          <span>{stats.uniqueTechCount} Technologies</span>
        </div>
      </div>
    </div>
  );
}

/** 02 — Gallery Ivory × Obsidian × Signal Vermilion Volume + 365-Day Living Matrix */
export function VolumeSlide({ stats, theme, isLoadingGitHub }: WrappedSlideProps) {
  const animatedTotal = useCountUp(stats.totalContributions, 1100);
  const verdict =
    stats.consistencyPct >= 75
      ? 'More than three out of every four days of the year.'
      : stats.consistencyPct >= 60
        ? 'Nearly five days of code, every single week.'
        : 'Deliberate sprints built to reach production.';

  return (
    <div className="flex h-full w-full flex-col justify-between py-2 sm:py-6">
      <div className="wrapped-fade font-mono text-[11px] uppercase tracking-[0.18em]" style={{ color: theme.accent }}>
        02 — Volume
      </div>

      <div className="my-auto grid items-center gap-5 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-6">
          <p className="wrapped-fade text-sm sm:text-lg" style={{ color: theme.muted, animationDelay: '50ms' }}>
            Across 2026, you showed up
          </p>

          <div
            className="mt-1.5 text-[clamp(3.6rem,14vw,8.6rem)] leading-[0.86] font-medium tracking-[-0.055em] tabular-nums sm:mt-2"
            style={{ color: theme.ink }}
          >
            <MaskLine delay={110}>
              {isLoadingGitHub && stats.totalContributions === 0
                ? '—'
                : animatedTotal.toLocaleString()}
            </MaskLine>
          </div>

          <h2
            className="mt-2 text-[clamp(1.35rem,3.6vw,2.5rem)] leading-[1.06] font-medium tracking-[-0.035em] sm:mt-3"
            style={{ color: theme.accent }}
          >
            <MaskLine delay={210}>times on GitHub.</MaskLine>
          </h2>

          <p
            className="wrapped-fade mt-3 max-w-sm text-xs leading-relaxed sm:mt-4 sm:text-base"
            style={{ color: theme.muted, animationDelay: '320ms' }}
          >
            {verdict}
          </p>
        </div>

        <div className="lg:col-span-6">
          <DaysConstellationVisual
            allDays={stats.allDays}
            activeDays={stats.activeDays}
            totalDays={stats.totalDays}
            theme={theme}
          />
        </div>
      </div>

      <div>
        <div className="wrapped-rule h-px w-full" style={{ backgroundColor: theme.rule, animationDelay: '360ms' }} />
        <div
          className="wrapped-fade mt-3 flex flex-wrap items-baseline justify-between gap-2 font-mono text-[11px] tabular-nums sm:mt-4 sm:text-xs"
          style={{ color: theme.muted, animationDelay: '420ms' }}
        >
          <span>
            <strong className="font-medium" style={{ color: theme.ink }}>{stats.activeDays}</strong> / {stats.totalDays} active ({stats.consistencyPct}%)
          </span>
          <span>
            <strong className="font-medium" style={{ color: theme.ink }}>{stats.weeklyAvg}</strong> avg / wk
          </span>
        </div>
      </div>
    </div>
  );
}

/** 03 — Deep Oxblood × Warm Alabaster × Apricot Momentum + 48-Day Streak Waveform */
export function MomentumSlide({ stats, theme }: WrappedSlideProps) {
  const animatedStreak = useCountUp(stats.longestStreak, 950);

  return (
    <div className="flex h-full w-full flex-col justify-between py-2 sm:py-6">
      <div className="wrapped-fade flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.18em]">
        <span style={{ color: theme.accent }}>03 — Momentum</span>
        <span style={{ color: theme.muted }}>{stats.longestStreakRange}</span>
      </div>

      <div className="my-auto grid items-center gap-5 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-6">
          <h2
            className="text-[clamp(2.7rem,8.8vw,5.6rem)] leading-[0.9] font-medium tracking-[-0.048em] tabular-nums"
            style={{ color: theme.ink }}
          >
            <MaskLine delay={80}>{animatedStreak} days,</MaskLine>
            <MaskLine delay={180} style={{ color: theme.accent }}>
              unbroken.
            </MaskLine>
          </h2>

          <p
            className="wrapped-fade mt-4 max-w-md text-sm leading-relaxed sm:mt-5 sm:text-base"
            style={{ color: theme.muted, animationDelay: '300ms' }}
          >
            Nearly seven straight weeks without missing a single day. Consistency carried the work further than inspiration ever could.
          </p>
        </div>

        <div className="lg:col-span-6 lg:flex lg:justify-end">
          <StreakPulseVisual
            streakDays={stats.longestStreakDays}
            longestStreak={stats.longestStreak}
            peakCount={stats.peakCount}
            peakDateLabel={stats.peakDateLabel}
            theme={theme}
          />
        </div>
      </div>

      <div>
        <div className="wrapped-rule h-px w-full" style={{ backgroundColor: theme.rule, animationDelay: '340ms' }} />
        <div
          className="wrapped-fade mt-3 flex flex-wrap items-baseline justify-between gap-2 font-mono text-[11px] tabular-nums sm:mt-4 sm:text-xs"
          style={{ animationDelay: '400ms' }}
        >
          <span className="uppercase tracking-[0.12em]" style={{ color: theme.muted }}>
            Peak · {stats.peakDateLabel}, 2026
          </span>
          <span className="text-xs font-medium sm:text-sm" style={{ color: theme.accent }}>
            {stats.peakCount} contributions
          </span>
        </div>
      </div>
    </div>
  );
}

/** 04 — Void Charcoal × Pure Bone × Sage Emerald Rhythm */
export function RhythmSlide({ stats, theme }: WrappedSlideProps) {
  const maxMonth = Math.max(...stats.monthly.map((m) => m.count), 1);
  const [hoveredMonth, setHoveredMonth] = useState<number | null>(null);
  const activeMonth = hoveredMonth !== null ? stats.monthly[hoveredMonth] : stats.peakMonth;

  return (
    <div className="flex h-full w-full flex-col justify-between py-4 sm:py-6">
      <div className="wrapped-fade font-mono text-[11px] uppercase tracking-[0.18em]" style={{ color: theme.accent }}>
        04 — Rhythm
      </div>

      <div className="my-auto">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2
              className="text-[clamp(2.4rem,8vw,5rem)] leading-[0.94] font-medium tracking-[-0.045em]"
              style={{ color: theme.ink }}
            >
              <MaskLine delay={60}>{stats.peakMonth.fullLabel}</MaskLine>
              <MaskLine delay={150} style={{ color: theme.accent }}>
                carried the year.
              </MaskLine>
            </h2>

            <p
              className="wrapped-fade mt-4 max-w-md text-sm sm:text-base"
              style={{ color: theme.muted, animationDelay: '240ms' }}
            >
              <strong className="font-medium tabular-nums" style={{ color: theme.ink }}>
                {activeMonth.fullLabel}: {activeMonth.count.toLocaleString()}
              </strong>{' '}
              contributions across {activeMonth.activeDays} active days.
            </p>
          </div>

          <WeekdayCadenceVisual
            weekdays={stats.weekdays}
            busiestIndex={stats.busiestWeekday.index}
            theme={theme}
          />
        </div>

        {/* Interactive 12-month animated silhouette bar chart */}
        <div
          className="mt-6 grid h-32 grid-cols-12 items-end gap-1.5 sm:mt-10 sm:h-48 sm:gap-4"
          data-wrapped-interactive="true"
          role="img"
          aria-label={`Monthly 2026 contributions chart peaking in ${stats.peakMonth.fullLabel}`}
        >
          {stats.monthly.map((bucket, idx) => {
            const pct = Math.max(5, Math.round((bucket.count / maxMonth) * 100));
            const isPeak = bucket.index === stats.peakMonth.index;
            const isFocused = hoveredMonth !== null ? idx === hoveredMonth : isPeak;
            return (
              <button
                key={bucket.label}
                type="button"
                onMouseEnter={() => setHoveredMonth(idx)}
                onMouseLeave={() => setHoveredMonth(null)}
                onFocus={() => setHoveredMonth(idx)}
                onBlur={() => setHoveredMonth(null)}
                onClick={(e) => { e.stopPropagation(); setHoveredMonth((prev) => (prev === idx ? null : idx)); }}
                aria-label={`${bucket.fullLabel}: ${bucket.count} contributions`}
                className="flex h-full flex-col items-center justify-end gap-2"
              >
                <span
                  className="font-mono text-[10px] tabular-nums transition-colors"
                  style={{ color: isFocused ? theme.accent : 'transparent' }}
                >
                  {isFocused ? bucket.count : '·'}
                </span>
                <div className="flex w-full flex-1 items-end">
                  <div
                    className={`wrapped-bar-grow w-full rounded-[2px] transition-all duration-200 ${
                      isFocused ? 'wrapped-peak-breathe' : ''
                    }`}
                    style={{
                      height: `${pct}%`,
                      backgroundColor: isFocused
                        ? theme.accent
                        : isPeak
                          ? 'rgba(52, 211, 153, 0.38)'
                          : 'rgba(244, 243, 238, 0.16)',
                      animationDelay: `${160 + idx * 35}ms`,
                    }}
                  />
                </div>
                <span
                  className="font-mono text-[10px] uppercase tracking-[0.06em] transition-colors"
                  style={{ color: isFocused ? theme.accent : theme.muted }}
                >
                  {bucket.label.slice(0, 1)}
                  <span className="hidden sm:inline">{bucket.label.slice(1, 3)}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <div className="wrapped-rule h-px w-full" style={{ backgroundColor: theme.rule, animationDelay: '360ms' }} />
        <div
          className="wrapped-fade mt-4 flex flex-wrap items-center justify-between gap-2 font-mono text-xs tabular-nums"
          style={{ color: theme.muted, animationDelay: '420ms' }}
        >
          <span>
            Busiest day: <strong className="font-medium" style={{ color: theme.ink }}>{stats.busiestWeekday.label}</strong>
          </span>
          <span>
            Weekend share: <strong className="font-medium" style={{ color: theme.accent }}>{stats.weekendSharePct}%</strong>
          </span>
        </div>
      </div>
    </div>
  );
}

/** 05 — Midnight Forest × Warm Linen × Chartreuse Editorial Ledger */
export function ShippedSlide({ stats, theme }: WrappedSlideProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number>(0);
  const [manualLock, setManualLock] = useState(false);
  const projectCount = stats.projects2026.length;

  // Gently auto-spotlight through shipped projects until visitor hovers/selects one
  useEffect(() => {
    if (manualLock || projectCount <= 1) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => {
      setHoveredIdx((prev) => (prev + 1) % projectCount);
    }, 2400);
    return () => window.clearInterval(id);
  }, [manualLock, projectCount]);

  const previewProject = stats.projects2026[hoveredIdx] ?? stats.projects2026[0];

  return (
    <div className="flex h-full w-full flex-col justify-between py-4 sm:py-6">
      <div className="wrapped-fade flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.18em]">
        <span style={{ color: theme.accent }}>05 — Shipped</span>
        <span style={{ color: theme.muted }}>{stats.projects2026.length} Systems Live</span>
      </div>

      <div className="my-auto grid gap-5 lg:grid-cols-12 lg:items-center lg:gap-8">
        <div className="min-w-0 lg:col-span-7">
          <h2
            className="text-[clamp(1.9rem,6.4vw,4rem)] leading-[0.95] font-medium tracking-[-0.045em]"
            style={{ color: theme.ink }}
          >
            <MaskLine delay={50}>Seven systems,</MaskLine>
            <MaskLine delay={140} style={{ color: theme.accent }}>
              zero shelfware.
            </MaskLine>
          </h2>

          {/* Mobile compact active-project plate preview (tapping any row swaps live) */}
          {previewProject?.imageUrl && (
            <div className="wrapped-fade mt-3.5 flex min-w-0 items-center gap-3 overflow-hidden rounded-[6px] p-2 lg:hidden" style={{ boxShadow: `inset 0 0 0 1px ${theme.rule}` }}>
              <img
                key={`m-${previewProject.id}`}
                src={previewProject.imageUrl}
                alt=""
                className="wrapped-plate-zoom h-12 w-20 shrink-0 rounded-[4px] object-cover object-top"
              />
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-medium" style={{ color: theme.ink }}>
                  {previewProject.title.split(/\s+[—–]\s+/)[0]?.trim() || previewProject.title}
                </div>
                <div className="mt-0.5 truncate font-mono text-[10px]" style={{ color: theme.muted }}>
                  {previewProject.role}
                </div>
              </div>
            </div>
          )}

          {/* Unboxed Swiss hairline index */}
          <div className="mt-4 border-t lg:mt-6" style={{ borderColor: theme.rule }}>
            {stats.projects2026.map((project, idx) => {
              const shortTitle = project.title.split(/\s+[—–]\s+/)[0]?.trim() || project.title;
              const href = project.liveUrl || project.repoUrl;
              const isActive = hoveredIdx === idx;
              return (
                <div
                  key={project.id}
                  data-wrapped-interactive="true"
                  onMouseEnter={() => {
                    setManualLock(true);
                    setHoveredIdx(idx);
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    setManualLock(true);
                    setHoveredIdx(idx);
                  }}
                  className="wrapped-fade flex cursor-pointer items-center justify-between gap-3 border-b py-2 transition-opacity duration-200 sm:py-2.5"
                  style={{
                    borderColor: theme.rule,
                    opacity: isActive ? 1 : 0.72,
                    animationDelay: `${160 + idx * 40}ms`,
                  }}
                >
                  <div className="flex min-w-0 items-baseline gap-3">
                    <span className="font-mono text-[11px] tabular-nums" style={{ color: isActive ? theme.accent : theme.muted }}>
                      {project.index}
                    </span>
                    <span className="truncate text-sm font-medium tracking-[-0.015em] sm:text-base" style={{ color: theme.ink }}>
                      {shortTitle}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="hidden font-mono text-[10px] uppercase tracking-[0.12em] sm:inline" style={{ color: theme.muted }}>
                      {project.category}
                    </span>
                    {href && (
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-wrapped-interactive="true"
                        onClick={(e) => e.stopPropagation()}
                        onFocus={() => setHoveredIdx(idx)}
                        aria-label={`Open ${shortTitle}`}
                        className="inline-flex h-7 w-7 items-center justify-center transition-transform hover:translate-x-0.5 hover:-translate-y-0.5"
                        style={{ color: isActive ? theme.accent : theme.muted }}
                      >
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {previewProject?.imageUrl && (
          <div className="wrapped-fade hidden lg:col-span-5 lg:block" style={{ animationDelay: '260ms' }}>
            <div className="overflow-hidden rounded-[6px]" style={{ boxShadow: `0 0 0 1px ${theme.rule}` }}>
              <img key={previewProject.id} src={previewProject.imageUrl} alt={previewProject.title} className="wrapped-plate-zoom aspect-[16/10] w-full object-cover object-top" />
            </div>
            <div className="mt-3 flex items-baseline justify-between gap-3 font-mono text-[11px]">
              <span className="truncate" style={{ color: theme.ink }}>{previewProject.role}</span>
              <span style={{ color: theme.muted }}>{previewProject.timeline}</span>
            </div>
          </div>
        )}
      </div>

      <div className="wrapped-fade flex flex-wrap items-center gap-x-6 gap-y-1 font-mono text-[11px] uppercase tracking-[0.12em]" style={{ color: theme.muted, animationDelay: '400ms' }}>
        {stats.categoryCounts.map((c) => (
          <span key={c.label}>
            <strong className="font-medium" style={{ color: theme.ink }}>{c.count}</strong> {c.label}
          </span>
        ))}
      </div>
    </div>
  );
}
