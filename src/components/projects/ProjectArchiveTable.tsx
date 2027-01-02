import { ArrowUpRight, Github } from 'lucide-react';
import type { ProjectItem } from '../../data/portfolio';
import { useReveal } from '../../hooks/useReveal';
import { safeHref } from '../../utils/url';

export interface ProjectArchiveTableProps {
  projects: ProjectItem[];
  heading?: string;
  onSelectProject: (project: ProjectItem) => void;
  onPrefetchProjectDrawer?: () => void;
}

/** Compact monochrome archive table designed to scale cleanly to dozens of projects. */
export function ProjectArchiveTable({
  projects,
  heading,
  onSelectProject,
  onPrefetchProjectDrawer,
}: ProjectArchiveTableProps) {
  const { ref: revealRef, isVisible } = useReveal<HTMLDivElement>();

  if (projects.length === 0) return null;

  return (
    <div
      ref={revealRef}
      onPointerEnter={onPrefetchProjectDrawer}
      onFocus={onPrefetchProjectDrawer}
    >
      {heading && (
        <div
          className={`reveal mb-3 flex items-baseline justify-between gap-2 ${
            isVisible ? 'reveal-visible' : ''
          }`}
        >
          <h3 className="font-mono text-[0.6875rem] uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">
            {heading}
          </h3>
          <span className="font-mono text-[0.6875rem] tabular-nums text-zinc-400 dark:text-zinc-500">
            {projects.length} {projects.length === 1 ? 'project' : 'projects'}
          </span>
        </div>
      )}

      <div
        className={`reveal-frame reveal-delay-1 overflow-hidden rounded-lg bg-white ring-1 ring-zinc-950/[0.08] dark:bg-[#111113] dark:ring-white/[0.1] ${
          isVisible ? 'reveal-visible' : ''
        }`}
      >
        <div className="hidden grid-cols-[4rem_minmax(0,1.4fr)_8rem_minmax(0,1fr)_5.5rem] items-center gap-4 border-b border-zinc-950/[0.08] bg-[#FCFCFB] px-4 py-2.5 font-mono text-[0.625rem] uppercase tracking-[0.08em] text-zinc-500 dark:border-white/[0.09] dark:bg-[#0D0D10] dark:text-zinc-400 md:grid">
          <span>Year</span>
          <span>Project</span>
          <span>Category</span>
          <span>Stack</span>
          <span className="text-right">Links</span>
        </div>

        <ul
          className={`reveal-stagger divide-y divide-zinc-950/[0.08] dark:divide-white/[0.08] ${
            isVisible ? 'reveal-visible' : ''
          }`}
        >
          {projects.map((project) => {
            const liveHref = safeHref(project.liveUrl);
            const repoHref = safeHref(project.repoUrl);
            return (
              <li
                key={project.id}
                className="group transition-colors hover:bg-[#FCFCFB] dark:hover:bg-[#16161A]"
              >
                <div className="grid grid-cols-1 items-center gap-2.5 px-4 py-3 md:grid-cols-[4rem_minmax(0,1.4fr)_8rem_minmax(0,1fr)_5.5rem] md:gap-4">
                  <span className="hidden font-mono text-xs tabular-nums text-zinc-500 dark:text-zinc-400 md:block">
                    {project.year}
                  </span>

                  <button
                    type="button"
                    onClick={() => onSelectProject(project)}
                    className="min-w-0 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-950 dark:focus-visible:outline-zinc-100"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] tabular-nums text-zinc-400 dark:text-zinc-500 md:hidden">
                        {project.year}
                      </span>
                      <span className="truncate text-sm font-medium text-zinc-950 group-hover:underline group-hover:underline-offset-4 dark:text-zinc-50">
                        {project.title}
                      </span>
                    </div>
                    <p className="mt-0.5 line-clamp-1 text-xs text-zinc-500 dark:text-zinc-400">
                      {project.summary}
                    </p>
                  </button>

                  <span className="hidden font-mono text-[0.6875rem] text-zinc-500 dark:text-zinc-400 md:block">
                    {project.category}
                  </span>

                  <div className="flex items-center justify-between gap-2 md:contents">
                    <div className="flex min-w-0 flex-wrap items-center gap-1">
                      {project.stack.slice(0, 3).map((tech) => (
                        <span
                          key={tech}
                          className="rounded bg-[#FCFCFB] px-1.5 py-0.5 font-mono text-[0.625rem] text-zinc-600 ring-1 ring-zinc-950/[0.07] dark:bg-[#09090B] dark:text-zinc-400 dark:ring-white/[0.09]"
                        >
                          {tech}
                        </span>
                      ))}
                      {project.stack.length > 3 && (
                        <span className="font-mono text-[0.625rem] tabular-nums text-zinc-400 dark:text-zinc-500">
                          +{project.stack.length - 3}
                        </span>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center justify-end gap-1">
                      {repoHref && (
                        <a
                          href={repoHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`${project.title} source code`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-zinc-950/[0.05] hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/[0.08] dark:hover:text-zinc-50 md:h-8 md:w-8"
                        >
                          <Github className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      )}
                      {liveHref && (
                        <a
                          href={liveHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`${project.title} live site`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-zinc-950/[0.05] hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/[0.08] dark:hover:text-zinc-50 md:h-8 md:w-8"
                        >
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
