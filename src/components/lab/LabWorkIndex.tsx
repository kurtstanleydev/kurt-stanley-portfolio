import { useMemo, useState } from 'react';
import { ArrowUpRight, Layers, LayoutGrid, List, X } from 'lucide-react';
import type { ProjectItem } from '../../data/portfolio';
import type { LabScrollMetrics } from './useLabInertiaScroll';
import { LabMobileWorkDeck } from './LabMobileWorkDeck';
import { LabWorkPlates } from './LabWorkPlates';
import { DecodeMonoText, KineticRollText, setCurtainEdge } from './labKinetic';

export interface LabWorkIndexProps {
  projects: ProjectItem[];
  highlightedSkill: string | null;
  scrollMetricsRef: React.RefObject<LabScrollMetrics>;
  onClearSkill: () => void;
  onHoverProject: (project: ProjectItem | null, moodHex?: string) => void;
  onInspectProject: (project: ProjectItem) => void;
  onMobileMoodChange?: (moodHex: string) => void;
  onMobileSwipeSpin?: (dx: number) => void;
  onWebGLPulse?: (clientX: number, clientY: number, spin?: number) => void;
  onTickSound?: () => void;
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
  const cleaned = skill
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\b\d+(\.\d+)*\+?\b/g, ' ')
    .replace(/\b(apis?|real-time|serverless)\b/g, ' ');
  const tokens = cleaned
    .split(/[\/&]+/)
    .map((t) => t.replace(/\s+/g, ' ').trim())
    .filter((t) => t.length >= 2);
  if (tokens.length === 0) return true;
  const hay = [
    project.title,
    project.summary,
    project.category,
    project.approach,
    project.outcome,
    ...project.highlights,
    ...project.stack,
  ]
    .join(' ')
    .toLowerCase();
  return tokens.some((tok) => {
    if (hay.includes(tok)) return true;
    if (tok === 'php') return hay.includes('laravel');
    if (tok === 'sql') return hay.includes('postgresql') || hay.includes('sqlite') || hay.includes('mysql');
    return false;
  });
}

export function LabWorkIndex({
  projects,
  highlightedSkill,
  scrollMetricsRef,
  onClearSkill,
  onHoverProject,
  onInspectProject,
  onMobileMoodChange,
  onMobileSwipeSpin,
  onWebGLPulse,
  onTickSound,
}: LabWorkIndexProps) {
  const [desktopMode, setDesktopMode] = useState<'index' | 'plates'>('index');
  const [mobileMode, setMobileMode] = useState<'deck' | 'list'>('deck');
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const { visibleProjects, filterMatched } = useMemo(() => {
    if (!highlightedSkill) return { visibleProjects: projects, filterMatched: true };
    const filtered = projects.filter((p) => matchesSkill(p, highlightedSkill));
    return filtered.length > 0
      ? { visibleProjects: filtered, filterMatched: true }
      : { visibleProjects: projects, filterMatched: false };
  }, [projects, highlightedSkill]);

  const handleEnter = (project: ProjectItem) => {
    if (hoveredId !== project.id) {
      onTickSound?.();
    }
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
      data-lab-chapter="work"
      className="relative px-5 py-16 sm:px-10 sm:py-28 lg:px-14 lg:py-32"
    >
      <div className="mx-auto max-w-[96rem]">
        {/* Section Header */}
        <div className="relative mb-7 flex flex-col gap-4 pb-5 sm:mb-12 sm:gap-6 sm:pb-8 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.2em] text-[#8A8882] sm:mb-3 sm:text-[11px]">
              <span className="text-[#FF4D1C]">01</span> — Selected Archive
            </p>
            <h2 data-lab-reveal className="lab-text-mask">
              <span className="lab-scroll-reveal block text-[clamp(1.95rem,5.2vw,4.5rem)] leading-[1.04] font-semibold tracking-[-0.045em] text-[#F4F2ED]">
                Engineered Works
                <span className="ml-2.5 align-top font-mono text-xs font-normal text-[#8A8882] tabular-nums sm:ml-3 sm:text-sm">
                  ({String(visibleProjects.length).padStart(2, '0')})
                </span>
              </span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2.5 sm:justify-start sm:gap-3">
            {highlightedSkill && (
              <button
                type="button"
                onClick={() => {
                  onTickSound?.();
                  onClearSkill();
                }}
                aria-label={`Clear ${highlightedSkill} filter`}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#FF4D1C]/50 bg-[#FF4D1C]/12 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#F4F2ED] transition-[color,background-color,transform] duration-150 hover:bg-[#FF4D1C] hover:text-[#070709] active:scale-[0.96] sm:text-[11px]"
              >
                <span>
                  Filter: {highlightedSkill} ·{' '}
                  {filterMatched ? visibleProjects.length : 'All'}
                </span>
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}

            {/* Mobile & Portrait Tablet Deck / List Switcher */}
            <div
              role="group"
              aria-label="Mobile archive layout"
              className="inline-flex items-center rounded-full border border-white/[0.12] bg-white/[0.03] p-1 lg:hidden"
            >
              <button
                type="button"
                aria-pressed={mobileMode === 'deck'}
                onClick={() => {
                  if (mobileMode !== 'deck') onTickSound?.();
                  setMobileMode('deck');
                }}
                className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-full px-3 font-mono text-[10px] uppercase tracking-[0.12em] transition-[color,background-color,transform] duration-150 active:scale-[0.96] ${
                  mobileMode === 'deck'
                    ? 'bg-[#F4F2ED] text-[#070709]'
                    : 'text-[#A09C94]'
                }`}
              >
                <Layers className="h-3 w-3" aria-hidden="true" />
                <span>Deck</span>
              </button>
              <button
                type="button"
                aria-pressed={mobileMode === 'list'}
                onClick={() => {
                  if (mobileMode !== 'list') onTickSound?.();
                  setMobileMode('list');
                }}
                className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-full px-3 font-mono text-[10px] uppercase tracking-[0.12em] transition-[color,background-color,transform] duration-150 active:scale-[0.96] ${
                  mobileMode === 'list'
                    ? 'bg-[#F4F2ED] text-[#070709]'
                    : 'text-[#A09C94]'
                }`}
              >
                <List className="h-3 w-3" aria-hidden="true" />
                <span>List</span>
              </button>
            </div>

            {/* Desktop Index / Plates Switcher */}
            <div
              role="group"
              aria-label="Project archive layout"
              className="hidden items-center rounded-full border border-white/[0.12] bg-white/[0.03] p-1 lg:inline-flex"
            >
              <button
                type="button"
                aria-pressed={desktopMode === 'index'}
                onClick={() => {
                  if (desktopMode !== 'index') onTickSound?.();
                  setDesktopMode('index');
                }}
                className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-full px-3.5 font-mono text-[11px] uppercase tracking-[0.12em] transition-[color,background-color,transform] duration-150 active:scale-[0.96] ${
                  desktopMode === 'index'
                    ? 'bg-[#F4F2ED] text-[#070709]'
                    : 'text-[#A09C94] hover:text-[#F4F2ED]'
                }`}
              >
                <List className="h-3.5 w-3.5" aria-hidden="true" />
                <KineticRollText text="Index" />
              </button>
              <button
                type="button"
                aria-pressed={desktopMode === 'plates'}
                onClick={() => {
                  if (desktopMode !== 'plates') onTickSound?.();
                  setDesktopMode('plates');
                  handleLeave();
                }}
                className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-full px-3.5 font-mono text-[11px] uppercase tracking-[0.12em] transition-[color,background-color,transform] duration-150 active:scale-[0.96] ${
                  desktopMode === 'plates'
                    ? 'bg-[#F4F2ED] text-[#070709]'
                    : 'text-[#A09C94] hover:text-[#F4F2ED]'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                <KineticRollText text="Plates" />
              </button>
            </div>
          </div>

          <span
            data-lab-hairline
            aria-hidden="true"
            className="lab-hairline-draw absolute right-0 bottom-0 left-0 h-px bg-white/[0.12]"
          />
        </div>

        {/* MOBILE VIEW: Swipeable 3D-coupled Deck (default) or compact List */}
        {mobileMode === 'deck' ? (
          <LabMobileWorkDeck
            projects={visibleProjects}
            projectMoods={PROJECT_MOODS}
            onInspectProject={onInspectProject}
            onMoodChange={onMobileMoodChange}
            onSwipeSpin={onMobileSwipeSpin}
            onTickSound={onTickSound}
          />
        ) : (
          <div className="border-b border-white/[0.11] lg:hidden">
            {visibleProjects.map((project) => {
              const [shortTitle, subtitle] = project.title.split('—').map((s) => s.trim());
              return (
                <button
                  key={project.id}
                  type="button"
                  onClick={() => onInspectProject(project)}
                  className="flex w-full items-center justify-between gap-3.5 border-t border-white/[0.11] py-4 text-left active:bg-white/[0.04]"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#8A8882]">
                      <span className="text-[#FF4D1C] tabular-nums">{project.index}</span>
                      <span>/</span>
                      <span className="truncate">{project.category}</span>
                      <span className="tabular-nums">{project.year}</span>
                    </div>
                    <span className="mt-1 block truncate text-lg leading-tight font-semibold tracking-[-0.025em] text-[#F4F2ED]">
                      {shortTitle}
                    </span>
                    {subtitle && (
                      <span className="mt-0.5 block truncate text-xs text-[#9E9B94]">
                        {subtitle}
                      </span>
                    )}
                  </div>

                  {project.imageUrl && (
                    <div className="relative h-14 w-[84px] shrink-0 overflow-hidden rounded-md border border-white/[0.12] bg-[#101014]">
                      <img
                        src={project.imageUrl}
                        alt={project.title}
                        loading="lazy"
                        className="h-full w-full object-cover object-top"
                      />
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* DESKTOP VIEW: 100% preserved Dennis Snellenberg hairline index + Basement Plates */}
        <div className="hidden lg:block">
          {desktopMode === 'index' ? (
            <div onMouseLeave={handleLeave} className="border-b border-white/[0.11]">
              {visibleProjects.map((project) => {
                const isHovered = hoveredId === project.id;
                const isDimmed = hoveredId !== null && !isHovered;
                const [shortTitle, subtitle] = project.title.split('—').map((s) => s.trim());

                return (
                  <button
                    key={project.id}
                    type="button"
                    onMouseEnter={(e) => {
                      setCurtainEdge(e.currentTarget, e.clientY, true);
                      handleEnter(project);
                      onWebGLPulse?.(e.clientX, e.clientY, 0.36);
                    }}
                    onMouseLeave={(e) => setCurtainEdge(e.currentTarget, e.clientY, false)}
                    onFocus={() => handleEnter(project)}
                    onBlur={handleLeave}
                    onClick={() => {
                      handleLeave();
                      onInspectProject(project);
                    }}
                    className={`lab-index-row lab-curtain-row group block w-full border-t border-white/[0.11] px-3 py-9 text-left transition-opacity duration-200 ${
                      isDimmed ? 'opacity-35' : 'opacity-100'
                    }`}
                  >
                    <span className="lab-curtain-bg" aria-hidden="true" />
                    <div className="relative z-10 grid grid-cols-12 items-center gap-6">
                      <div className="col-span-6 flex items-baseline gap-4">
                        <span
                          className={`font-mono text-xs tabular-nums transition-colors duration-200 ${
                            isHovered ? 'text-[#FF4D1C]' : 'text-[#78756E]'
                          }`}
                        >
                          <DecodeMonoText text={project.index} active={isHovered} />
                        </span>
                        <div className="lab-index-title">
                          <span className="block text-[clamp(1.45rem,3vw,2.75rem)] leading-[1.06] font-semibold tracking-[-0.035em] text-[#F4F2ED]">
                            {shortTitle}
                          </span>
                          {subtitle && (
                            <span className="mt-1 block text-sm text-[#8E8B84]">
                              {subtitle}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="col-span-4 flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#C8C4BC]">
                          {project.category}
                        </span>
                        <span className="text-white/20">/</span>
                        <span className="font-mono text-[11px] text-[#7E7B74]">
                          {project.stack.slice(0, 3).join(' · ')}
                        </span>
                      </div>

                      <div className="col-span-2 flex items-center justify-end gap-5">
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
            <LabWorkPlates
              projects={visibleProjects}
              projectMoods={PROJECT_MOODS}
              scrollMetricsRef={scrollMetricsRef}
              onInspectProject={onInspectProject}
              onWebGLPulse={onWebGLPulse}
              onTickSound={onTickSound}
            />
          )}
        </div>
      </div>
    </section>
  );
}
