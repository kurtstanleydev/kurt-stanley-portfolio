import type { PortfolioData, ProjectItem } from '../../data/portfolio';
import type { ContributionDay, GitHubActivityPayload } from '../../utils/githubClient';

export interface MonthlyBucket {
  index: number;
  label: string;
  fullLabel: string;
  count: number;
  activeDays: number;
}

export interface WeekdayBucket {
  index: number;
  label: string;
  shortLabel: string;
  count: number;
}

export interface StackEntry {
  name: string;
  count: number;
}

export interface Wrapped2026Stats {
  year: 2026;
  isLiveGitHub: boolean;
  totalContributions: number;
  activeDays: number;
  totalDays: number;
  consistencyPct: number;
  longestStreak: number;
  longestStreakRange: string;
  peakCount: number;
  peakDateLabel: string;
  weeklyAvg: number;
  monthly: MonthlyBucket[];
  peakMonth: MonthlyBucket;
  weekdays: WeekdayBucket[];
  busiestWeekday: WeekdayBucket;
  weekendSharePct: number;
  projects2026: ProjectItem[];
  categoryCounts: Array<{ label: string; count: number }>;
  topStack: StackEntry[];
  uniqueTechCount: number;
  archetypeTitle: string;
  archetypeTagline: string;
  archetypeTraits: Array<{ label: string; value: string }>;
  weeks: ContributionDay[][];
  allDays: ContributionDay[];
  weeklyTotals: number[];
  longestStreakDays: ContributionDay[];
}

const MONTH_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
] as const;

const MONTH_FULL = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
] as const;

const WEEKDAY_FULL = [
  'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday',
] as const;

const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

const SHORT_DATE_FMT = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});

function formatIsoDay(iso: string): string {
  const dt = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(dt.getTime()) ? iso : SHORT_DATE_FMT.format(dt);
}

function normalizeTechName(raw: string): string {
  const trimmed = raw.trim();
  if (/^laravel/i.test(trimmed)) return 'Laravel';
  if (/^next\.?js/i.test(trimmed)) return 'Next.js';
  if (/^react/i.test(trimmed)) return 'React';
  if (/^tailwind/i.test(trimmed)) return 'Tailwind CSS';
  if (/^postgresql/i.test(trimmed)) return 'PostgreSQL';
  if (/^three\.?js/i.test(trimmed)) return 'Three.js';
  if (/^node\.?js/i.test(trimmed)) return 'Node.js';
  return trimmed;
}

function computeStreakRange(days: ContributionDay[]): {
  length: number;
  range: string;
  days: ContributionDay[];
} {
  let bestLen = 0;
  let bestStartIdx = 0;
  let runLen = 0;
  let runStartIdx = 0;

  for (let i = 0; i < days.length; i += 1) {
    if (days[i].count > 0) {
      if (runLen === 0) runStartIdx = i;
      runLen += 1;
      if (runLen > bestLen) {
        bestLen = runLen;
        bestStartIdx = runStartIdx;
      }
    } else {
      runLen = 0;
    }
  }

  if (bestLen === 0) {
    return { length: 0, range: '2026', days: [] };
  }
  const streakSlice = days.slice(bestStartIdx, bestStartIdx + bestLen);
  const first = streakSlice[0]?.date ?? '';
  const last = streakSlice[streakSlice.length - 1]?.date ?? '';
  return {
    length: bestLen,
    range: `${formatIsoDay(first)} — ${formatIsoDay(last)}`,
    days: streakSlice,
  };
}

function deriveArchetype(
  consistencyPct: number,
  projectCount: number,
  uniqueTechCount: number,
  longestStreak: number
): { title: string; tagline: string } {
  if (consistencyPct >= 70 && uniqueTechCount >= 14) {
    return {
      title: 'THE SYSTEMS SHIPPER',
      tagline: 'Full-stack breadth meets daily execution — from Laravel ERPs to Rust desktop engines.',
    };
  }
  if (longestStreak >= 30 || consistencyPct >= 60) {
    return {
      title: 'THE RELENTLESS BUILDER',
      tagline: 'High-cadence shipping with zero-break momentum across web, 3D, and tooling.',
    };
  }
  if (projectCount >= 5) {
    return {
      title: 'THE PRODUCT ARCHITECT',
      tagline: 'Turning complex specs into live production systems without leaving half-built drafts.',
    };
  }
  return {
    title: 'THE CRAFT ENGINEER',
    tagline: 'Intentional software built end to end with sharp architecture and real-world polish.',
  };
}

export function buildWrapped2026Stats(
  portfolio: PortfolioData,
  activity: GitHubActivityPayload | null
): Wrapped2026Stats {
  const projects2026 = portfolio.projects.filter((p) => String(p.year).includes('2026'));
  const projects = projects2026.length > 0 ? projects2026 : portfolio.projects;

  const categoryMap = new Map<string, number>();
  const stackMap = new Map<string, number>();
  for (const project of projects) {
    categoryMap.set(project.category, (categoryMap.get(project.category) ?? 0) + 1);
    const seenInProject = new Set<string>();
    for (const tech of project.stack) {
      const normalized = normalizeTechName(tech);
      if (seenInProject.has(normalized)) continue;
      seenInProject.add(normalized);
      stackMap.set(normalized, (stackMap.get(normalized) ?? 0) + 1);
    }
  }

  const categoryCounts = Array.from(categoryMap.entries())
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count);

  const topStack = Array.from(stackMap.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, 8);

  const uniqueTechCount = stackMap.size;

  const flatDays = (activity?.weeks ?? [])
    .flat()
    .filter((d) => d.date.startsWith('2026-'))
    .sort((a, b) => a.date.localeCompare(b.date));

  const useDays =
    flatDays.length > 0 ? flatDays : (activity?.weeks ?? []).flat().sort((a, b) => a.date.localeCompare(b.date));

  const monthly: MonthlyBucket[] = MONTH_SHORT.map((label, index) => ({
    index,
    label,
    fullLabel: MONTH_FULL[index],
    count: 0,
    activeDays: 0,
  }));

  const weekdays: WeekdayBucket[] = WEEKDAY_FULL.map((label, index) => ({
    index,
    label,
    shortLabel: WEEKDAY_SHORT[index],
    count: 0,
  }));

  let peakCount = 0;
  let peakDate = '';
  let weekendCount = 0;
  let totalFromDays = 0;
  let activeDaysFromDays = 0;

  for (const day of useDays) {
    totalFromDays += day.count;
    if (day.count > 0) activeDaysFromDays += 1;
    if (day.count > peakCount) {
      peakCount = day.count;
      peakDate = day.date;
    }
    const dt = new Date(`${day.date}T00:00:00Z`);
    if (!Number.isNaN(dt.getTime())) {
      const m = dt.getUTCMonth();
      const w = dt.getUTCDay();
      monthly[m].count += day.count;
      if (day.count > 0) monthly[m].activeDays += 1;
      weekdays[w].count += day.count;
      if (w === 0 || w === 6) weekendCount += day.count;
    }
  }

  const isLiveGitHub = Boolean(activity && useDays.length > 0);
  const totalDays = Math.max(useDays.length, 365);
  const totalContributions = activity?.totalContributions ?? totalFromDays;
  const activeDays = activity?.activeDays ?? activeDaysFromDays;
  const consistencyPct = totalDays > 0 ? Math.round((activeDays / totalDays) * 100) : 0;

  const computedStreak = computeStreakRange(useDays);
  const longestStreak = activity?.longestStreak ?? computedStreak.length;
  const longestStreakRange = computedStreak.range;
  const peakDateLabel = peakDate ? formatIsoDay(peakDate) : 'Peak Sprint';
  const weeklyAvg = Math.round(totalContributions / Math.max(activity?.weeks.length ?? 52, 1));

  const peakMonth = monthly.reduce(
    (best, item) => (item.count > best.count ? item : best),
    monthly[0]
  );
  const busiestWeekday = weekdays.reduce(
    (best, item) => (item.count > best.count ? item : best),
    weekdays[0]
  );
  const weekendSharePct =
    totalFromDays > 0 ? Math.round((weekendCount / totalFromDays) * 100) : 28;

  const archetype = deriveArchetype(
    consistencyPct,
    projects.length,
    uniqueTechCount,
    longestStreak
  );

  const weeklyTotals = (activity?.weeks ?? []).map((w) =>
    w.reduce((sum, d) => sum + d.count, 0)
  );

  return {
    year: 2026,
    isLiveGitHub,
    totalContributions,
    activeDays,
    totalDays,
    consistencyPct,
    longestStreak,
    longestStreakRange,
    peakCount,
    peakDateLabel,
    weeklyAvg,
    monthly,
    peakMonth,
    weekdays,
    busiestWeekday,
    weekendSharePct,
    projects2026: projects,
    categoryCounts,
    topStack,
    uniqueTechCount,
    archetypeTitle: archetype.title,
    archetypeTagline: archetype.tagline,
    archetypeTraits: [
      { label: 'Consistency', value: `${consistencyPct}% of days` },
      { label: 'Shipped', value: `${projects.length} full systems` },
      { label: 'Stack Range', value: `${uniqueTechCount} technologies` },
    ],
    weeks: activity?.weeks ?? [],
    allDays: useDays,
    weeklyTotals,
    longestStreakDays: computedStreak.days,
  };
}
