import { useEffect, useMemo, useRef, useState } from 'react';
import { LayoutGrid, List } from 'lucide-react';
import type { ProjectItem } from '../../../data/portfolio';
import type { V3ScrollState } from './V3Scene3D';
import { V3ArchiveCard } from './V3ArchiveCard';
import { V3ArchiveIndex } from './V3ArchiveIndex';

export interface V3WorkGalleryProps {
  projects: ProjectItem[];
  scrollStateRef: React.RefObject<V3ScrollState>;
  onInspectProject: (project: ProjectItem) => void;
  onTickSound: () => void;
}

type ArchiveViewMode = 'plates' | 'index';

export function V3WorkGallery({
  projects,
  scrollStateRef,
  onInspectProject,
  onTickSound,
}: V3WorkGalleryProps) {
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [viewMode, setViewMode] = useState<ArchiveViewMode>('plates');
  const gridRef = useRef<HTMLDivElement>(null);

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of projects) {
      counts.set(p.category, (counts.get(p.category) ?? 0) + 1);
    }
    return [
      { label: 'All', count: projects.length },
      ...Array.from(counts.entries()).map(([label, count]) => ({ label, count })),
    ];
  }, [projects]);

  const visibleProjects = useMemo(
    () =>
      activeCategory === 'All'
        ? projects
        : projects.filter((p) => p.category === activeCategory),
    [projects, activeCategory]
  );

  // Velocity-coupled opposing column parallax synced directly with DOM-tracked WebGL plates
  useEffect(() => {
    if (viewMode !== 'plates') return;
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    const grid = gridRef.current;
    if (!grid) return;
    const cards = Array.from(grid.querySelectorAll<HTMLElement>('[data-v3-card]'));
    if (cards.length === 0) return;

    let rafId = 0;
    let smoothVel = 0;

    const tick = () => {
      if (!document.hidden) {
        const raw = scrollStateRef.current?.velocity ?? 0;
        smoothVel += (raw - smoothVel) * 0.14;
        if (Math.abs(smoothVel) < 0.002) smoothVel = 0;
        const shift = Math.max(-14, Math.min(14, smoothVel * 6.8));
        for (let i = 0; i < cards.length; i++) {
          const dir = i % 2 === 0 ? -1 : 1;
          cards[i].style.transform =
            smoothVel === 0 ? '' : `translate3d(0, ${(shift * dir).toFixed(2)}px, 0)`;
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      cards.forEach((c) => {
        c.style.transform = '';
      });
    };
  }, [scrollStateRef, visibleProjects.length, viewMode]);

  return (
    <section
      id="v3-work"
      data-v3-chapter="work"
      className="relative px-4 py-20 sm:px-10 sm:py-28 lg:px-14 lg:py-36"
    >
      <div className="mx-auto max-w-[1440px]">
        {/* Architectural Header + Single-Row Category Tabs + Plates/Index Switcher */}
        <div className="relative mb-12 flex flex-col justify-between gap-5 pb-6 sm:mb-16 sm:gap-7 sm:pb-8 lg:flex-row lg:items-end">
          <div>
            <div className="mb-2.5 flex items-center justify-between gap-3 sm:mb-3">
              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--v3-muted)] sm:text-[11px]">
                <span className="text-[#1A4BFF]">02</span> — Selected Works
              </p>

              {/* Mobile inline Plates / Index Switcher (keeps mobile header ultra-compact) */}
              <div
                role="group"
                aria-label="Archive layout"
                className="relative inline-grid shrink-0 grid-cols-2 items-center rounded-full border border-[var(--v3-border)] p-0.5 sm:hidden"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 w-[calc(50%-2px)] rounded-full bg-[var(--v3-ink)] transition-transform duration-250 ease-[cubic-bezier(0.23,1,0.32,1)] will-change-transform"
                  style={{
                    transform: `translate3d(${viewMode === 'index' ? '100%' : '0%'}, 0, 0)`,
                  }}
                />
                <button
                  type="button"
                  aria-pressed={viewMode === 'plates'}
                  onClick={() => {
                    if (viewMode !== 'plates') onTickSound();
                    setViewMode('plates');
                  }}
                  className={`relative z-10 inline-flex min-h-[26px] items-center justify-center gap-1 rounded-full px-2.5 font-mono text-[9.5px] uppercase tracking-[0.1em] transition-colors duration-200 ${
                    viewMode === 'plates'
                      ? 'font-semibold text-[var(--v3-bg)]'
                      : 'text-[var(--v3-muted)]'
                  }`}
                >
                  <LayoutGrid className="h-2.5 w-2.5" aria-hidden="true" />
                  <span>Plates</span>
                </button>
                <button
                  type="button"
                  aria-pressed={viewMode === 'index'}
                  onClick={() => {
                    if (viewMode !== 'index') onTickSound();
                    setViewMode('index');
                  }}
                  className={`relative z-10 inline-flex min-h-[26px] items-center justify-center gap-1 rounded-full px-2.5 font-mono text-[9.5px] uppercase tracking-[0.1em] transition-colors duration-200 ${
                    viewMode === 'index'
                      ? 'font-semibold text-[var(--v3-bg)]'
                      : 'text-[var(--v3-muted)]'
                  }`}
                >
                  <List className="h-2.5 w-2.5" aria-hidden="true" />
                  <span>Index</span>
                </button>
              </div>
            </div>

            <h2 className="text-[clamp(2.2rem,6.4vw,5.25rem)] leading-[0.94] font-semibold tracking-[-0.05em] whitespace-nowrap text-[var(--v3-ink)]">
              Featured Archive
              <span className="ml-2 align-top font-mono text-xs font-normal text-[var(--v3-muted)] tabular-nums sm:ml-3 sm:text-sm">
                ({String(visibleProjects.length).padStart(2, '0')})
              </span>
            </h2>
          </div>

          <div className="flex shrink-0 items-end justify-between gap-4 lg:gap-7">
            <div
              role="group"
              aria-label="Filter archive by category"
              className="lab-no-scrollbar flex w-full items-center justify-between gap-3 overflow-x-auto pr-1 pb-0.5 sm:w-auto sm:shrink-0 sm:justify-start sm:gap-5 sm:overflow-visible sm:pr-0 xl:gap-6"
            >
              {categories.map((cat) => {
                const active = activeCategory === cat.label;
                const shortLabel = cat.label === 'Developer Tools' ? 'Dev Tools' : cat.label;
                return (
                  <button
                    key={cat.label}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      if (!active) onTickSound();
                      setActiveCategory(cat.label);
                    }}
                    className={`group relative inline-flex min-h-[38px] shrink-0 items-baseline gap-0.5 py-2 font-mono text-[10px] uppercase tracking-[0.1em] whitespace-nowrap transition-[color,transform] duration-150 active:scale-[0.96] sm:gap-1 sm:py-1.5 sm:text-[11px] sm:tracking-[0.16em] ${
                      active
                        ? 'font-semibold text-[var(--v3-ink)]'
                        : 'text-[var(--v3-muted)] hover:text-[var(--v3-ink)]'
                    }`}
                  >
                    <span>{shortLabel}</span>
                    <sup
                      className={`font-mono text-[8.5px] tabular-nums transition-colors sm:text-[9px] ${
                        active ? 'text-[#1A4BFF]' : 'opacity-60'
                      }`}
                    >
                      {String(cat.count).padStart(2, '0')}
                    </sup>
                    <span
                      aria-hidden="true"
                      className={`absolute right-0 bottom-0 left-0 h-[1.5px] origin-left bg-[#1A4BFF] transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                        active ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-50'
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            {/* Desktop & Tablet Segmented Plates / Index View Switcher */}
            <div
              role="group"
              aria-label="Archive presentation layout"
              className="relative hidden w-fit shrink-0 grid-cols-2 items-center rounded-full border border-[var(--v3-border)] p-0.5 sm:inline-grid"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 w-[calc(50%-2px)] rounded-full bg-[var(--v3-ink)] transition-transform duration-250 ease-[cubic-bezier(0.23,1,0.32,1)] will-change-transform"
                style={{
                  transform: `translate3d(${viewMode === 'index' ? '100%' : '0%'}, 0, 0)`,
                }}
              />
              <button
                type="button"
                aria-pressed={viewMode === 'plates'}
                onClick={() => {
                  if (viewMode !== 'plates') onTickSound();
                  setViewMode('plates');
                }}
                className={`relative z-10 inline-flex min-h-[30px] items-center justify-center gap-1.5 rounded-full px-3 font-mono text-[10px] uppercase tracking-[0.12em] transition-colors duration-200 ${
                  viewMode === 'plates'
                    ? 'font-semibold text-[var(--v3-bg)]'
                    : 'text-[var(--v3-muted)] hover:text-[var(--v3-ink)]'
                }`}
              >
                <LayoutGrid className="h-3 w-3" aria-hidden="true" />
                <span>Plates</span>
              </button>
              <button
                type="button"
                aria-pressed={viewMode === 'index'}
                onClick={() => {
                  if (viewMode !== 'index') onTickSound();
                  setViewMode('index');
                }}
                className={`relative z-10 inline-flex min-h-[30px] items-center justify-center gap-1.5 rounded-full px-3 font-mono text-[10px] uppercase tracking-[0.12em] transition-colors duration-200 ${
                  viewMode === 'index'
                    ? 'font-semibold text-[var(--v3-bg)]'
                    : 'text-[var(--v3-muted)] hover:text-[var(--v3-ink)]'
                }`}
              >
                <List className="h-3 w-3" aria-hidden="true" />
                <span>Index</span>
              </button>
            </div>
          </div>

          <span
            aria-hidden="true"
            className="absolute right-0 bottom-0 left-0 h-px bg-[var(--v3-border)]"
          />
        </div>

        {/* Mode 1: Monumental WebGL Plates Exhibition / Mode 2: Swiss Editorial Index Ledger */}
        {viewMode === 'index' ? (
          <V3ArchiveIndex
            projects={visibleProjects}
            onInspectProject={onInspectProject}
            onTickSound={onTickSound}
          />
        ) : (
          <div
            ref={gridRef}
            className="v3-archive-grid v3-archive-fade grid grid-cols-1 gap-y-16 sm:gap-y-22 md:grid-cols-12 md:gap-x-10 lg:gap-x-14 lg:gap-y-28"
          >
            {visibleProjects.map((project, idx) => {
              const hasLead = visibleProjects.length > 2;
              const isLead = idx === 0 && hasLead;
              const pairIdx = isLead ? 0 : hasLead ? idx - 1 : idx;
              const row = Math.floor(pairIdx / 2);
              const isLeft = pairIdx % 2 === 0;
              const remaining = hasLead ? visibleProjects.length - 1 : visibleProjects.length;
              const isBalancedFinalPair = remaining >= 6 && pairIdx >= 4 && pairIdx < 6;

              const wide = row % 2 === 0 ? isLeft : !isLeft;

              const spanClass = isLead
                ? 'md:col-span-12'
                : visibleProjects.length === 1
                  ? 'md:col-span-12'
                  : isBalancedFinalPair
                    ? isLeft
                      ? 'md:col-span-6'
                      : 'md:col-span-6 md:mt-14'
                    : wide
                      ? 'md:col-span-7'
                      : 'md:col-span-5 md:mt-20';

              const aspectClass = isLead
                ? 'aspect-[16/10] sm:aspect-[21/10]'
                : isBalancedFinalPair
                  ? 'aspect-[16/10]'
                  : wide
                    ? 'aspect-[16/10]'
                    : 'aspect-[14/10]';

              return (
                <V3ArchiveCard
                  key={project.id}
                  project={project}
                  index={idx}
                  variant={isLead ? 'lead' : 'grid'}
                  spanClass={spanClass}
                  aspectClass={aspectClass}
                  onInspectProject={onInspectProject}
                  onTickSound={onTickSound}
                />
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
