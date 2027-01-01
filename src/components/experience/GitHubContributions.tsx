import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useReveal } from '../../hooks/useReveal';
import {
  fetchGitHubActivity,
  getCachedGitHubActivity,
  type ContributionDay,
  type ContributionLevel,
  type GitHubActivityPayload,
} from '../../utils/githubClient';
import { safeHref } from '../../utils/url';
import {
  ContributionGrid,
  LEVEL_CLASSES,
  LEVEL_LABELS,
  type PrecomputedDay,
  type PrecomputedWeek,
} from './ContributionGrid';
import { GitHubYearSelector } from './GitHubYearSelector';

export interface GitHubContributionsProps {
  githubUrl?: string;
}

const MONTH_FORMATTER = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  timeZone: 'UTC',
});

const FULL_DATE_FORMATTER = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
});

const SHORT_DATE_FORMATTER = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});

const SKELETON_WEEKS = Array.from({ length: 53 });
const SKELETON_DAYS = Array.from({ length: 7 });

function mergeAvailableYears(prev: number[], next: number[]): number[] {
  if (next.length === 0) return prev;
  const merged = Array.from(new Set([...prev, ...next])).sort((a, b) => b - a);
  if (merged.length === prev.length && merged.every((y, i) => y === prev[i])) return prev;
  return merged;
}

function formatDayReadout(day: ContributionDay): string {
  const formattedDate = FULL_DATE_FORMATTER.format(new Date(`${day.date}T00:00:00Z`));
  if (day.count === 0) return `No contributions on ${formattedDate}`;
  return `${day.count} ${day.count === 1 ? 'contribution' : 'contributions'} on ${formattedDate}`;
}

/** Lazily loaded monochrome GitHub contributions heatmap paired with Experience & Skills. */
export const GitHubContributions = memo(function GitHubContributions({
  githubUrl,
}: GitHubContributionsProps) {
  const { ref: revealRef, isVisible } = useReveal<HTMLDivElement>();
  const sectionRef = useRef<HTMLDivElement>(null);
  const selectedCellRef = useRef<HTMLElement | null>(null);

  const [shouldFetch, setShouldFetch] = useState(
    () => Boolean(getCachedGitHubActivity(null)) || typeof IntersectionObserver === 'undefined'
  );
  const [selectedYear, setSelectedYear] = useState<number | null>(null);
  const [activity, setActivity] = useState<GitHubActivityPayload | null>(() =>
    getCachedGitHubActivity(null)
  );
  const [availableYears, setAvailableYears] = useState<number[]>(
    () => getCachedGitHubActivity(null)?.availableYears ?? []
  );
  const [isSwitchingYear, setIsSwitchingYear] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [yearError, setYearError] = useState<string | null>(null);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [activeLevelFilter, setActiveLevelFilter] = useState<ContributionLevel | null>(null);

  const fallbackProfileHref = safeHref(githubUrl);

  useEffect(() => {
    if (shouldFetch) return;
    const node = sectionRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldFetch(true);
          observer.disconnect();
        }
      },
      { rootMargin: '650px 0px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [shouldFetch]);

  useEffect(() => {
    if (!shouldFetch) return;

    const cached = getCachedGitHubActivity(selectedYear);
    if (cached) {
      if (selectedCellRef.current) {
        delete selectedCellRef.current.dataset.selected;
        selectedCellRef.current = null;
      }
      setSelectedIdx(null);
      setHoveredIdx(null);
      setActivity(cached);
      setAvailableYears((prev) => mergeAvailableYears(prev, cached.availableYears));
      setHasError(false);
      setYearError(null);
      setIsSwitchingYear(false);
      return;
    }

    let cancelled = false;
    setIsSwitchingYear(true);
    setYearError(null);

    void (async () => {
      try {
        const json = await fetchGitHubActivity(selectedYear);
        if (cancelled) return;
        if (selectedCellRef.current) {
          delete selectedCellRef.current.dataset.selected;
          selectedCellRef.current = null;
        }
        setSelectedIdx(null);
        setHoveredIdx(null);
        setActivity(json);
        setAvailableYears((prev) => mergeAvailableYears(prev, json.availableYears));
        setHasError(false);
        setYearError(null);
      } catch (err) {
        if (cancelled) return;
        console.warn('GitHub activity unavailable:', err);
        setActivity((current) => {
          if (!current) setHasError(true);
          else setYearError(`Unable to load ${selectedYear ?? 'recent'} activity right now.`);
          return current;
        });
      } finally {
        if (!cancelled) setIsSwitchingYear(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [shouldFetch, selectedYear]);

  const calendar = useMemo(() => {
    if (!activity) return null;
    const rawMarkers: Array<{ colIndex: number; label: string }> = [];
    const flatDays: PrecomputedDay[] = [];
    const weeks: PrecomputedWeek[] = [];
    let lastMonth = -1;
    let peakDay: ContributionDay | null = null;

    activity.weeks.forEach((week, colIndex) => {
      const firstDay = week[0];
      const firstWeekday = firstDay
        ? new Date(`${firstDay.date}T00:00:00Z`).getUTCDay()
        : 0;

      if (firstDay) {
        const firstDate = new Date(`${firstDay.date}T00:00:00Z`);
        const month = firstDate.getUTCMonth();
        if (month !== lastMonth) {
          rawMarkers.push({
            colIndex,
            label: MONTH_FORMATTER.format(firstDate),
          });
          lastMonth = month;
        }
      }

      const preDays: PrecomputedDay[] = week.map((day) => {
        if (!peakDay || day.count > peakDay.count) {
          peakDay = day;
        }
        const flatIdx = flatDays.length;
        const preDay: PrecomputedDay = {
          ...day,
          flatIdx,
          readout: formatDayReadout(day),
        };
        flatDays.push(preDay);
        return preDay;
      });

      weeks.push({
        padKeys: Array.from({ length: firstWeekday }, (_, i) => i),
        days: preDays,
      });
    });

    // Drop a leading 1-2 week stub if the next month starts right beside it (prevents dropping Dec).
    const markers = rawMarkers.filter((marker, idx) => {
      if (idx === 0 && rawMarkers[1] && rawMarkers[1].colIndex - marker.colIndex < 3) {
        return false;
      }
      if (idx > 0 && marker.colIndex - rawMarkers[idx - 1].colIndex < 3) {
        return false;
      }
      return true;
    });

    const totalDays = flatDays.length || 365;
    const consistencyPct = Math.round((activity.activeDays / totalDays) * 100);
    const weeklyAvg = Math.round(activity.totalContributions / Math.max(1, weeks.length));
    const resolvedPeak = peakDay as ContributionDay | null;
    const peakDateLabel = resolvedPeak
      ? SHORT_DATE_FORMATTER.format(new Date(`${resolvedPeak.date}T00:00:00Z`))
      : '';

    const timeframeLabel =
      activity.year === null ? 'in the last year' : `in ${activity.year}`;

    return {
      monthMarkers: markers,
      flatDays,
      weeks,
      consistencyPct,
      weeklyAvg,
      peakCount: resolvedPeak?.count ?? 0,
      peakDateLabel,
      totalLabel: `${activity.totalContributions.toLocaleString()} GitHub contributions ${timeframeLabel} across ${activity.activeDays} active days`,
    };
  }, [activity]);

  const handleHoverIdx = useMemo(
    () => (idx: number | null) => {
      setHoveredIdx((prev) => (prev === idx ? prev : idx));
    },
    []
  );

  const handleToggleIdx = useMemo(
    () => (idx: number, cellEl: HTMLElement) => {
      if (selectedCellRef.current && selectedCellRef.current !== cellEl) {
        delete selectedCellRef.current.dataset.selected;
      }
      if (selectedCellRef.current === cellEl) {
        delete cellEl.dataset.selected;
        selectedCellRef.current = null;
        setSelectedIdx(null);
      } else {
        cellEl.dataset.selected = 'true';
        selectedCellRef.current = cellEl;
        setSelectedIdx(idx);
      }
    },
    []
  );

  const currentUtcYear = new Date().getUTCFullYear();
  const displayYear = activity?.year ?? selectedYear;
  const isCompletedPastYear = displayYear !== null && displayYear < currentUtcYear;
  const profileHref = safeHref(activity?.profileUrl) ?? fallbackProfileHref;
  const profileHandle = activity?.username ? `github.com/${activity.username}` : 'GitHub';
  const activeDayIdx = hoveredIdx ?? selectedIdx;
  const activeDayReadout =
    calendar && activeDayIdx !== null ? calendar.flatDays[activeDayIdx]?.readout : undefined;

  return (
    <div
      ref={sectionRef}
      className="relative mt-10 pt-8 sm:mt-12 sm:pt-10"
    >
      <span
        aria-hidden="true"
        className="scroll-divider-draw pointer-events-none absolute top-0 right-0 left-0 h-px bg-zinc-950/[0.08] dark:bg-white/[0.09]"
      />
      <div
        ref={revealRef}
        className={`reveal flex flex-wrap items-baseline justify-between gap-2 pb-4 sm:pb-5 ${
          isVisible ? 'reveal-visible' : ''
        }`}
      >
        <h3 className="font-mono text-[11px] uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">
          GitHub Activity
        </h3>

        {profileHref && (
          <a
            href={profileHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center gap-1 font-mono text-xs text-zinc-600 transition-colors hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50 lg:min-h-[36px]"
          >
            <span>{profileHandle}</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        )}
      </div>

      <div className="flex flex-col gap-3 md:flex-row md:items-start md:gap-4">
        <div
          className={`surface-card scroll-build-aperture relative min-w-0 flex-1 rounded-lg bg-white p-4 ring-1 ring-zinc-950/[0.085] dark:bg-[#111113] dark:ring-white/[0.11] sm:p-5 ${
            isVisible ? 'reveal-visible' : ''
          }`}
        >
        {hasError ? (
          <div className="flex flex-col items-start justify-between gap-3 py-4 sm:flex-row sm:items-center">
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Live GitHub contribution calendar is temporarily unavailable.
            </p>
            {profileHref && (
              <a
                href={profileHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-md bg-[#FCFCFB] px-3 py-1.5 text-xs font-medium text-zinc-900 ring-1 ring-zinc-950/[0.1] transition-colors hover:bg-zinc-50 dark:bg-[#0D0D10] dark:text-zinc-100 dark:ring-white/[0.12] sm:min-h-[38px]"
              >
                <span>View on GitHub</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            )}
          </div>
        ) : !activity ? (
          <div aria-busy="true" aria-label="Loading GitHub contribution heatmap">
            <div className="mb-4 grid grid-cols-2 gap-3 border-b border-zinc-950/[0.06] pb-4 dark:border-white/[0.08] sm:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="space-y-1.5">
                  <div className="h-2.5 w-16 rounded bg-zinc-950/[0.06] dark:bg-white/[0.07]" />
                  <div className="h-5 w-20 rounded bg-zinc-950/[0.08] dark:bg-white/[0.09]" />
                </div>
              ))}
            </div>
            <div
              className="grid gap-[3px] pt-4"
              style={{ gridTemplateColumns: `repeat(${SKELETON_WEEKS.length}, minmax(0, 1fr))` }}
            >
              {SKELETON_WEEKS.map((_, wIdx) => (
                <div key={wIdx} className="grid grid-rows-7 gap-[3px]">
                  {SKELETON_DAYS.map((__, dIdx) => (
                    <span
                      key={dIdx}
                      className="aspect-square w-full rounded-[2px] bg-zinc-950/[0.04] dark:bg-white/[0.05]"
                    />
                  ))}
                </div>
              ))}
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-zinc-950/[0.06] pt-3 font-mono text-[11px] text-zinc-500 dark:border-white/[0.08] dark:text-zinc-400">
              <span>Loading contribution history...</span>
            </div>
          </div>
        ) : calendar && activity ? (
          <div className={`transition-opacity duration-150 ${isSwitchingYear ? 'opacity-55' : 'opacity-100'}`}>
            <dl className="reveal-stagger mb-4 grid grid-cols-2 gap-x-4 gap-y-3 border-b border-zinc-950/[0.06] pb-4 dark:border-white/[0.08] sm:grid-cols-4">
              <div>
                <dt className="font-mono text-[10px] uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">
                  {displayYear === null ? 'Last 12 Months' : `${displayYear} Total`}
                </dt>
                <dd className="mt-1 font-mono text-base font-medium tabular-nums text-zinc-950 dark:text-zinc-50">
                  {activity.totalContributions.toLocaleString()}
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">
                  Active Days
                </dt>
                <dd className="mt-1 font-mono text-base font-medium tabular-nums text-zinc-950 dark:text-zinc-50">
                  {activity.activeDays}{' '}
                  <span className="text-xs font-normal text-zinc-500 dark:text-zinc-400">
                    ({calendar.consistencyPct}%)
                  </span>
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">
                  Streak
                </dt>
                <dd className="mt-1 font-mono text-base font-medium tabular-nums text-zinc-950 dark:text-zinc-50">
                  {activity.longestStreak}d{' '}
                  <span className="text-xs font-normal text-zinc-500 dark:text-zinc-400">
                    {isCompletedPastYear ? 'best' : `best · ${activity.currentStreak}d now`}
                  </span>
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">
                  Weekly Avg
                </dt>
                <dd className="mt-1 font-mono text-base font-medium tabular-nums text-zinc-950 dark:text-zinc-50">
                  {calendar.weeklyAvg}{' '}
                  {calendar.peakCount > 0 && (
                    <span className="text-xs font-normal text-zinc-500 dark:text-zinc-400">
                      · {calendar.peakCount} peak ({calendar.peakDateLabel})
                    </span>
                  )}
                </dd>
              </div>
            </dl>

            <ContributionGrid
              weeks={calendar.weeks}
              monthMarkers={calendar.monthMarkers}
              totalLabel={calendar.totalLabel}
              activeLevelFilter={activeLevelFilter}
              initialScrollAlign={isCompletedPastYear ? 'start' : 'end'}
              onHoverIdx={handleHoverIdx}
              onToggleIdx={handleToggleIdx}
            />

            <div className="mt-3 flex flex-col gap-2 border-t border-zinc-950/[0.06] pt-3 font-mono text-[11px] tabular-nums dark:border-white/[0.08] sm:flex-row sm:items-center sm:justify-between">
              <span
                className={
                  activeDayReadout
                    ? 'font-medium text-zinc-950 dark:text-zinc-50'
                    : 'text-zinc-500 dark:text-zinc-400'
                }
              >
                {yearError ??
                  activeDayReadout ??
                  (activeLevelFilter !== null ? (
                    `Filtering: ${LEVEL_LABELS[activeLevelFilter]} (tap again to reset)`
                  ) : (
                    <>
                      <span className="sm:hidden">Tap any day · Swipe for history</span>
                      <span className="hidden sm:inline">Hover or tap any day to inspect activity</span>
                    </>
                  ))}
              </span>

              <div className="flex items-center justify-between gap-2 sm:justify-end">
                <div className="flex items-center gap-0.5 text-zinc-500 dark:text-zinc-400">
                  <span className="mr-1">Less</span>
                  {([0, 1, 2, 3, 4] as const).map((lvl) => {
                    const isActive = activeLevelFilter === lvl;
                    return (
                      <button
                        key={lvl}
                        type="button"
                        aria-pressed={isActive}
                        aria-label={`Filter heatmap by ${LEVEL_LABELS[lvl].toLowerCase()}`}
                        title={`Filter: ${LEVEL_LABELS[lvl]}`}
                        onClick={() =>
                          setActiveLevelFilter((prev) => (prev === lvl ? null : lvl))
                        }
                        className="group inline-flex h-7 w-7 touch-manipulation items-center justify-center rounded sm:h-5 sm:w-5"
                      >
                        <span
                          className={`h-[11px] w-[11px] rounded-[2px] transition-transform group-hover:scale-110 ${
                            LEVEL_CLASSES[lvl]
                          } ${
                            isActive
                              ? 'ring-1 ring-zinc-950 ring-offset-1 dark:ring-white dark:ring-offset-[#111113]'
                              : ''
                          }`}
                        />
                      </button>
                    );
                  })}
                  <span className="ml-1">More</span>
                </div>
              </div>
            </div>
          </div>
        ) : null}
        </div>

        {!hasError && availableYears.length > 0 && (
          <GitHubYearSelector
            availableYears={availableYears}
            currentYear={currentUtcYear}
            selectedYear={selectedYear}
            isLoading={isSwitchingYear}
            onSelectYear={setSelectedYear}
          />
        )}
      </div>
    </div>
  );
});
