import { ArrowUpRight } from 'lucide-react';
import type { ProjectItem } from '../../../data/portfolio';

export interface V3WorkGalleryProps {
  projects: ProjectItem[];
  onInspectProject: (project: ProjectItem) => void;
  onTickSound: () => void;
}

export function V3WorkGallery({
  projects,
  onInspectProject,
  onTickSound,
}: V3WorkGalleryProps) {
  return (
    <section
      id="v3-work"
      data-v3-chapter="work"
      className="relative px-5 py-24 sm:px-10 sm:py-32 lg:px-14 lg:py-40"
    >
      <div className="mx-auto max-w-[1440px]">
        <div className="relative mb-14 flex flex-col justify-between gap-6 pb-8 sm:mb-20 md:flex-row md:items-end">
          <div>
            <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--v3-muted)] sm:text-[11px]">
              <span className="text-[#1A4BFF]">02</span> — Selected Works
            </p>
            <h2 className="text-[clamp(2.4rem,6.6vw,5.8rem)] leading-[0.95] font-semibold tracking-[-0.05em] text-[var(--v3-ink)]">
              Featured Archive
              <span className="ml-3 align-top font-mono text-xs font-normal text-[var(--v3-muted)] tabular-nums sm:text-sm">
                ({String(projects.length).padStart(2, '0')})
              </span>
            </h2>
          </div>

          <p className="max-w-[34ch] text-sm leading-relaxed text-[var(--v3-muted)]">
            Every plate is rendered live in WebGL — glide across to bend its surface or click to
            open the full engineering breakdown.
          </p>

          <span
            aria-hidden="true"
            className="absolute right-0 bottom-0 left-0 h-px bg-[var(--v3-border)]"
          />
        </div>

        <div className="grid grid-cols-1 gap-y-14 sm:gap-y-20 md:grid-cols-12 md:gap-x-10 lg:gap-x-14 lg:gap-y-24">
          {projects.map((project, idx) => {
            const [shortTitle, subtitle] = project.title.split('—').map((s) => s.trim());
            const isLead = idx === 0;
            const pairIdx = idx - 1;
            const row = Math.floor(pairIdx / 2);
            const isLeft = pairIdx % 2 === 0;
            const wide = row % 2 === 0 ? isLeft : !isLeft;

            const spanClass = isLead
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
                data-v3-cursor="view"
                onMouseEnter={onTickSound}
                onClick={() => onInspectProject(project)}
                className={`group block w-full text-left transition-transform duration-200 active:scale-[0.99] ${spanClass}`}
              >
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

                <div className="mt-4 flex items-start justify-between gap-4 sm:mt-5">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--v3-muted)] sm:text-[11px]">
                      <span className="text-[#1A4BFF] tabular-nums">{project.index}</span>
                      <span>/</span>
                      <span>{project.category}</span>
                      <span>·</span>
                      <span className="tabular-nums">{project.year}</span>
                      <span className="hidden opacity-60 sm:inline">
                        — {project.stack.slice(0, 3).join(' · ')}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-2xl leading-tight font-semibold tracking-[-0.035em] text-[var(--v3-ink)] transition-colors duration-200 group-hover:text-[#1A4BFF] sm:text-3xl">
                      {shortTitle}
                    </h3>
                    {subtitle && (
                      <p className="mt-1 line-clamp-1 text-xs text-[var(--v3-muted)] sm:text-sm">
                        {subtitle}
                      </p>
                    )}
                  </div>

                  <span className="mt-1 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--v3-border)] text-[var(--v3-ink)] transition-[background-color,border-color,color] duration-200 group-hover:border-[#1A4BFF] group-hover:bg-[#1A4BFF] group-hover:text-white">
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
