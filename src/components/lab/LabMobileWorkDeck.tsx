import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { ProjectItem } from '../../data/portfolio';

export interface LabMobileWorkDeckProps {
  projects: ProjectItem[];
  projectMoods: Record<string, string>;
  onInspectProject: (project: ProjectItem) => void;
  onMoodChange?: (moodHex: string) => void;
  onSwipeSpin?: (dx: number) => void;
  onTickSound?: () => void;
}

/**
 * Mobile-native horizontal snap-scroll showcase deck.
 * Swiping across cards couples directly into the live Three.js sculpture's
 * rotation momentum and per-project rim lighting mood.
 */
export function LabMobileWorkDeck({
  projects,
  projectMoods,
  onInspectProject,
  onMoodChange,
  onSwipeSpin,
  onTickSound,
}: LabMobileWorkDeckProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const lastScrollLeftRef = useRef(0);
  const activeIndexRef = useRef(0);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    setActiveIndex(0);
    activeIndexRef.current = 0;
    if (scrollerRef.current) {
      scrollerRef.current.scrollLeft = 0;
      lastScrollLeftRef.current = 0;
    }
    const first = projects[0];
    if (first) {
      onMoodChange?.(projectMoods[first.id] ?? '#FF4D1C');
    }
  }, [projects, projectMoods, onMoodChange]);

  const handleScroll = () => {
    const el = scrollerRef.current;
    if (!el || projects.length === 0) return;

    const curLeft = el.scrollLeft;
    const dx = curLeft - lastScrollLeftRef.current;
    lastScrollLeftRef.current = curLeft;
    if (Math.abs(dx) > 0.5) {
      onSwipeSpin?.(dx * 0.011);
    }

    const firstCard = el.querySelector<HTMLElement>('[data-deck-card]');
    const step = firstCard ? firstCard.offsetWidth + 14 : el.clientWidth * 0.84;
    const nextIdx = Math.max(
      0,
      Math.min(projects.length - 1, Math.round(curLeft / Math.max(1, step)))
    );

    if (nextIdx !== activeIndexRef.current) {
      activeIndexRef.current = nextIdx;
      setActiveIndex(nextIdx);
      onTickSound?.();
      const proj = projects[nextIdx];
      if (proj) {
        onMoodChange?.(projectMoods[proj.id] ?? '#FF4D1C');
      }
    }
  };

  const jumpToCard = (idx: number) => {
    const el = scrollerRef.current;
    if (!el) return;
    const cards = el.querySelectorAll<HTMLElement>('[data-deck-card]');
    const target = cards[idx];
    if (!target) return;
    target.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  };

  const activeProject = projects[activeIndex] ?? projects[0];
  const activeMood = activeProject ? (projectMoods[activeProject.id] ?? '#FF4D1C') : '#FF4D1C';

  return (
    <div className="lg:hidden">
      {/* Horizontal Snap Showcase Deck */}
      <div
        ref={scrollerRef}
        onScroll={handleScroll}
        className="lab-no-scrollbar -mx-5 flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-5 pb-4 sm:-mx-10 sm:gap-5 sm:px-10"
      >
        {projects.map((project, idx) => {
          const [shortTitle, subtitle] = project.title.split('—').map((s) => s.trim());
          const mood = projectMoods[project.id] ?? '#FF4D1C';
          const isCurrent = idx === activeIndex;

          return (
            <button
              key={project.id}
              type="button"
              data-deck-card
              onClick={() => onInspectProject(project)}
              className={`group flex w-[84vw] max-w-[348px] shrink-0 snap-center flex-col overflow-hidden rounded-2xl border bg-[#0B0B0E]/86 text-left backdrop-blur-md transition-[border-color,transform,opacity] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.985] sm:w-[70vw] sm:max-w-[460px] md:w-[60vw] md:max-w-[500px] ${
                isCurrent
                  ? 'scale-100 border-white/[0.2] shadow-[0_20px_48px_rgba(0,0,0,0.45)]'
                  : 'scale-[0.97] border-white/[0.08] opacity-75'
              }`}
            >
              {/* Framed 16:10 Media Plate */}
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#101014]">
                {project.imageUrl && (
                  <img
                    src={project.imageUrl}
                    alt={project.title}
                    loading={idx <= 1 ? 'eager' : 'lazy'}
                    className="h-full w-full object-cover object-top"
                  />
                )}
                <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-[#070709]/60 via-[#070709]/20 to-transparent" />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0B0E] via-[#0B0B0E]/15 to-transparent" />
                <div className="absolute top-3 right-3 left-3 flex items-center justify-between">
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#070709]/82 px-2.5 py-1 font-mono text-[10px] tracking-[0.14em] text-[#F4F2ED] tabular-nums backdrop-blur-md"
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: mood }}
                      aria-hidden="true"
                    />
                    <span>{project.index}</span>
                  </span>
                  <span className="rounded-full bg-[#070709]/78 px-2.5 py-1 font-mono text-[10px] text-[#C8C4BC] tabular-nums backdrop-blur-md">
                    {project.year}
                  </span>
                </div>
              </div>

              {/* Editorial Card Body */}
              <div className="flex flex-1 flex-col justify-between p-4 pt-3.5">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#8A8882]">
                    {project.category}
                  </p>
                  <h3 className="mt-1.5 text-[22px] leading-[1.1] font-semibold tracking-[-0.03em] text-[#F4F2ED]">
                    {shortTitle}
                  </h3>
                  {subtitle && (
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#A09C94]">
                      {subtitle}
                    </p>
                  )}
                </div>

                <div className="mt-4">
                  <div className="mb-3.5 flex flex-wrap gap-1.5">
                    {project.stack.slice(0, 3).map((tech) => (
                      <span
                        key={tech}
                        className="rounded-sm border border-white/[0.09] bg-white/[0.03] px-2 py-0.5 font-mono text-[10px] text-[#B5B1A9]"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center justify-between border-t border-white/[0.09] pt-3 font-mono text-[10px] uppercase tracking-[0.16em] text-[#F4F2ED]">
                    <span>Inspect Case Study</span>
                    <span
                      className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#070709]"
                      style={{ backgroundColor: mood }}
                    >
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Tactile Deck Telemetry Bar */}
      <div className="mt-3 flex items-center justify-between gap-4">
        <div className="flex flex-1 items-center gap-1.5" role="tablist" aria-label="Project deck position">
          {projects.map((p, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={p.id}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`Jump to ${p.title}`}
                onClick={() => jumpToCard(idx)}
                className="h-5 flex-1 py-2"
              >
                <span
                  className="block h-[2px] w-full rounded-full transition-colors duration-200"
                  style={{
                    backgroundColor: active ? activeMood : 'rgba(255, 255, 255, 0.14)',
                  }}
                />
              </button>
            );
          })}
        </div>

        <span className="shrink-0 font-mono text-[10px] tracking-[0.16em] text-[#8A8882] tabular-nums">
          {String(activeIndex + 1).padStart(2, '0')} / {String(projects.length).padStart(2, '0')}
        </span>
      </div>
    </div>
  );
}
