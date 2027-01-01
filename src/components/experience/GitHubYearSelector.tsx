import { memo } from 'react';

export interface GitHubYearSelectorProps {
  availableYears: number[];
  currentYear: number;
  selectedYear: number | null;
  isLoading: boolean;
  onSelectYear: (year: number | null) => void;
  onPrefetchYear?: (year: number | null) => void;
}

/**
 * GitHub-style vertical year rail alongside the contribution card on desktop
 * and compact horizontal strip on mobile. Selecting the current year displays
 * the rolling last-12-months view (matching GitHub's profile behavior), while
 * prior years show their full Jan–Dec calendar.
 */
export const GitHubYearSelector = memo(function GitHubYearSelector({
  availableYears,
  currentYear,
  selectedYear,
  isLoading,
  onSelectYear,
  onPrefetchYear,
}: GitHubYearSelectorProps) {
  const years = availableYears.length > 0 ? availableYears : [currentYear];
  const topYear = years[0] ?? currentYear;
  const activeYear = selectedYear ?? topYear;

  return (
    <nav
      aria-label="Filter GitHub activity by year"
      className="no-scrollbar order-first flex shrink-0 items-center gap-1.5 overflow-x-auto pb-0.5 md:order-none md:max-h-[268px] md:w-[88px] md:flex-col md:items-stretch md:gap-1 md:overflow-x-visible md:overflow-y-auto md:pb-0"
    >
      {years.map((year) => {
        const isActive = activeYear === year;
        const isTopRollingYear = year === topYear;
        const targetYear = isTopRollingYear ? null : year;
        return (
          <button
            key={year}
            type="button"
            aria-current={isActive ? 'true' : undefined}
            aria-label={
              isTopRollingYear ? `${year} (last 12 months)` : `Contributions in ${year}`
            }
            disabled={isLoading && isActive}
            onMouseEnter={() => onPrefetchYear?.(targetYear)}
            onFocus={() => onPrefetchYear?.(targetYear)}
            onTouchStart={() => onPrefetchYear?.(targetYear)}
            onClick={() => onSelectYear(targetYear)}
            className={`inline-flex min-h-[36px] shrink-0 touch-manipulation items-center justify-center rounded-md px-3 font-mono text-xs tabular-nums transition-colors md:min-h-[34px] md:w-full md:justify-start md:px-3.5 ${
              isActive
                ? 'bg-zinc-950 font-medium text-zinc-50 dark:bg-zinc-100 dark:text-zinc-950'
                : 'text-zinc-500 hover:bg-zinc-950/[0.05] hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/[0.06] dark:hover:text-zinc-100'
            }`}
          >
            {year}
          </button>
        );
      })}
    </nav>
  );
});
