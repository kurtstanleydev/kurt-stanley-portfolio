import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { usePortfolio } from '../context/PortfolioContext';
import type { ProjectCategory, ProjectItem } from '../data/portfolio';
import { useReveal } from '../hooks/useReveal';
import { ProjectHoverPreview } from './projects/ProjectHoverPreview';
import { ProjectRow } from './projects/ProjectRow';
import {
  ProjectsToolbar,
  type ProjectViewMode,
} from './projects/ProjectsToolbar';
import { useFloatingPreview } from './projects/useFloatingPreview';

const LazyMobileProjectsCarousel = lazy(() =>
  import('./projects/MobileProjectsCarousel').then((m) => ({
    default: m.MobileProjectsCarousel,
  }))
);
const LazyProjectArchiveTable = lazy(() =>
  import('./projects/ProjectArchiveTable').then((m) => ({
    default: m.ProjectArchiveTable,
  }))
);

interface ProjectsSectionProps {
  onSelectProject: (
    project: ProjectItem,
    filteredProjects: ProjectItem[]
  ) => void;
  onPrefetchProjectDrawer?: () => void;
}

interface DesktopProjectsListProps {
  visibleProjects: ProjectItem[];
  activeCategory: 'All' | ProjectCategory;
  isVisible: boolean;
  onSelectProject: (project: ProjectItem) => void;
  onPrefetchProjectDrawer?: () => void;
}

const DESKTOP_MEDIA_QUERY = '(min-width: 1024px)';

const ROW_MOVE_CLASSES = [
  'transition-[clip-path,opacity]',
  'duration-[220ms]',
  'ease-[cubic-bezier(0.22,1,0.36,1)]',
] as const;
const ROW_FADE_CLASSES = [
  'transition-opacity',
  'duration-150',
  'ease-out',
] as const;

function DesktopProjectsList({
  visibleProjects,
  activeCategory,
  isVisible,
  onSelectProject,
  onPrefetchProjectDrawer,
}: DesktopProjectsListProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const rowHighlightRef = useRef<HTMLDivElement>(null);
  const rowRefs = useRef<Record<string, HTMLElement | null>>({});
  const rowMetricsRef = useRef<Record<string, { top: number; bottom: number }>>({});
  const focusedRowIdRef = useRef<string | null>(null);
  const activeHighlightIdRef = useRef<string | null>(null);
  const wasHighlightVisibleRef = useRef(false);

  const {
    hoveredRowId,
    hoveredProject,
    canShowFloatingPreview,
    previewCardRef,
    failedImages,
    handleRowMouseEnter: onFloatingMouseEnter,
    handleRowMouseMove,
    handleRowHoverClear,
    handlePreviewImageError,
  } = useFloatingPreview(visibleProjects);

  const hoveredRowIdRef = useRef<string | null>(hoveredRowId);

  const syncRowHighlightFromCache = useCallback(() => {
    const highlightEl = rowHighlightRef.current;
    const targetId = activeHighlightIdRef.current;
    if (!highlightEl) return;

    const bounds = targetId ? rowMetricsRef.current[targetId] : undefined;
    if (!bounds) {
      wasHighlightVisibleRef.current = false;
      highlightEl.style.opacity = '0';
      return;
    }

    const animateMove = wasHighlightVisibleRef.current;
    wasHighlightVisibleRef.current = true;
    highlightEl.classList.remove(...ROW_MOVE_CLASSES, ...ROW_FADE_CLASSES);
    highlightEl.classList.add(...(animateMove ? ROW_MOVE_CLASSES : ROW_FADE_CLASSES));
    highlightEl.style.clipPath = `inset(${bounds.top}px 0px ${bounds.bottom}px 0px)`;
    highlightEl.style.opacity = '1';
  }, []);

  const measureAndSyncRowHighlight = useCallback(() => {
    const listEl = listRef.current;
    if (!listEl) {
      rowMetricsRef.current = {};
      syncRowHighlightFromCache();
      return;
    }

    const listHeight = listEl.clientHeight;
    const nextMetrics: Record<string, { top: number; bottom: number }> = {};

    for (const project of visibleProjects) {
      const rowEl = rowRefs.current[project.id];
      if (!rowEl || rowEl.offsetHeight === 0) continue;
      nextMetrics[project.id] = {
        top: rowEl.offsetTop,
        bottom: Math.max(0, listHeight - rowEl.offsetTop - rowEl.offsetHeight),
      };
    }

    rowMetricsRef.current = nextMetrics;
    syncRowHighlightFromCache();
  }, [visibleProjects, syncRowHighlightFromCache]);

  const measureRowRef = useRef(measureAndSyncRowHighlight);
  useLayoutEffect(() => {
    measureRowRef.current = measureAndSyncRowHighlight;
    measureAndSyncRowHighlight();
  }, [measureAndSyncRowHighlight]);

  useLayoutEffect(() => {
    hoveredRowIdRef.current = hoveredRowId;
    activeHighlightIdRef.current = hoveredRowId ?? focusedRowIdRef.current;
    syncRowHighlightFromCache();
  }, [hoveredRowId, syncRowHighlightFromCache]);

  useLayoutEffect(() => {
    handleRowHoverClear();
    focusedRowIdRef.current = null;
    activeHighlightIdRef.current = null;
    syncRowHighlightFromCache();
  }, [activeCategory, handleRowHoverClear, syncRowHighlightFromCache]);

  useEffect(() => {
    if (!listRef.current) return;
    let highlightRafId = 0;
    const scheduleHighlightUpdate = () => {
      if (highlightRafId !== 0) return;
      highlightRafId = window.requestAnimationFrame(() => {
        highlightRafId = 0;
        measureRowRef.current();
      });
    };

    let observer: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(scheduleHighlightUpdate);
      observer.observe(listRef.current);
    }

    let cancelled = false;
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) scheduleHighlightUpdate();
      });
    }
    document.fonts?.addEventListener?.('loadingdone', scheduleHighlightUpdate);

    return () => {
      cancelled = true;
      observer?.disconnect();
      document.fonts?.removeEventListener?.('loadingdone', scheduleHighlightUpdate);
      if (highlightRafId !== 0) window.cancelAnimationFrame(highlightRafId);
    };
  }, []);

  const registerRowRef = useCallback((id: string, el: HTMLElement | null) => {
    rowRefs.current[id] = el;
  }, []);

  const handleRowMouseEnter = useCallback(
    (projectId: string, clientX: number, clientY: number) => {
      onPrefetchProjectDrawer?.();
      onFloatingMouseEnter(projectId, clientX, clientY);
    },
    [onPrefetchProjectDrawer, onFloatingMouseEnter]
  );

  const handleRowFocus = useCallback(
    (projectId: string) => {
      onPrefetchProjectDrawer?.();
      focusedRowIdRef.current = projectId;
      activeHighlightIdRef.current = hoveredRowIdRef.current ?? projectId;
      syncRowHighlightFromCache();
    },
    [onPrefetchProjectDrawer, syncRowHighlightFromCache]
  );

  const handleRowBlur = useCallback(
    (projectId: string) => {
      if (focusedRowIdRef.current === projectId) {
        focusedRowIdRef.current = null;
        activeHighlightIdRef.current = hoveredRowIdRef.current;
        syncRowHighlightFromCache();
      }
    },
    [syncRowHighlightFromCache]
  );

  return (
    <>
      <div
        ref={listRef}
        onMouseLeave={handleRowHoverClear}
        className="relative border-y border-zinc-950/[0.08] dark:border-white/[0.09]"
      >
        <div
          ref={rowHighlightRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-zinc-950/[0.035] opacity-0 transition-opacity duration-150 ease-out motion-reduce:transition-none dark:bg-white/[0.045]"
        />
        <div
          className={`reveal-stagger relative divide-y divide-zinc-950/[0.08] dark:divide-white/[0.09] ${
            isVisible ? 'reveal-visible' : ''
          }`}
        >
          {visibleProjects.map((project) => (
            <ProjectRow
              key={project.id}
              project={project}
              registerRowRef={registerRowRef}
              onRowMouseEnter={handleRowMouseEnter}
              onRowMouseMove={handleRowMouseMove}
              onRowHoverClear={handleRowHoverClear}
              onRowFocus={handleRowFocus}
              onRowBlur={handleRowBlur}
              onSelectProject={onSelectProject}
            />
          ))}
        </div>
      </div>

      {canShowFloatingPreview &&
        hoveredProject &&
        typeof document !== 'undefined' &&
        createPortal(
          <ProjectHoverPreview
            project={hoveredProject}
            previewCardRef={previewCardRef}
            failedImages={failedImages}
            onImageError={handlePreviewImageError}
          />,
          document.body
        )}
    </>
  );
}

export function ProjectsSection({
  onSelectProject,
  onPrefetchProjectDrawer,
}: ProjectsSectionProps) {
  const { data: portfolio } = usePortfolio();
  const { ref: revealRef, isVisible } = useReveal<HTMLDivElement>();
  const [activeCategory, setActiveCategory] = useState<'All' | ProjectCategory>(
    'All'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<ProjectViewMode>('editorial');
  const [isDesktop, setIsDesktop] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return true;
    }
    return window.matchMedia(DESKTOP_MEDIA_QUERY).matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mq = window.matchMedia(DESKTOP_MEDIA_QUERY);
    const syncViewport = () => setIsDesktop(mq.matches);
    syncViewport();
    mq.addEventListener('change', syncViewport);
    return () => mq.removeEventListener('change', syncViewport);
  }, []);

  const categoryCounts = useMemo(() => {
    const counts: Record<'All' | ProjectCategory, number> = {
      All: portfolio.projects.length,
      'Full-Stack': 0,
      Frontend: 0,
      'Developer Tools': 0,
    };
    for (const project of portfolio.projects) {
      counts[project.category] = (counts[project.category] ?? 0) + 1;
    }
    return counts;
  }, [portfolio.projects]);

  const visibleProjects = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return portfolio.projects.filter((project) => {
      if (activeCategory !== 'All' && project.category !== activeCategory) {
        return false;
      }
      if (!query) return true;
      return (
        project.title.toLowerCase().includes(query) ||
        project.summary.toLowerCase().includes(query) ||
        project.year.toLowerCase().includes(query) ||
        project.stack.some((tech) => tech.toLowerCase().includes(query))
      );
    });
  }, [activeCategory, portfolio.projects, searchQuery]);

  const featuredProjects = useMemo(
    () => visibleProjects.filter((p) => p.featured !== false),
    [visibleProjects]
  );
  const archiveProjects = useMemo(
    () => visibleProjects.filter((p) => p.featured === false),
    [visibleProjects]
  );

  const handleSelectProject = useCallback(
    (project: ProjectItem) => {
      onSelectProject(project, visibleProjects);
    },
    [onSelectProject, visibleProjects]
  );

  const handleResetFilters = () => {
    setActiveCategory('All');
    setSearchQuery('');
  };

  return (
    <section
      id="work"
      className="relative overflow-x-clip bg-[#FCFCFB] py-12 dark:bg-[#09090B] sm:py-20"
    >
      <span
        aria-hidden="true"
        className="scroll-divider-draw pointer-events-none absolute top-0 right-0 left-0 h-px bg-zinc-950/[0.08] dark:bg-white/[0.09]"
      />
      <div
        ref={revealRef}
        className="mx-auto max-w-5xl px-5 sm:px-6 xl:max-w-6xl xl:px-8 2xl:max-w-[1320px] 3xl:max-w-[1400px]"
      >
        <div className={`reveal ${isVisible ? 'reveal-visible' : ''}`}>
          <ProjectsToolbar
            activeCategory={activeCategory}
            categoryCounts={categoryCounts}
            searchQuery={searchQuery}
            viewMode={viewMode}
            onCategoryChange={setActiveCategory}
            onSearchChange={setSearchQuery}
            onViewModeChange={setViewMode}
          />
        </div>

        <p aria-live="polite" className="sr-only">
          Showing {visibleProjects.length} project
          {visibleProjects.length === 1 ? '' : 's'}
          {activeCategory !== 'All' ? ` in ${activeCategory}` : ''}.
        </p>

        {visibleProjects.length === 0 ? (
          <div className="border-y border-zinc-950/[0.08] py-14 text-center dark:border-white/[0.09]">
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              No projects match
              {searchQuery.trim() ? ` "${searchQuery.trim()}"` : ''}
              {activeCategory !== 'All' ? ` in ${activeCategory}` : ''}.
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-4 inline-flex min-h-[44px] items-center rounded-md bg-white px-4 py-2 text-xs font-medium text-zinc-950 ring-1 ring-zinc-950/[0.12] transition-[color,background-color,box-shadow,transform] duration-150 ease-out hover:ring-zinc-950/30 active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none dark:bg-[#111113] dark:text-zinc-100 dark:ring-white/[0.12] dark:hover:bg-zinc-900 dark:hover:ring-white/25"
            >
              Reset filters
            </button>
          </div>
        ) : viewMode === 'archive' ? (
          <Suspense fallback={<div className="min-h-[280px]" aria-hidden="true" />}>
            <LazyProjectArchiveTable
              projects={visibleProjects}
              onSelectProject={handleSelectProject}
              onPrefetchProjectDrawer={onPrefetchProjectDrawer}
            />
          </Suspense>
        ) : (
          <div className="space-y-10">
            {featuredProjects.length > 0 &&
              (isDesktop ? (
                <DesktopProjectsList
                  visibleProjects={featuredProjects}
                  activeCategory={activeCategory}
                  isVisible={isVisible}
                  onSelectProject={handleSelectProject}
                  onPrefetchProjectDrawer={onPrefetchProjectDrawer}
                />
              ) : (
                <div
                  onPointerEnter={onPrefetchProjectDrawer}
                  onFocus={onPrefetchProjectDrawer}
                  className="scroll-build-row"
                >
                  <Suspense fallback={<div className="min-h-[380px]" aria-hidden="true" />}>
                    <LazyMobileProjectsCarousel
                      projects={featuredProjects}
                      onSelectProject={handleSelectProject}
                      resetKey={`${activeCategory}:${searchQuery}`}
                    />
                  </Suspense>
                </div>
              ))}

            {archiveProjects.length > 0 && (
              <Suspense fallback={null}>
                <LazyProjectArchiveTable
                  projects={archiveProjects}
                  heading="More Projects — Archive"
                  onSelectProject={handleSelectProject}
                  onPrefetchProjectDrawer={onPrefetchProjectDrawer}
                />
              </Suspense>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
