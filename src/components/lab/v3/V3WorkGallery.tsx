import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { ProjectItem } from '../../../data/portfolio';
import type { V3ScrollState } from './V3Scene3D';

export interface V3WorkGalleryProps {
  projects: ProjectItem[];
  scrollStateRef: React.RefObject<V3ScrollState>;
  onInspectProject: (project: ProjectItem) => void;
  onTickSound: () => void;
}

export function V3WorkGallery({
  projects,
  scrollStateRef,
  onInspectProject,
  onTickSound,
}: V3WorkGalleryProps) {
  const [activeCategory, setActiveCategory] = useState<string>('All');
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
        const shift = Math.max(-13, Math.min(13, smoothVel * 6.5));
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
  }, [scrollStateRef, visibleProjects.length]);

  return (
    <section
      id="v3-work"
      data-v3-chapter="work"
      className="relative px-4 py-20 sm:px-10 sm:py-28 lg:px-14 lg:py-36"
    >
      <div className="mx-auto max-w-[1440px]">
        {/* Architectural Header + Single-Row Underline Category Tabs */}
        <div className="relative mb-12 flex flex-col justify-between gap-6 pb-6 sm:mb-20 sm:gap-7 sm:pb-8 lg:flex-row lg:items-end">
          <div>
            <p className="mb-2.5 font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--v3-muted)] sm:mb-3 sm:text-[11px]">
              <span className="text-[#1A4BFF]">02</span> — Selected Works
            </p>
            <h2 className="text-[clamp(2.25rem,8.4vw,5.8rem)] leading-[0.94] font-semibold tracking-[-0.05em] text-[var(--v3-ink)]">
              Featured Archive
              <span className="ml-2.5 align-top font-mono text-xs font-normal text-[var(--v3-muted)] tabular-nums sm:ml-3 sm:text-sm">
                ({String(visibleProjects.length).padStart(2, '0')})
              </span>
            </h2>
          </div>

          <div
            role="group"
            aria-label="Filter archive by category"
            className="lab-no-scrollbar flex items-center justify-between gap-3 overflow-x-auto pb-0.5 sm:justify-start sm:gap-7"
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

          <span
            aria-hidden="true"
            className="absolute right-0 bottom-0 left-0 h-px bg-[var(--v3-border)]"
          />
        </div>

        {/* Asymmetric Lusion Showcase Grid with Opposing Velocity Parallax & WebGL Plates */}
        <div
          ref={gridRef}
          className="grid grid-cols-1 gap-y-14 sm:gap-y-20 md:grid-cols-12 md:gap-x-10 lg:gap-x-14 lg:gap-y-24"
        >
          {visibleProjects.map((project, idx) => {
            const [shortTitle, subtitle] = project.title.split('—').map((s) => s.trim());
            const isLead = idx === 0 && visibleProjects.length > 2;
            const pairIdx = isLead ? 0 : visibleProjects.length > 2 ? idx - 1 : idx;
            const row = Math.floor(pairIdx / 2);
            const isLeft = pairIdx % 2 === 0;
            const wide = row % 2 === 0 ? isLeft : !isLeft;

            const spanClass = isLead
              ? 'md:col-span-12'
              : visibleProjects.length === 1
                ? 'md:col-span-12'
                : wide
                  ? 'md:col-span-7'
                  : 'md:col-span-5 md:mt-20';

            const aspectClass = isLead
              ? 'aspect-[16/9] sm:aspect-[21/10]'
              : wide
                ? 'aspect-[16/10]'
                : 'aspect-[4/3]';

            return (
              <button
                key={project.id}
                type="button"
                data-v3-card={isLead ? undefined : 'true'}
                data-v3-cursor="view"
                onMouseEnter={onTickSound}
                onClick={() => onInspectProject(project)}
                className={`group block w-full text-left transition-transform duration-200 active:scale-[0.99] will-change-transform ${spanClass}`}
              >
                {/* Top Swiss Catalog Meta Strip */}
                <div className="mb-3 flex items-center justify-between gap-3 border-b border-[var(--v3-border)] pb-2.5 font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--v3-muted)] sm:text-[11px]">
                  <span className="inline-flex items-center gap-2">
                    <span className="font-semibold text-[#1A4BFF] tabular-nums">
                      {project.index}
                    </span>
                    <span className="opacity-40">/</span>
                    <span>{project.category}</span>
                  </span>
                  <span className="truncate text-right tabular-nums">
                    {project.timeline === project.year
                      ? project.year
                      : `${project.timeline} · ${project.year}`}
                  </span>
                </div>

                {/* DOM-Synced WebGL Liquid-Tilt Plate with Snap Hover Brackets */}
                <div className="relative p-0.5">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-1.5 -left-1.5 h-3.5 w-3.5 border-t border-l border-[#1A4BFF] opacity-0 transition-[opacity,transform] duration-200 group-hover:translate-x-1 group-hover:translate-y-1 group-hover:opacity-100"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-1.5 -bottom-1.5 h-3.5 w-3.5 border-r border-b border-[#1A4BFF] opacity-0 transition-[opacity,transform] duration-200 group-hover:-translate-x-1 group-hover:-translate-y-1 group-hover:opacity-100"
                  />

                  <div
                    data-v3-plate={project.id}
                    className={`v3-webgl-slot relative w-full overflow-hidden rounded-xl border border-[var(--v3-border)] ${aspectClass}`}
                  >
                    {project.imageUrl && (
                      <img
                        src={project.imageUrl}
                        alt={project.title}
                        loading={idx <= 1 ? 'eager' : 'lazy'}
                        className="v3-webgl-fallback h-full w-full object-cover object-top"
                      />
                    )}
                  </div>
                </div>

                {/* Clean Architectural Caption — Crisp Inline Telemetry on Mobile, Structured Tags on Desktop */}
                <div className="mt-4 flex items-start justify-between gap-4 sm:mt-5">
                  <div className="min-w-0">
                    <h3 className="text-[26px] leading-[1.08] font-semibold tracking-[-0.04em] text-[var(--v3-ink)] transition-colors duration-200 group-hover:text-[#1A4BFF] sm:text-3xl">
                      {shortTitle}
                    </h3>
                    {subtitle && (
                      <p className="mt-1 line-clamp-1 text-[13px] text-[var(--v3-muted)] sm:text-sm">
                        {subtitle}
                      </p>
                    )}
                    <p className="mt-2.5 truncate font-mono text-[10.5px] tracking-[0.06em] text-[var(--v3-muted)] sm:hidden">
                      {project.stack.slice(0, 3).join(' · ')}
                    </p>
                    <div className="mt-3 hidden flex-wrap gap-1.5 sm:flex">
                      {project.stack.slice(0, isLead ? 5 : 3).map((tech) => (
                        <span
                          key={tech}
                          className="rounded-sm border border-[var(--v3-border)] px-2 py-0.5 font-mono text-[10px] text-[var(--v3-muted)] transition-colors duration-200 group-hover:border-[#1A4BFF]/35 group-hover:text-[var(--v3-ink)]"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>

                  <span className="mt-1 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--v3-border)] text-[var(--v3-ink)] transition-[background-color,border-color,color,transform] duration-200 group-hover:border-[#1A4BFF] group-hover:bg-[#1A4BFF] group-hover:text-white group-active:scale-90 group-active:border-[#1A4BFF] group-active:bg-[#1A4BFF] group-active:text-white">
                    <ArrowUpRight
                      className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      aria-hidden="true"
                    />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
