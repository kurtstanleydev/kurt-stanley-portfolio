export const INTRO_STORAGE_KEY = 'kst_cinematic_intro_v1';

export interface IntroGateEnv {
  pathname: string;
  search: string;
  reducedMotion: boolean;
  isReload: boolean;
  storageGet: (key: string) => string | null;
  storageSet: (key: string, value: string) => void;
}

/**
 * Pure decision function for whether the full-screen cinematic intro should play.
 * - Fresh tab / freshly opened window: plays once and marks sessionStorage.
 * - Page refresh (same tab): sessionStorage persists and navigation type is 'reload' -> skips.
 * - Closing the tab and freshly opening the site again: fresh sessionStorage -> plays again.
 * - `?intro=1` query param forces playback for easy previewing/testing.
 */
export function evaluateIntroGate(env: IntroGateEnv): boolean {
  if (/^\/kurtaccess(?:\/|$)/i.test(env.pathname)) {
    return false;
  }

  const params = new URLSearchParams(env.search);
  const forceIntro = params.get('intro') === '1';

  if (env.reducedMotion && !forceIntro) {
    try {
      env.storageSet(INTRO_STORAGE_KEY, '1');
    } catch {
      // Ignore storage failures in restricted contexts
    }
    return false;
  }

  if (forceIntro) {
    return true;
  }

  if (env.isReload) {
    return false;
  }

  try {
    if (env.storageGet(INTRO_STORAGE_KEY) === '1') {
      return false;
    }
    env.storageSet(INTRO_STORAGE_KEY, '1');
    return true;
  } catch {
    return false;
  }
}

let cachedIntroDecision: boolean | null = null;

function detectBrowserReload(): boolean {
  try {
    const entries = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
    if (entries.length > 0 && entries[0]?.type) {
      return entries[0].type === 'reload';
    }
  } catch {
    // Fallback below
  }
  return false;
}

export function shouldPlayCinematicIntro(): boolean {
  if (typeof window === 'undefined') return false;
  if (cachedIntroDecision !== null) return cachedIntroDecision;

  const reducedMotion = Boolean(
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  cachedIntroDecision = evaluateIntroGate({
    pathname: window.location.pathname,
    search: window.location.search,
    reducedMotion,
    isReload: detectBrowserReload(),
    storageGet: (k) => window.sessionStorage.getItem(k),
    storageSet: (k, v) => window.sessionStorage.setItem(k, v),
  });

  return cachedIntroDecision;
}
