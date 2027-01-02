import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { LayoutList, Search, Table2, X } from 'lucide-react';
import type { ProjectCategory } from '../../data/portfolio';

export type ProjectViewMode = 'editorial' | 'archive';

export const PROJECT_CATEGORIES: Array<'All' | ProjectCategory> = [
  'All',
  'Full-Stack',
  'Frontend',
  'Developer Tools',
];

interface UnderlineSpan {
  left: number;
  right: number;
}

export interface ProjectsToolbarProps {
  activeCategory: 'All' | ProjectCategory;
  categoryCounts: Record<'All' | ProjectCategory, number>;
  searchQuery: string;
  viewMode: ProjectViewMode;
  onCategoryChange: (category: 'All' | ProjectCategory) => void;
  onSearchChange: (value: string) => void;
  onViewModeChange: (mode: ProjectViewMode) => void;
}

/** Minimal editorial Selected Work header: heading + labeled view toggle over a hairline category tab bar with inline stack search. */
export function ProjectsToolbar({
  activeCategory,
  categoryCounts,
  searchQuery,
  viewMode,
  onCategoryChange,
  onSearchChange,
  onViewModeChange,
}: ProjectsToolbarProps) {
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const mobileSearchInputRef = useRef<HTMLInputElement>(null);
  const desktopSearchInputRef = useRef<HTMLInputElement>(null);
  const filterBarRef = useRef<HTMLDivElement>(null);
  const underlineRef = useRef<HTMLSpanElement>(null);
  const filterRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const underlineMetricsRef = useRef<Record<string, UnderlineSpan>>({});
  const activeCategoryRef = useRef(activeCategory);

  const isMobileSearchActive = mobileSearchOpen || searchQuery.length > 0;

  useEffect(() => {
    if (mobileSearchOpen) {
      mobileSearchInputRef.current?.focus();
    }
  }, [mobileSearchOpen]);

  const syncUnderlineFromCache = useCallback((category: 'All' | ProjectCategory) => {
    const lineEl = underlineRef.current;
    const span = underlineMetricsRef.current[category];
    if (!lineEl) return;
    if (!span) {
      lineEl.style.opacity = '0';
      return;
    }
    lineEl.style.clipPath = `inset(0px ${span.right}px 0px ${span.left}px round 1px)`;
    lineEl.style.opacity = '1';
  }, []);

  const measureAndSyncUnderline = useCallback(() => {
    const barEl = filterBarRef.current;
    if (!barEl) return;
    const barWidth = barEl.clientWidth;
    const nextMetrics: Record<string, UnderlineSpan> = {};

    for (const category of PROJECT_CATEGORIES) {
      const btn = filterRefs.current[category];
      if (!btn || btn.offsetWidth === 0) continue;
      nextMetrics[category] = {
        left: btn.offsetLeft,
        right: Math.max(0, barWidth - btn.offsetLeft - btn.offsetWidth),
      };
    }

    underlineMetricsRef.current = nextMetrics;
    syncUnderlineFromCache(activeCategoryRef.current);
  }, [syncUnderlineFromCache]);

  const measureRef = useRef(measureAndSyncUnderline);
  useLayoutEffect(() => {
    measureRef.current = measureAndSyncUnderline;
  }, [measureAndSyncUnderline]);

  useLayoutEffect(() => {
    activeCategoryRef.current = activeCategory;
    syncUnderlineFromCache(activeCategory);
  }, [activeCategory, syncUnderlineFromCache]);

  useEffect(() => {
    measureRef.current();

    let rafId = 0;
    const scheduleUpdate = () => {
      if (rafId !== 0) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        measureRef.current();
      });
    };

    window.addEventListener('resize', scheduleUpdate, { passive: true });
    let observer: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined' && filterBarRef.current) {
      observer = new ResizeObserver(scheduleUpdate);
      observer.observe(filterBarRef.current);
    }

    let cancelled = false;
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) scheduleUpdate();
      });
    }
    document.fonts?.addEventListener?.('loadingdone', scheduleUpdate);

    return () => {
      cancelled = true;
      window.removeEventListener('resize', scheduleUpdate);
      document.fonts?.removeEventListener?.('loadingdone', scheduleUpdate);
      observer?.disconnect();
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const handleCloseMobileSearch = () => {
    onSearchChange('');
    setMobileSearchOpen(false);
  };

  return (
    <div className="flex flex-col gap-5 pb-6 sm:gap-6 sm:pb-8">
      {/* Row 1: Editorial heading + muted tonal view mode toggle (swaps in-place for mobile search with zero layout shift) */}
      <div className="flex min-h-[36px] items-center justify-between gap-3">
        {isMobileSearchActive ? (
          <div className="relative flex w-full items-center md:hidden">
            <Search
              className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-zinc-400 dark:text-zinc-500"
              aria-hidden="true"
            />
            <input
              ref={mobileSearchInputRef}
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  handleCloseMobileSearch();
                }
              }}
              placeholder="Filter by title, year, or stack..."
              enterKeyHint="search"
              aria-label="Filter projects by title or tech stack"
              className="h-9 w-full rounded-lg bg-zinc-950/[0.03] pr-9 pl-8 text-xs text-zinc-950 ring-1 ring-zinc-950/[0.1] placeholder:text-zinc-400 focus:ring-zinc-950/30 focus:outline-none dark:bg-white/[0.04] dark:text-zinc-100 dark:ring-white/[0.12] dark:placeholder:text-zinc-500 dark:focus:ring-white/30 [&::-webkit-search-cancel-button]:hidden"
            />
            <button
              type="button"
              onClick={handleCloseMobileSearch}
              aria-label="Close project search"
              className="absolute right-1 inline-flex h-7 w-7 items-center justify-center rounded-md text-zinc-500 transition-colors hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        ) : null}

        <h2
          className={`reveal-heading text-2xl font-medium tracking-[-0.03em] text-zinc-950 dark:text-zinc-50 sm:text-3xl lg:text-[2.125rem] ${
            isMobileSearchActive ? 'hidden md:block' : 'block'
          }`}
        >
          Selected Work
        </h2>

        <div
          className={`flex shrink-0 items-center gap-1.5 ${
            isMobileSearchActive ? 'hidden md:flex' : 'flex'
          }`}
        >
          <button
            type="button"
            aria-expanded={isMobileSearchActive}
            aria-label="Search projects"
            onClick={() => setMobileSearchOpen(true)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-zinc-500 ring-1 ring-zinc-950/[0.08] transition-[color,background-color,box-shadow,transform] duration-150 hover:bg-zinc-950/[0.03] hover:text-zinc-950 hover:ring-zinc-950/[0.16] active:scale-[0.96] motion-reduce:transition-none motion-reduce:transform-none dark:text-zinc-400 dark:ring-white/[0.09] dark:hover:bg-white/[0.04] dark:hover:text-zinc-100 dark:hover:ring-white/[0.18] md:hidden"
          >
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <div
            role="group"
            aria-label="Project view mode"
            className="inline-flex h-9 items-center gap-0.5 rounded-lg bg-zinc-950/[0.03] p-0.5 ring-1 ring-zinc-950/[0.08] dark:bg-white/[0.03] dark:ring-white/[0.09]"
          >
            <button
              type="button"
              aria-pressed={viewMode === 'editorial'}
              onClick={() => onViewModeChange('editorial')}
              className={`inline-flex h-8 items-center gap-1.5 rounded-[6px] px-2 text-xs font-medium transition-[color,background-color,box-shadow,transform] duration-150 active:scale-[0.97] motion-reduce:transition-none motion-reduce:transform-none sm:px-2.5 ${
                viewMode === 'editorial'
                  ? 'bg-white text-zinc-950 ring-1 ring-zinc-950/[0.08] dark:bg-white/[0.11] dark:text-zinc-50 dark:ring-white/[0.09]'
                  : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
              }`}
            >
              <LayoutList className="hidden h-3.5 w-3.5 opacity-80 sm:block" aria-hidden="true" />
              <span>Featured</span>
            </button>
            <button
              type="button"
              aria-pressed={viewMode === 'archive'}
              onClick={() => onViewModeChange('archive')}
              className={`inline-flex h-8 items-center gap-1.5 rounded-[6px] px-2 text-xs font-medium transition-[color,background-color,box-shadow,transform] duration-150 active:scale-[0.97] motion-reduce:transition-none motion-reduce:transform-none sm:px-2.5 ${
                viewMode === 'archive'
                  ? 'bg-white text-zinc-950 ring-1 ring-zinc-950/[0.08] dark:bg-white/[0.11] dark:text-zinc-50 dark:ring-white/[0.09]'
                  : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
              }`}
            >
              <Table2 className="hidden h-3.5 w-3.5 opacity-80 sm:block" aria-hidden="true" />
              <span>Table</span>
            </button>
          </div>
        </div>
      </div>

      {/* Row 2: Borderless hairline category tabs + quiet inline desktop stack search */}
      <div className="relative flex items-center justify-between gap-6">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-0 bottom-0 left-0 h-px bg-zinc-950/[0.08] dark:bg-white/[0.09]"
        />

        <div className="-mx-5 min-w-0 flex-1 overflow-x-auto px-5 no-scrollbar sm:mx-0 sm:px-0">
          <div
            ref={filterBarRef}
            role="group"
            aria-label="Filter projects by category"
            className="relative inline-flex w-fit flex-nowrap items-center gap-5 sm:gap-6"
          >
            <span
              ref={underlineRef}
              aria-hidden="true"
              className="pointer-events-none absolute right-0 bottom-0 left-0 z-10 h-[2px] bg-zinc-950 opacity-0 transition-[clip-path,opacity] duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none dark:bg-zinc-100"
            />
            {PROJECT_CATEGORIES.map((category) => {
              const isSelected = activeCategory === category;
              const count = categoryCounts[category];
              return (
                <button
                  key={category}
                  ref={(el) => {
                    filterRefs.current[category] = el;
                  }}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onCategoryChange(category)}
                  className={`relative inline-flex min-h-[2.375rem] shrink-0 items-center gap-1.5 whitespace-nowrap pb-2.5 pt-1 text-[0.8125rem] font-medium transition-colors duration-150 motion-reduce:transition-none ${
                    isSelected
                      ? 'text-zinc-950 dark:text-zinc-50'
                      : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                  }`}
                >
                  <span>{category}</span>
                  <span
                    className={`font-mono text-[0.6875rem] tabular-nums transition-colors duration-150 ${
                      isSelected
                        ? 'text-zinc-500 dark:text-zinc-400'
                        : 'text-zinc-400/80 dark:text-zinc-500/80'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Inline ghost search on md+ — always discoverable, expands horizontally without vertical layout shift */}
        <div className="relative hidden shrink-0 items-center pb-1.5 md:flex">
          <div className="group relative flex w-40 items-center transition-[width] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] focus-within:w-56 motion-reduce:transition-none">
            <Search
              className="pointer-events-none absolute left-2 h-3.5 w-3.5 text-zinc-400 transition-colors duration-150 group-focus-within:text-zinc-700 dark:text-zinc-500 dark:group-focus-within:text-zinc-300"
              aria-hidden="true"
            />
            <input
              ref={desktopSearchInputRef}
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  onSearchChange('');
                  desktopSearchInputRef.current?.blur();
                }
              }}
              placeholder="Filter stack..."
              enterKeyHint="search"
              aria-label="Filter projects by title or tech stack"
              className="h-8 w-full rounded-md bg-transparent pr-7 pl-7 text-xs text-zinc-950 placeholder:text-zinc-400 transition-colors duration-150 hover:bg-zinc-950/[0.03] focus:bg-zinc-950/[0.035] focus:ring-1 focus:ring-zinc-950/[0.14] focus:outline-none dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:hover:bg-white/[0.035] dark:focus:bg-white/[0.05] dark:focus:ring-white/[0.16] [&::-webkit-search-cancel-button]:hidden"
            />
            {searchQuery.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  onSearchChange('');
                  desktopSearchInputRef.current?.focus();
                }}
                aria-label="Clear project search"
                className="absolute right-1 inline-flex h-6 w-6 items-center justify-center rounded text-zinc-400 transition-colors hover:text-zinc-950 dark:text-zinc-500 dark:hover:text-zinc-100"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
