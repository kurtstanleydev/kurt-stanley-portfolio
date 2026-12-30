import { useMemo, useState } from 'react';
import { ArrowUpRight, LayoutGrid, List, X } from 'lucide-react';
import type { ProjectItem } from '../../data/portfolio';

export interface LabWorkIndexProps {
  projects: ProjectItem[];
  highlightedSkill: string | null;
  onClearSkill: () => void;
  onHoverProject: (project: ProjectItem | null, moodHex?: string) => void;
  onInspectProject: (project: ProjectItem) => void;
}

const PROJECT_MOODS: Record<string, string> = {
  'likhang-kamay': '#E86A33',
  'it-ojt': '#4F8BFF',
  'pastil-ni-liling': '#F2A93B',
  matter: '#A8B6CC',
  'aether-browser': '#5AC8FA',
  'linggit-event-suite': '#E5989B',
  'antigravity-context-tracker': '#8CE99A',
};

function matchesSkill(project: ProjectItem, skill: string): boolean {
  const needle = skill.toLowerCase().split('/')[0].split('(')[0].trim();
  if (!needle) return true;
  const hay = [project.title, project.summary, project.category, ...project.stack]
    .join(' ')
    .toLowerCase();
  return hay.includes(needle);
}

export function LabWorkIndex({
  projects,
  highlightedSkill,
  onClearSkill,
  onHoverProject,
  onInspectProject,
}: LabWorkIndexProps) {
  const [viewMode, setViewMode] = useState<'index' | 'plates'>('index');
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const visibleProjects = useMemo(() => {
    if (!highlightedSkill) return projects;
    const filtered = projects.filter((p) => matchesSkill(p, highlightedSkill));
    return filtered.length > 0 ? filtered : projects;
  }, [projects, highlightedSkill]);

  const handleEnter = (project: ProjectItem) => {
    setHoveredId(project.id);
    onHoverProject(project, PROJECT_MOODS[project.id] ?? '#FF4D1C');
  };

  const handleLeave = () => {
    setHoveredId(null);
    onHoverProject(null);
  };

  return (
    <section
      id="lab-work"
      className="relative px-5 py-24 sm:px-10 sm:py-32 lg:px-14"
    >
      <div className="mx-auto max-w-[1440px]">
        {/* Section Header */}
        <div className="mb-12 flex flex-col gap-6 border-b border-white/[0.11] pb-8 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.2em] text-[#8A8882]">
              <span className="text-[#FF4D1C]">01</span> — Selected Archive
            </p>
            <h2 className="text-[clamp(2.2rem,5.2vw,4.5rem)] leading-[0.95] font-semibold tracking-[-0.045em] text-[#F4F2ED]">
              Engineered Works
              <span className="ml-3 align-top font-mono text-sm font-normal text-[#8A8882] tabular-nums">
                ({String(visibleProjects.length).padStart(2, '0')})
              </span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {highlightedSkill && (
              <button
                type="button"
                onClick={onClearSkill}
                className="inline-flex min-h-[38px] items-center gap-2 rounded-full border border-[#FF4D1C]/50 bg-[#FF4D1C]/12 px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-[#F4F2ED] transition-colors hover:bg-[#FF4D1C] hover:text-[#070709]"
              >
                <span>Filter: {highlightedSkill}</span>
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}

            <div
              role="group"
              aria-label="Project archive layout"
              className="inline-flex items-center rounded-full border border-white/[0.12] bg-white/[0.03] p-1"
            >
              <button
                type="button"
                onClick={() => setViewMode('index')}
                className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-full px-3.5 font-mono text-[11px] uppercase tracking-[0.12em] transition-colors ${
                  viewMode === 'index'
                    ? 'bg-[#F4F2ED] text-[#070709]'
                    : 'text-[#A09C94] hover:text-[#F4F2ED]'
                }`}
              >
                <List className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Index</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setViewMode('plates');
                  handleLeave();
                }}
                className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-full px-3.5 font-mono text-[11px] uppercase tracking-[0.12em] transition-colors ${
                  viewMode === 'plates'
                    ? 'bg-[#F4F2ED] text-[#070709]'
                    : 'text-[#A09C94] hover:text-[#F4F2ED]'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Plates</span>
              </button>
            </div>
          </div>
        </div>

        {/* INDEX MODE: Dennis Snellenberg hairline list driving the 3D WebGL hover media plane */}
        {viewMode === 'index' ? (
          <div onMouseLeave={handleLeave} className="border-b border-white/[0.11]">
            {visibleProjects.map((project) => {
              const isHovered = hoveredId === project.id;
              const isDimmed = hoveredId !== null && !isHovered;
              const [shortTitle, subtitle] = project.title.split('—').map((s) => s.trim());

              return (
                <button
                  key={project.id}
                  type="button"
                  onMouseEnter={() => handleEnter(project)}
                  onFocus={() => handleEnter(project)}
                  onBlur={handleLeave}
                  onClick={() => {
                    handleLeave();
                    onInspectProject(project);
                  }}
                  className={`lab-index-row group block w-full border-t border-white/[0.11] py-7 text-left transition-opacity duration-200 sm:py-9 ${
                    isDimmed ? 'md:opacity-35' : 'opacity-100'
                  }`}
                >
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:items-center md:gap-6">
                    {/* Mobile inline editorial plate */}
                    {project.imageUrl && (
                      <div className="mb-2 overflow-hidden rounded-md border border-white/[0.1] bg-[#101014] md:hidden">
                        <img
                          src={project.imageUrl}
                          alt={project.title}
                          loading="lazy"
                          className="aspect-[16/10] w-full object-cover object-top"
                        />
                      </div>
                    )}

                    <div className="flex items-baseline gap-4 md:col-span-6">
                      <span
                        className={`font-mono text-xs tabular-nums transition-colors duration-200 ${
                          isHovered ? 'text-[#FF4D1C]' : 'text-[#78756E]'
                        }`}
                      >
                        {project.index}
                      </span>
                      <div className="lab-index-title">
                        <span className="block text-[clamp(1.45rem,3vw,2.75rem)] leading-[1.06] font-semibold tracking-[-0.035em] text-[#F4F2ED]">
                          {shortTitle}
                        </span>
                        {subtitle && (
                          <span className="mt-1 block text-xs text-[#8E8B84] sm:text-sm">
                            {subtitle}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 md:col-span-4">
                      <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#C8C4BC]">
                        {project.category}
                      </span>
                      <span className="text-white/20">/</span>
                      <span className="font-mono text-[11px] text-[#7E7B74]">
                        {project.stack.slice(0, 3).join(' · ')}
                      </span>
                    </div>

                    <div className="flex items-center justify-between md:col-span-2 md:justify-end md:gap-5">
                      <span className="font-mono text-xs text-[#8E8B84] tabular-nums">
                        {project.year}
                      </span>
                      <span className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/[0.14] text-[#F4F2ED] transition-[transform,background-color,border-color,color] duration-200 group-hover:border-[#FF4D1C] group-hover:bg-[#FF4D1C] group-hover:text-[#070709]">
                        <ArrowUpRight
                          className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                          aria-hidden="true"
                        />
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          /* PLATES MODE: Asymmetric Basement editorial visual grid */
          <div className="grid grid-cols-1 gap-x-8 gap-y-14 md:grid-cols-12">
            {visibleProjects.map((project, idx) => {
              const wide = idx % 3 === 0;
              const [shortTitle, subtitle] = project.title.split('—').map((s) => s.trim());
              return (
                <button
                  key={project.id}
                  type="button"
                  onClick={() => onInspectProject(project)}
                  className={`group text-left ${
                    wide ? 'md:col-span-12 lg:col-span-7' : 'md:col-span-6 lg:col-span-5'
                  } ${idx % 2 === 1 ? 'lg:mt-16' : ''}`}
                >
                  <div className="relative overflow-hidden rounded-lg border border-white/[0.1] bg-[#101014]">
                    {project.imageUrl && (
                      <img
                        src={project.imageUrl}
                        alt={project.title}
                        loading="lazy"
                        className="aspect-[16/10] w-full object-cover object-top transition-transform duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:scale-[1.035]"
                      />
                    )}
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070709]/65 via-transparent to-transparent opacity-60 transition-opacity duration-300 group-hover:opacity-25" />
                    <span className="absolute top-3 left-3 rounded-sm bg-[#070709]/80 px-2 py-1 font-mono text-[11px] text-[#F4F2ED] tabular-nums backdrop-blur-sm">
                      {project.index}
                    </span>
                  </div>

                  <div className="mt-4 flex items-start justify-between gap-4">
                    <div>
                      <h3 className="text-xl font-semibold tracking-[-0.025em] text-[#F4F2ED] transition-colors group-hover:text-[#FF4D1C] sm:text-2xl">
                        {shortTitle}
                      </h3>
                      {subtitle && (
                        <p className="mt-1 text-sm text-[#8E8B84]">{subtitle}</p>
                      )}
                    </div>
                    <span className="shrink-0 font-mono text-xs text-[#8E8B84] tabular-nums">
                      {project.year}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
