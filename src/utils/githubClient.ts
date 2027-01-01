export type ContributionLevel = 0 | 1 | 2 | 3 | 4;

export interface ContributionDay {
  date: string;
  count: number;
  level: ContributionLevel;
}

export interface GitHubActivityPayload {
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

const FAILURE_COOLDOWN_MS = 60_000;
const REQUEST_TIMEOUT_MS = 6_500;
const STORAGE_PREFIX = 'gh_activity_v1_';
const PAST_YEAR_STORAGE_TTL_MS = 24 * 60 * 60 * 1000;
const ROLLING_STORAGE_TTL_MS = 10 * 60 * 1000;

const cachedByKey = new Map<string, GitHubActivityPayload>();
const inFlightByKey = new Map<string, Promise<GitHubActivityPayload>>();
const failureByKey = new Map<string, { at: number; error: Error }>();

function toYearKey(year?: number | null): string {
  return typeof year === 'number' && Number.isSafeInteger(year) ? String(year) : 'last';
}

function readStoredPayload(
  key: string,
  requestedYear: number | null
): GitHubActivityPayload | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(`${STORAGE_PREFIX}${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { expiresAt?: number; payload?: unknown };
    if (typeof parsed.expiresAt !== 'number' || parsed.expiresAt <= Date.now()) {
      window.sessionStorage.removeItem(`${STORAGE_PREFIX}${key}`);
      return null;
    }
    const normalized = normalizePayload(parsed.payload, requestedYear);
    if (normalized) cachedByKey.set(key, normalized);
    return normalized;
  } catch {
    return null;
  }
}

function writeStoredPayload(
  key: string,
  year: number | null,
  payload: GitHubActivityPayload
): void {
  if (typeof window === 'undefined') return;
  try {
    const currentYear = new Date().getUTCFullYear();
    const ttl =
      year !== null && year < currentYear ? PAST_YEAR_STORAGE_TTL_MS : ROLLING_STORAGE_TTL_MS;
    window.sessionStorage.setItem(
      `${STORAGE_PREFIX}${key}`,
      JSON.stringify({ expiresAt: Date.now() + ttl, payload })
    );
  } catch {
    // Ignore storage quota or private browsing restrictions
  }
}

function normalizePayload(
  value: unknown,
  requestedYear: number | null
): GitHubActivityPayload | null {
  if (!value || typeof value !== 'object') return null;
  const candidate = value as Partial<GitHubActivityPayload>;
  if (
    candidate.ok !== true ||
    !Array.isArray(candidate.weeks) ||
    typeof candidate.totalContributions !== 'number' ||
    typeof candidate.activeDays !== 'number' ||
    typeof candidate.currentStreak !== 'number' ||
    typeof candidate.longestStreak !== 'number' ||
    typeof candidate.username !== 'string' ||
    typeof candidate.profileUrl !== 'string'
  ) {
    return null;
  }

  const normalizedYears = Array.isArray(candidate.availableYears)
    ? candidate.availableYears
        .map((y) => Number(y))
        .filter((y) => Number.isSafeInteger(y) && y >= 2008)
    : [];

  return {
    ok: true,
    username: candidate.username,
    profileUrl: candidate.profileUrl,
    year: typeof candidate.year === 'number' ? candidate.year : requestedYear,
    availableYears: normalizedYears,
    totalContributions: candidate.totalContributions,
    activeDays: candidate.activeDays,
    currentStreak: candidate.currentStreak,
    longestStreak: candidate.longestStreak,
    source: candidate.source === 'graphql' ? 'graphql' : 'calendar',
    weeks: candidate.weeks,
  };
}

/** Returns the cached GitHub activity payload synchronously if already loaded this session. */
export function getCachedGitHubActivity(year?: number | null): GitHubActivityPayload | null {
  const normalizedYear =
    typeof year === 'number' && Number.isSafeInteger(year) ? year : null;
  const key = toYearKey(normalizedYear);
  return cachedByKey.get(key) ?? readStoredPayload(key, normalizedYear);
}

/** Silently warms a year in cache (on hover/focus or idle) without throwing. */
export function prefetchGitHubActivity(year?: number | null): void {
  if (getCachedGitHubActivity(year)) return;
  void fetchGitHubActivity(year).catch(() => {});
}

/**
 * Shared module-level cached and in-flight-deduped fetcher for `GET /api/github`.
 * Supports rolling 12-month default (`year = null`) and specific calendar years (`year = 2026`).
 */
export function fetchGitHubActivity(year?: number | null): Promise<GitHubActivityPayload> {
  const normalizedYear =
    typeof year === 'number' && Number.isSafeInteger(year) ? year : null;
  const key = toYearKey(normalizedYear);

  const cached = cachedByKey.get(key) ?? readStoredPayload(key, normalizedYear);
  if (cached) {
    return Promise.resolve(cached);
  }
  const inFlight = inFlightByKey.get(key);
  if (inFlight) {
    return inFlight;
  }
  const lastFailure = failureByKey.get(key);
  if (lastFailure && Date.now() - lastFailure.at < FAILURE_COOLDOWN_MS) {
    return Promise.reject(lastFailure.error);
  }

  const endpoint =
    normalizedYear === null ? '/api/github' : `/api/github?year=${normalizedYear}`;

  const promise = (async () => {
    try {
      const res = await fetch(endpoint, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const json: unknown = await res.json();
      const payload = normalizePayload(json, normalizedYear);
      if (!payload) {
        throw new Error('Malformed GitHub activity response');
      }
      cachedByKey.set(key, payload);
      writeStoredPayload(key, normalizedYear, payload);
      failureByKey.delete(key);
      return payload;
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      failureByKey.set(key, { at: Date.now(), error });
      throw error;
    } finally {
      inFlightByKey.delete(key);
    }
  })();

  inFlightByKey.set(key, promise);
  return promise;
}
