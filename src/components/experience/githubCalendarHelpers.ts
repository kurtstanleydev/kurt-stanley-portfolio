import type { ContributionDay, GitHubActivityPayload } from '../../utils/githubClient';
import type { PrecomputedDay, PrecomputedWeek } from './ContributionGrid';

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

export interface ComputedContributionCalendar {
  monthMarkers: Array<{ colIndex: number; label: string }>;
  flatDays: PrecomputedDay[];
  weeks: PrecomputedWeek[];
  consistencyPct: number;
  weeklyAvg: number;
  peakCount: number;
  peakDateLabel: string;
  totalLabel: string;
}

const calendarCache = new WeakMap<GitHubActivityPayload, ComputedContributionCalendar>();

export function mergeAvailableYears(prev: number[], next: number[]): number[] {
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

/**
 * Memoized (WeakMap) calendar precomputation so switching between cached years
 * skips all 365+ Intl.DateTimeFormat calls and swaps in < 1 ms.
 */
export function computeContributionCalendar(
  activity: GitHubActivityPayload
): ComputedContributionCalendar {
  const cached = calendarCache.get(activity);
  if (cached) return cached;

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

  const result: ComputedContributionCalendar = {
    monthMarkers: markers,
    flatDays,
    weeks,
    consistencyPct,
    weeklyAvg,
    peakCount: resolvedPeak?.count ?? 0,
    peakDateLabel,
    totalLabel: `${activity.totalContributions.toLocaleString()} GitHub contributions ${timeframeLabel} across ${activity.activeDays} active days`,
  };
  calendarCache.set(activity, result);
  return result;
}
