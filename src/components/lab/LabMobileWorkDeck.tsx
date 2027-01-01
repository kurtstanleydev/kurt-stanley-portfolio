import { useCallback, useEffect, useRef, useState } from 'react';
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
 * Award-grade 3D perspective horizontal poster deck for mobile & portrait tablets:
 * - Zero-re-render 60 FPS GPU perspective tilt (rotateY + scale) & inner image parallax
 * - Mood-tinted specular top aura synced directly into the live 3D sculpture's rim lighting
 * - Clean Swiss inline stack metadata (zero cluttered nested tag boxes)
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
  const cardsRef = useRef<HTMLElement[]>([]);
  const imgsRef = useRef<Array<HTMLElement | null>>([]);
  const reducedMotionRef = useRef(false);
  const depthRafRef = useRef(0);
  const lastScrollLeftRef = useRef(0);
  const activeIndexRef = useRef(0);
  const [activeIndex, setActiveIndex] = useState(0);

  const applyPerspectiveDepth = useCallback(() => {
    const el = scrollerRef.current;
    const cards = cardsRef.current;
    if (!el || cards.length === 0) return;

    const reduced = reducedMotionRef.current;
    const viewCenter = el.scrollLeft + el.clientWidth * 0.5;
    const firstWidth = cards[0].offsetWidth;
    const span = Math.max(1, firstWidth + 16);

    // Read geometry in one pass, then write styles in a second pass (zero layout thrash)
    const dists = new Float32Array(cards.length);
    for (let i = 0; i < cards.length; i++) {
      const card = cards[i];
      const cardCenter = card.offsetLeft + card.offsetWidth * 0.5;
      dists[i] = Math.max(-1.4, Math.min(1.4, (cardCenter - viewCenter) / span));
    }

    const imgs = imgsRef.current;
    for (let i = 0; i < cards.length; i++) {
      const card = cards[i];
      const dist = dists[i];
      const absD = Math.min(1, Math.abs(dist));

      if (!reduced) {
        const rotY = (-dist * 8.5).toFixed(2);
        const sc = (1 - absD * 0.065).toFixed(4);
        card.style.transform = `perspective(1100px) rotateY(${rotY}deg) scale(${sc})`;
        const img = imgs[i];
        if (img) {
          img.style.transform = `scale(1.08) translate3d(${(-dist * 16).toFixed(1)}px, 0, 0)`;
        }
      }
      card.style.opacity = (1 - absD * 0.34).toFixed(3);
    }
  }, []);

  useEffect(() => {
    reducedMotionRef.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setActiveIndex(0);
    activeIndexRef.current = 0;
    const el = scrollerRef.current;
    if (el) {
      el.scrollLeft = 0;
      lastScrollLeftRef.current = 0;
      const cards = Array.from(el.querySelectorAll<HTMLElement>('[data-deck-card]'));
      cardsRef.current = cards;
      imgsRef.current = cards.map((c) => c.querySelector<HTMLElement>('[data-deck-img]'));
    } else {
      cardsRef.current = [];
      imgsRef.current = [];
    }
    const first = projects[0];
    if (first) {
      onMoodChange?.(projectMoods[first.id] ?? '#FF4D1C');
    }
    const raf = window.requestAnimationFrame(applyPerspectiveDepth);
    window.addEventListener('resize', applyPerspectiveDepth, { passive: true });
    return () => {
      window.cancelAnimationFrame(raf);
      if (depthRafRef.current) {
        window.cancelAnimationFrame(depthRafRef.current);
        depthRafRef.current = 0;
      }
      window.removeEventListener('resize', applyPerspectiveDepth);
    };
  }, [applyPerspectiveDepth, projects, projectMoods, onMoodChange]);

  const handleScroll = () => {
    const el = scrollerRef.current;
    if (!el || projects.length === 0) return;

    if (!depthRafRef.current) {
      depthRafRef.current = window.requestAnimationFrame(() => {
        depthRafRef.current = 0;
        applyPerspectiveDepth();
      });
    }

    const curLeft = el.scrollLeft;
    const dx = curLeft - lastScrollLeftRef.current;
    lastScrollLeftRef.current = curLeft;
    if (Math.abs(dx) > 0.5) {
      onSwipeSpin?.(dx * 0.011);
    }

    const firstCard = cardsRef.current[0];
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
    const target = cardsRef.current[idx];
    if (!target) return;
    target.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  };

  const activeProject = projects[activeIndex] ?? projects[0];
  const activeMood = activeProject ? (projectMoods[activeProject.id] ?? '#FF4D1C') : '#FF4D1C';

  return (
    <div className="lg:hidden">
      {/* Horizontal 3D Perspective Showcase Deck */}
      <div
        ref={scrollerRef}
        onScroll={handleScroll}
        className="lab-no-scrollbar -mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pt-1 pb-5 sm:-mx-10 sm:gap-5 sm:px-10"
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
              style={{
                boxShadow: isCurrent
                  ? `0 24px 56px rgba(0, 0, 0, 0.52), inset 0 1px 0 ${mood}66`
                  : 'inset 0 1px 0 rgba(255, 255, 255, 0.08)',
              }}
              className={`group relative flex w-[85vw] max-w-[356px] shrink-0 snap-center flex-col overflow-hidden rounded-2xl border bg-[#0A0A0E]/92 text-left backdrop-blur-xl transition-[border-color] duration-300 active:scale-[0.985] will-change-transform sm:w-[70vw] sm:max-w-[460px] md:w-[60vw] md:max-w-[500px] ${
                isCurrent ? 'border-white/[0.18]' : 'border-white/[0.08]'
              }`}
            >
              {/* Subtle Per-Project Mood Ambient Top Rim */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[2px]"
                style={{
                  background: `linear-gradient(90deg, transparent 0%, ${mood} 50%, transparent 100%)`,
                  opacity: isCurrent ? 0.85 : 0.2,
                }}
              />

              {/* Framed 16:10 Media Plate with Live Horizontal Parallax */}
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#101014]">
                {project.imageUrl && (
                  <img
                    data-deck-img
                    src={project.imageUrl}
                    alt={project.title}
                    loading={idx <= 1 ? 'eager' : 'lazy'}
                    className="h-full w-full object-cover object-top will-change-transform"
                  />
                )}
                <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-[#070709]/68 via-[#070709]/22 to-transparent" />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A0A0E] via-[#0A0A0E]/18 to-transparent" />
                <div className="absolute top-3 right-3 left-3 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#070709]/82 px-2.5 py-1 font-mono text-[10px] tracking-[0.14em] text-[#F4F2ED] tabular-nums backdrop-blur-md">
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

              {/* Clean Swiss Editorial Card Body (Zero Boxed Tag Clutter) */}
              <div className="relative flex flex-1 flex-col justify-between p-5 pt-4">
                {/* Faint Architectural Index Watermark */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute right-4 bottom-12 font-mono text-6xl font-bold tracking-[-0.06em] text-white/[0.03] select-none tabular-nums"
                >
                  {project.index}
                </span>

                <div className="relative z-10">
                  <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#8E8B84]">
                    {project.category}
                  </p>
                  <h3 className="mt-1.5 text-[24px] leading-[1.06] font-semibold tracking-[-0.035em] text-[#F4F2ED]">
                    {shortTitle}
                  </h3>
                  {subtitle && (
                    <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-[#A8A49C]">
                      {subtitle}
                    </p>
                  )}
                </div>

                <div className="relative z-10 mt-5">
                  <p className="mb-4 truncate font-mono text-[10.5px] tracking-[0.06em] text-[#8A8882]">
                    {project.stack.slice(0, 3).join(' · ')}
                  </p>

                  <div className="flex items-center justify-between border-t border-white/[0.09] pt-3.5 font-mono text-[10px] uppercase tracking-[0.18em] text-[#F4F2ED]">
                    <span>Inspect Case Study</span>
                    <span
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#070709] transition-transform duration-200 group-active:scale-90"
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

      {/* Tactile Deck Progress Scrubber */}
      <div className="mt-2 flex items-center justify-between gap-4">
        <div
          className="flex flex-1 items-center gap-1.5"
          role="tablist"
          aria-label="Project deck position"
        >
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
                className="h-6 flex-1 py-2.5"
              >
                <span
                  className="block h-[2px] w-full rounded-full transition-colors duration-250"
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
