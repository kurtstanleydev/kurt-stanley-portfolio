import { ArrowUpRight } from 'lucide-react';
import type { ProjectItem } from '../../data/portfolio';

export interface LabWorkGalleryProps {
  projects: ProjectItem[];
  onInspectProject: (project: ProjectItem) => void;
  onTickSound?: () => void;
}

/**
 * Act III — Lusion Alabaster Asymmetric WebGL-Synced Project Showcase.
 * Every `[data-webgl-plate]` container is tracked pixel-for-pixel by `labWebGLGallery.ts`
 * so the live Three.js liquid-ripple & scroll-wave shader meshes shine directly through
 * each showcase slot (with seamless <img> fallback for reduced-motion or pre-upload frames).
 */
export function LabWorkGallery({
  projects,
  onInspectProject,
  onTickSound,
}: LabWorkGalleryProps) {
  return (
    <section
      id="lab-work"
      data-lab-chapter="work"
      className="relative px-5 py-24 sm:px-10 sm:py-32 lg:px-14 lg:py-40"
    >
      <div className="mx-auto max-w-[1440px]">
        {/* Monumental Editorial Header */}
        <div className="relative mb-14 flex flex-col justify-between gap-6 pb-8 sm:mb-20 md:flex-row md:items-end">
          <div>
            <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--lab-muted)] sm:text-[11px]">
              <span className="text-[#FF4D1C]">03</span> — Selected Archive
            </p>
            <h2 data-lab-reveal className="lab-text-mask">
              <span className="lab-scroll-reveal block text-[clamp(2.4rem,6.5vw,5.8rem)] leading-[0.96] font-semibold tracking-[-0.05em] text-[var(--lab-ink)]">
                Featured Work
                <span className="ml-3 align-top font-mono text-xs font-normal text-[var(--lab-muted)] tabular-nums sm:text-sm">
                  ({String(projects.length).padStart(2, '0')})
                </span>
              </span>
            </h2>
          </div>

          <p className="max-w-[34ch] text-sm leading-relaxed text-[var(--lab-muted)]">
            Production systems, interactive 3D worlds, and native developer tools — hover any
            plate to ripple its surface or click to inspect full architecture.
          </p>

          <span
            data-lab-hairline
            aria-hidden="true"
            className="lab-hairline-draw absolute right-0 bottom-0 left-0 h-px bg-[var(--lab-border)]"
          />
        </div>

        {/* Asymmetric Lusion Showcase Grid (Lead 12-col + staggered 7/5 & 5/7 pairs) */}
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
                onMouseEnter={() => onTickSound?.()}
                onClick={() => onInspectProject(project)}
                className={`group block w-full text-left transition-transform duration-200 active:scale-[0.99] ${spanClass}`}
              >
                {/* DOM-Synced WebGL Liquid-Shader Slot */}
                <div
                  data-webgl-plate={project.id}
                  className={`lab-webgl-slot relative w-full overflow-hidden rounded-xl border border-[var(--lab-border)] ${aspectClass}`}
                >
                  {project.imageUrl && (
                    <img
                      src={project.imageUrl}
                      alt={project.title}
                      loading={idx <= 1 ? 'eager' : 'lazy'}
                      className="lab-webgl-fallback h-full w-full object-cover object-top"
                    />
                  )}
                </div>

                {/* Clean Swiss Editorial Caption Below Plate */}
                <div className="mt-4 flex items-start justify-between gap-4 sm:mt-5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2.5 font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--lab-muted)] sm:text-[11px]">
                      <span className="text-[#FF4D1C] tabular-nums">{project.index}</span>
                      <span>/</span>
                      <span>{project.category}</span>
                      <span>·</span>
                      <span className="tabular-nums">{project.year}</span>
                    </div>
                    <h3 className="mt-1.5 text-2xl leading-tight font-semibold tracking-[-0.035em] text-[var(--lab-ink)] transition-colors duration-200 group-hover:text-[#FF4D1C] sm:text-3xl">
                      {shortTitle}
                    </h3>
                    {subtitle && (
                      <p className="mt-1 line-clamp-1 text-xs text-[var(--lab-muted)] sm:text-sm">
                        {subtitle}
                      </p>
                    )}
                  </div>

                  <span className="mt-1 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--lab-border)] text-[var(--lab-ink)] transition-[background-color,border-color,color] duration-200 group-hover:border-[#FF4D1C] group-hover:bg-[#FF4D1C] group-hover:text-[#070709]">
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
