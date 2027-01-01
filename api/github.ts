export type ContributionLevel = 0 | 1 | 2 | 3 | 4;

export interface ContributionDay {
  date: string;
  count: number;
  level: ContributionLevel;
}

export interface GitHubActivityResponse {
  ok: true;
  username: string;
  profileUrl: string;
  year: number | null;
  availableYears: number[];
  totalContributions: number;
  activeDays: number;
  currentStreak: number;
  longestStreak: number;
  source: 'graphql' | 'calendar';
  weeks: ContributionDay[][];
}

const DEFAULT_USERNAME = 'kurtstanleydev';
const USERNAME_REGEX = /^[a-zA-Z0-9-]{1,39}$/;
const MIN_GITHUB_YEAR = 2008;
const CACHE_TTL_MS = 10 * 60 * 1000;
const PAST_YEAR_CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const CACHE_HEADERS = {
  'Cache-Control': 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400',
  'X-Content-Type-Options': 'nosniff',
};
const PAST_YEAR_CACHE_HEADERS = {
  'Cache-Control': 'public, max-age=3600, s-maxage=604800, stale-while-revalidate=2592000',
  'X-Content-Type-Options': 'nosniff',
};

const warmCache = new Map<string, { expiresAt: number; payload: GitHubActivityResponse }>();
const accountStartYearCache = new Map<string, { expiresAt: number; startYear: number }>();
const ACCOUNT_YEAR_TTL_MS = 24 * 60 * 60 * 1000;

async function fetchAccountStartYear(username: string, currentYear: number): Promise<number | null> {
  const now = Date.now();
  const cached = accountStartYearCache.get(username);
  if (cached && cached.expiresAt > now) return cached.startYear;

  try {
    const res = await fetch(`https://api.github.com/users/${username}`, {
      headers: {
        Accept: 'application/vnd.github+json',
        'User-Agent': 'kurt-stanley-portfolio',
      },
      signal: AbortSignal.timeout(4_000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { created_at?: unknown };
    if (typeof data.created_at !== 'string') return null;
    const year = new Date(data.created_at).getUTCFullYear();
    if (!Number.isSafeInteger(year) || year < MIN_GITHUB_YEAR || year > currentYear) return null;
    accountStartYearCache.set(username, { expiresAt: now + ACCOUNT_YEAR_TTL_MS, startYear: year });
    return year;
  } catch {
    return null;
  }
}

function parseRequestedYear(
  rawYear: string | null,
  currentYear: number
): { ok: true; year: number | null } | { ok: false; error: string } {
  if (!rawYear || rawYear === 'last') {
    return { ok: true, year: null };
  }
  if (!/^\d{4}$/.test(rawYear)) {
    return { ok: false, error: 'Invalid year parameter.' };
  }
  const parsed = Number(rawYear);
  if (!Number.isSafeInteger(parsed) || parsed < MIN_GITHUB_YEAR || parsed > currentYear) {
    return { ok: false, error: `Year must be between ${MIN_GITHUB_YEAR} and ${currentYear}.` };
  }
  return { ok: true, year: parsed };
}

function normalizeAvailableYears(
  rawYears: unknown,
  currentYear: number,
  selectedYear: number | null
): number[] {
  const set = new Set<number>();
  if (Array.isArray(rawYears)) {
    for (const item of rawYears) {
      const y = Number(item);
      if (Number.isSafeInteger(y) && y >= MIN_GITHUB_YEAR && y <= currentYear) {
        set.add(y);
      }
    }
  }
  if (selectedYear !== null) set.add(selectedYear);
  if (set.size === 0) set.add(currentYear);
  return Array.from(set).sort((a, b) => b - a);
}

function jsonError(error: string, status: number, extraHeaders?: Record<string, string>): Response {
  return Response.json(
    { ok: false, error },
    {
      status,
      headers: {
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        ...extraHeaders,
      },
    }
  );
}

function normalizeLevel(value: unknown): ContributionLevel {
  if (typeof value === 'number' && Number.isFinite(value)) {
    const clamped = Math.max(0, Math.min(4, Math.round(value)));
    return clamped as ContributionLevel;
  }
  switch (value) {
    case 'FIRST_QUARTILE':
      return 1;
    case 'SECOND_QUARTILE':
      return 2;
    case 'THIRD_QUARTILE':
      return 3;
    case 'FOURTH_QUARTILE':
      return 4;
    default:
      return 0;
  }
}

function computeStats(
  days: ContributionDay[],
  includeCurrentStreak: boolean
): {
  activeDays: number;
  currentStreak: number;
  longestStreak: number;
} {
  let activeDays = 0;
  let longestStreak = 0;
  let run = 0;

  for (const day of days) {
    if (day.count > 0) {
      activeDays += 1;
      run += 1;
      if (run > longestStreak) longestStreak = run;
    } else {
      run = 0;
    }
  }

  let currentStreak = 0;
  if (includeCurrentStreak) {
    let idx = days.length - 1;
    if (idx >= 0 && days[idx].count === 0) {
      idx -= 1;
    }
    while (idx >= 0 && days[idx].count > 0) {
      currentStreak += 1;
      idx -= 1;
    }
  }

  return { activeDays, currentStreak, longestStreak };
}

function groupIntoWeeks(days: ContributionDay[]): ContributionDay[][] {
  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));
  const weeks: ContributionDay[][] = [];
  let currentWeek: ContributionDay[] = [];

  for (const day of sorted) {
    const weekday = new Date(`${day.date}T00:00:00Z`).getUTCDay();
    if (weekday === 0 && currentWeek.length > 0) {
      weeks.push(currentWeek);
      currentWeek = [];
    }
    currentWeek.push(day);
  }
  if (currentWeek.length > 0) {
    weeks.push(currentWeek);
  }
  return weeks;
}

interface GraphQlPayload {
  data?: {
    user?: {
      contributionsCollection?: {
        contributionYears?: number[];
        contributionCalendar?: {
          totalContributions?: number;
          weeks?: Array<{
            contributionDays?: Array<{
              date?: string;
              contributionCount?: number;
              contributionLevel?: string;
            }>;
          }>;
        };
      };
    };
  };
}

async function fetchViaGraphQL(
  username: string,
  token: string,
  year: number | null,
  currentYear: number
): Promise<GitHubActivityResponse | null> {
  const query =
    year === null
      ? `
    query ($login: String!) {
      user(login: $login) {
        contributionsCollection {
          contributionYears
          contributionCalendar {
            totalContributions
            weeks {
              contributionDays {
                date
                contributionCount
                contributionLevel
              }
            }
          }
        }
      }
    }
  `
      : `
    query ($login: String!, $from: DateTime!, $to: DateTime!) {
      user(login: $login) {
        contributionsCollection(from: $from, to: $to) {
          contributionYears
          contributionCalendar {
            totalContributions
            weeks {
              contributionDays {
                date
                contributionCount
                contributionLevel
              }
            }
          }
        }
      }
    }
  `;

  const variables =
    year === null
      ? { login: username }
      : {
          login: username,
          from: `${year}-01-01T00:00:00Z`,
          to: `${year}-12-31T23:59:59Z`,
        };

  const response = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'User-Agent': 'kurt-stanley-portfolio',
    },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(8_000),
  });

  if (!response.ok) return null;

  const json = (await response.json()) as GraphQlPayload;
  const collection = json.data?.user?.contributionsCollection;
  const calendar = collection?.contributionCalendar;
  if (!calendar?.weeks || calendar.weeks.length === 0) return null;

  const weeks: ContributionDay[][] = [];
  const flatDays: ContributionDay[] = [];

  for (const week of calendar.weeks) {
    const days: ContributionDay[] = [];
    for (const rawDay of week.contributionDays ?? []) {
      if (!rawDay.date) continue;
      const rawCount = Number(rawDay.contributionCount ?? 0);
      const day: ContributionDay = {
        date: rawDay.date,
        count: Number.isFinite(rawCount) ? Math.max(0, rawCount) : 0,
        level: normalizeLevel(rawDay.contributionLevel),
      };
      days.push(day);
      flatDays.push(day);
    }
    if (days.length > 0) weeks.push(days);
  }

  if (flatDays.length === 0) return null;

  const includeCurrentStreak = year === null || year === currentYear;
  const stats = computeStats(flatDays, includeCurrentStreak);
  const total =
    typeof calendar.totalContributions === 'number' &&
    Number.isFinite(calendar.totalContributions)
      ? Math.max(0, calendar.totalContributions)
      : flatDays.reduce((sum, d) => sum + d.count, 0);

  return {
    ok: true,
    username,
    profileUrl: `https://github.com/${username}`,
    year,
    availableYears: normalizeAvailableYears(collection?.contributionYears, currentYear, year),
    totalContributions: total,
    ...stats,
    source: 'graphql',
    weeks,
  };
}

function extractCalendarYears(html: string, days: ContributionDay[], currentYear: number): number[] {
  const found = new Set<number>();
  for (const match of html.matchAll(/id="year-link-(\d{4})"/g)) {
    found.add(Number(match[1]));
  }
  for (const match of html.matchAll(/[?&]from=(\d{4})-01-01/g)) {
    found.add(Number(match[1]));
  }
  for (const day of days) {
    const y = Number(day.date.slice(0, 4));
    if (Number.isSafeInteger(y) && y >= MIN_GITHUB_YEAR && y <= currentYear) {
      found.add(y);
    }
  }
  return Array.from(found);
}

async function fetchViaCalendarHtml(
  username: string,
  year: number | null,
  currentYear: number
): Promise<GitHubActivityResponse | null> {
  const query = year === null ? '' : `?from=${year}-01-01&to=${year}-12-31`;
  const [response, startYear] = await Promise.all([
    fetch(`https://github.com/users/${username}/contributions${query}`, {
      headers: {
        Accept: 'text/html',
        'User-Agent': 'kurt-stanley-portfolio',
      },
      signal: AbortSignal.timeout(8_000),
    }),
    year === null ? fetchAccountStartYear(username, currentYear) : Promise.resolve(null),
  ]);

  if (!response.ok) return null;
  const html = await response.text();

  const tooltipCounts = new Map<string, number>();
  for (const match of html.matchAll(/<tool-tip\b[^>]*for="([^"]+)"[^>]*>([^<]+)</g)) {
    const text = match[2].trim();
    const numMatch = /^([0-9,]+)\s+contribution/i.exec(text);
    const parsedCount = numMatch ? Number(numMatch[1].replaceAll(',', '')) : 0;
    tooltipCounts.set(match[1], Number.isFinite(parsedCount) ? Math.max(0, parsedCount) : 0);
  }

  const parsedDays: ContributionDay[] = [];
  for (const match of html.matchAll(/<td\b[^>]*data-date="(\d{4}-\d{2}-\d{2})"[^>]*>/g)) {
    const tag = match[0];
    const date = match[1];
    const levelRaw = Number(/(?:^|\s)data-level="(\d)"/.exec(tag)?.[1] ?? 0);
    const cellId = /(?:^|\s)id="([^"]+)"/.exec(tag)?.[1] ?? '';
    const count = tooltipCounts.get(cellId) ?? 0;

    parsedDays.push({
      date,
      count,
      level: normalizeLevel(levelRaw),
    });
  }

  if (parsedDays.length === 0) return null;

  const sortedDays = [...parsedDays].sort((a, b) => a.date.localeCompare(b.date));
  const includeCurrentStreak = year === null || year === currentYear;
  const stats = computeStats(sortedDays, includeCurrentStreak);
  const totalMatch =
    year === null
      ? /([0-9,]+)\s+contributions?\s+in the last year/i.exec(html)
      : new RegExp(`([0-9,]+)\\s+contributions?\\s+in\\s+${year}`, 'i').exec(html);
  const sumCounts = sortedDays.reduce((sum, d) => sum + d.count, 0);
  const parsedTotal = totalMatch
    ? Number(totalMatch[1].replaceAll(',', ''))
    : sumCounts;
  const totalContributions = Number.isFinite(parsedTotal) ? parsedTotal : 0;

  const calendarYears = extractCalendarYears(html, sortedDays, currentYear);
  const cachedStart = startYear ?? accountStartYearCache.get(username)?.startYear ?? null;
  if (cachedStart !== null) {
    for (let y = cachedStart; y <= currentYear; y += 1) {
      calendarYears.push(y);
    }
  }

  return {
    ok: true,
    username,
    profileUrl: `https://github.com/${username}`,
    year,
    availableYears: normalizeAvailableYears(calendarYears, currentYear, year),
    totalContributions,
    ...stats,
    source: 'calendar',
    weeks: groupIntoWeeks(sortedDays),
  };
}

async function loadGitHubActivity(
  username: string,
  year: number | null,
  currentYear: number
): Promise<GitHubActivityResponse | null> {
  const now = Date.now();
  const cacheKey = `${username}:${year ?? 'last'}`;
  const cached = warmCache.get(cacheKey);
  if (cached && cached.expiresAt > now) {
    return cached.payload;
  }

  const token = process.env.GITHUB_TOKEN?.trim();
  let payload: GitHubActivityResponse | null = null;

  if (token) {
    try {
      payload = await fetchViaGraphQL(username, token, year, currentYear);
    } catch {
      payload = null;
    }
  }

  if (!payload) {
    payload = await fetchViaCalendarHtml(username, year, currentYear);
  }

  if (payload) {
    if (warmCache.size >= 40 && !warmCache.has(cacheKey)) {
      const oldestKey = warmCache.keys().next().value;
      if (oldestKey !== undefined) warmCache.delete(oldestKey);
    }
    const ttl = year !== null && year < currentYear ? PAST_YEAR_CACHE_TTL_MS : CACHE_TTL_MS;
    warmCache.set(cacheKey, { expiresAt: now + ttl, payload });
  }
  return payload;
}

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method.toUpperCase() !== 'GET') {
      return jsonError('Method not allowed.', 405, { Allow: 'GET' });
    }

    const rawUsername = process.env.GITHUB_USERNAME?.trim() || DEFAULT_USERNAME;
    if (!USERNAME_REGEX.test(rawUsername)) {
      return jsonError('Invalid GitHub username configuration.', 500);
    }

    const currentYear = new Date().getUTCFullYear();
    const url = new URL(request.url);
    const parsedYear = parseRequestedYear(url.searchParams.get('year'), currentYear);
    if (!parsedYear.ok) {
      return jsonError(parsedYear.error, 400);
    }

    try {
      const payload = await loadGitHubActivity(rawUsername, parsedYear.year, currentYear);
      if (!payload) {
        return jsonError('Unable to load GitHub contributions.', 502);
      }
      const headers =
        parsedYear.year !== null && parsedYear.year < currentYear
          ? PAST_YEAR_CACHE_HEADERS
          : CACHE_HEADERS;
      return Response.json(payload, { status: 200, headers });
    } catch (err) {
      console.error('GitHub activity handler error:', err);
      return jsonError('Unable to load GitHub contributions.', 502);
    }
  },
};
