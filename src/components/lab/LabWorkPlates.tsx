import { useEffect, useRef } from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { ProjectItem } from '../../data/portfolio';
import type { LabScrollMetrics } from './useLabInertiaScroll';
import { resetCardTilt, updateCardTilt } from './labKinetic';

export interface LabWorkPlatesProps {
  projects: ProjectItem[];
  projectMoods: Record<string, string>;
  scrollMetricsRef: React.RefObject<LabScrollMetrics>;
  onInspectProject: (project: ProjectItem) => void;
  onWebGLPulse?: (clientX: number, clientY: number, spin?: number) => void;
  onTickSound?: () => void;
}

/**
 * Balanced 12-column editorial Plates view for desktop Studio Lab.
 * When project count is odd (e.g. 7), leads with a full-width 12-col flagship showcase
 * so every row below pairs cleanly into alternating 7+5 / 5+7 rows with zero orphans.
 */
export function LabWorkPlates({
  projects,
  projectMoods,
  scrollMetricsRef,
  onInspectProject,
  onWebGLPulse,
  onTickSound,
}: LabWorkPlatesProps) {
  const gridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    const grid = gridRef.current;
    if (!grid) return;

    const cards = Array.from(grid.querySelectorAll<HTMLElement>('[data-plate-card]'));
    if (cards.length === 0) return;

    let rafId = 0;
    let smoothVel = 0;
    let hadTransform = false;

    const tick = () => {
      if (!document.hidden) {
        const rawVel = scrollMetricsRef.current?.velocity ?? 0;
        if (Math.abs(rawVel) > 0.001 || Math.abs(smoothVel) > 0.001) {
          smoothVel += (rawVel - smoothVel) * 0.14;
          if (Math.abs(smoothVel) < 0.001) smoothVel = 0;

          if (smoothVel === 0) {
            if (hadTransform) {
              for (let i = 0; i < cards.length; i++) cards[i].style.transform = '';
              hadTransform = false;
            }
          } else {
            const shift = Math.max(-11, Math.min(11, smoothVel * 6.0));
            const skew = Math.max(-1.6, Math.min(1.6, smoothVel * 0.9));
            for (let i = 0; i < cards.length; i++) {
              const dir = i % 2 === 0 ? -1 : 1;
              cards[i].style.transform = `translate3d(0, ${(shift * dir).toFixed(2)}px, 0) skewY(${(skew * dir).toFixed(2)}deg)`;
            }
            hadTransform = true;
          }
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
  }, [scrollMetricsRef, projects.length]);

  const hasLead = projects.length % 2 === 1;

  const handleCardPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    updateCardTilt(e.currentTarget, e.clientX, e.clientY, 3.2);
  };

  const handleCardPointerLeave = (e: React.PointerEvent<HTMLButtonElement>) => {
    resetCardTilt(e.currentTarget);
  };

  return (
    <div ref={gridRef} className="grid grid-cols-12 gap-6 lg:gap-8">
      {projects.map((project, idx) => {
        const [shortTitle, subtitle] = project.title.split('—').map((s) => s.trim());
        const mood = projectMoods[project.id] ?? '#FF4D1C';

        if (hasLead && idx === 0) {
          return (
            <button
              key={project.id}
              type="button"
              onPointerMove={handleCardPointerMove}
              onPointerLeave={handleCardPointerLeave}
              onMouseEnter={(e) => {
                onTickSound?.();
                onWebGLPulse?.(e.clientX, e.clientY, 0.42);
              }}
              onClick={() => onInspectProject(project)}
              className="lab-tilt-card group relative col-span-12 grid grid-cols-12 overflow-hidden rounded-xl border border-white/[0.11] bg-[#0B0B0F]/84 text-left backdrop-blur-md hover:border-white/[0.26] active:scale-[0.992]"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-20 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                style={{
                  background:
                    'radial-gradient(520px circle at var(--mx, 50%) var(--my, 50%), rgba(255, 77, 28, 0.13), rgba(244, 242, 237, 0.04) 36%, transparent 66%)',
                }}
              />
              <div className="relative col-span-12 overflow-hidden bg-[#101014] lg:col-span-7">
                {project.imageUrl && (
                  <img
                    src={project.imageUrl}
                    alt={project.title}
                    loading="lazy"
                    className="aspect-[16/10] h-full w-full object-cover object-top transition-transform duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:scale-[1.03]"
                  />
                )}
                <span className="absolute top-4 left-4 inline-flex items-center gap-1.5 rounded-sm bg-[#070709]/82 px-2.5 py-1 font-mono text-[11px] text-[#F4F2ED] tabular-nums backdrop-blur-sm">
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: mood }}
                    aria-hidden="true"
                  />
                  {project.index}
                </span>
              </div>

              <div className="col-span-12 flex flex-col justify-between p-7 lg:col-span-5 lg:p-9">
                <div>
                  <div className="flex items-center justify-between gap-3 font-mono text-[10px] uppercase tracking-[0.18em] text-[#8A8882]">
                    <span>{project.category}</span>
                    <span className="tabular-nums">{project.year}</span>
                  </div>
                  <h3 className="mt-3 text-3xl leading-[1.06] font-semibold tracking-[-0.03em] text-[#F4F2ED] transition-colors group-hover:text-white lg:text-4xl">
                    {shortTitle}
                  </h3>
                  {subtitle && (
                    <p className="mt-1.5 text-sm text-[#9E9B94]">{subtitle}</p>
                  )}
                  <p className="mt-4 line-clamp-3 text-sm leading-relaxed text-[#B5B1A9]">
                    {project.summary}
                  </p>
                </div>

                <div className="mt-6 flex items-end justify-between gap-4 border-t border-white/[0.09] pt-5">
                  <div className="flex flex-wrap gap-1.5">
                    {project.stack.slice(0, 4).map((tech) => (
                      <span
                        key={tech}
                        className="rounded-sm border border-white/[0.09] bg-white/[0.03] px-2 py-0.5 font-mono text-[10px] text-[#C8C4BC]"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/[0.14] text-[#F4F2ED] transition-[background-color,border-color,color] duration-200 group-hover:border-[#FF4D1C] group-hover:bg-[#FF4D1C] group-hover:text-[#070709]">
                    <ArrowUpRight
                      className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      aria-hidden="true"
                    />
                  </span>
                </div>
              </div>
            </button>
          );
        }

        const pairIdx = hasLead ? idx - 1 : idx;
        const row = Math.floor(pairIdx / 2);
        const isLeft = pairIdx % 2 === 0;
        const wideOnLg = row % 2 === 0 ? isLeft : !isLeft;

        return (
          <div
            key={project.id}
            data-plate-card
            className={`col-span-6 will-change-transform ${
              wideOnLg ? 'lg:col-span-7' : 'lg:col-span-5'
            }`}
          >
          <button
            type="button"
            onPointerMove={handleCardPointerMove}
            onPointerLeave={handleCardPointerLeave}
            onMouseEnter={(e) => {
              onTickSound?.();
              onWebGLPulse?.(e.clientX, e.clientY, isLeft ? 0.35 : -0.35);
            }}
            onClick={() => onInspectProject(project)}
            className="lab-tilt-card group relative flex h-full w-full flex-col overflow-hidden rounded-xl border border-white/[0.1] bg-[#0B0B0F]/82 text-left backdrop-blur-md hover:border-white/[0.26] active:scale-[0.99]"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-20 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
              style={{
                background:
                  'radial-gradient(400px circle at var(--mx, 50%) var(--my, 50%), rgba(255, 77, 28, 0.13), rgba(244, 242, 237, 0.04) 36%, transparent 66%)',
              }}
            />
            <div className="relative h-[250px] w-full overflow-hidden bg-[#101014] lg:h-[310px] xl:h-[350px]">
              {project.imageUrl && (
                <img
                  src={project.imageUrl}
                  alt={project.title}
                  loading="lazy"
                  className="h-full w-full object-cover object-top transition-transform duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:scale-[1.035]"
                />
              )}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070709]/60 via-transparent to-transparent opacity-60 transition-opacity duration-300 group-hover:opacity-20" />
              <span className="absolute top-3.5 left-3.5 inline-flex items-center gap-1.5 rounded-sm bg-[#070709]/82 px-2 py-1 font-mono text-[10px] text-[#F4F2ED] tabular-nums backdrop-blur-sm">
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: mood }}
                  aria-hidden="true"
                />
                {project.index}
              </span>
              <span className="absolute top-3.5 right-3.5 rounded-sm bg-[#070709]/76 px-2 py-1 font-mono text-[10px] text-[#C8C4BC] tabular-nums backdrop-blur-sm">
                {project.year}
              </span>
            </div>

            <div className="flex flex-1 flex-col justify-between p-5 lg:p-6">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#8A8882]">
                  {project.category}
                </p>
                <h3 className="mt-1.5 text-xl leading-snug font-semibold tracking-[-0.025em] text-[#F4F2ED] transition-colors group-hover:text-white lg:text-2xl">
                  {shortTitle}
                </h3>
                {subtitle && (
                  <p className="mt-1 line-clamp-1 text-xs text-[#9E9B94] lg:text-sm">
                    {subtitle}
                  </p>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/[0.08] pt-3.5">
                <span className="truncate font-mono text-[10px] text-[#8E8B84]">
                  {project.stack.slice(0, 3).join(' · ')}
                </span>
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/[0.12] text-[#F4F2ED] transition-[background-color,border-color,color] duration-200 group-hover:border-[#FF4D1C] group-hover:bg-[#FF4D1C] group-hover:text-[#070709]">
                  <ArrowUpRight
                    className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </span>
              </div>
            </div>
          </button>
          </div>
        );
      })}
    </div>
  );
}
