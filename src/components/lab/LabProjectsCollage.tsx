import { useState } from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight, Code2, X } from 'lucide-react';
import type { ProjectItem } from '../../data/portfolio';
import { safeHref } from '../../utils/url';

interface LabProjectsCollageProps {
  projects: ProjectItem[];
  highlightedSkill: string | null;
  onClearSkill: () => void;
  inspectedProject: ProjectItem | null;
  onInspectProject: (project: ProjectItem | null) => void;
}

interface CardStyleSpec {
  spanClass: string;
  bgClass: string;
  textClass: string;
  mutedClass: string;
  badgeBg: string;
  badgeFg: string;
  tiltClass: string;
}

// Deliberately asymmetric 12-column broken-grid rhythm (zero uniform card rows!)
const CARD_SPECS: readonly CardStyleSpec[] = [
  {
    spanClass: 'lg:col-span-7',
    bgClass: 'bg-[#121318]',
    textClass: 'text-[#F2ECE1]',
    mutedClass: 'text-[#F2ECE1]/75',
    badgeBg: 'bg-[#D9FF00]',
    badgeFg: 'text-[#0A0A0D]',
    tiltClass: 'lg:-rotate-[0.8deg] hover:rotate-0',
  },
  {
    spanClass: 'lg:col-span-5 lg:mt-14',
    bgClass: 'bg-[#1947FF]',
    textClass: 'text-[#F2ECE1]',
    mutedClass: 'text-[#F2ECE1]/85',
    badgeBg: 'bg-[#F2ECE1]',
    badgeFg: 'text-[#0A0A0D]',
    tiltClass: 'lg:rotate-[1.1deg] hover:rotate-0',
  },
  {
    spanClass: 'lg:col-span-5 lg:-mt-8',
    bgClass: 'bg-[#FF3B1D]',
    textClass: 'text-[#F2ECE1]',
    mutedClass: 'text-[#F2ECE1]/85',
    badgeBg: 'bg-[#0A0A0D]',
    badgeFg: 'text-[#D9FF00]',
    tiltClass: 'lg:rotate-[0.9deg] hover:rotate-0',
  },
  {
    spanClass: 'lg:col-span-7 lg:mt-6',
    bgClass: 'bg-[#F2ECE1]',
    textClass: 'text-[#0A0A0D]',
    mutedClass: 'text-[#0A0A0D]/75',
    badgeBg: 'bg-[#0A0A0D]',
    badgeFg: 'text-[#F2ECE1]',
    tiltClass: 'lg:-rotate-[0.7deg] hover:rotate-0',
  },
  {
    spanClass: 'lg:col-span-6',
    bgClass: 'bg-[#D9FF00]',
    textClass: 'text-[#0A0A0D]',
    mutedClass: 'text-[#0A0A0D]/80',
    badgeBg: 'bg-[#0A0A0D]',
    badgeFg: 'text-[#D9FF00]',
    tiltClass: 'lg:-rotate-[1deg] hover:rotate-0',
  },
  {
    spanClass: 'lg:col-span-6 lg:mt-10',
    bgClass: 'bg-[#F2ECE1]',
    textClass: 'text-[#0A0A0D]',
    mutedClass: 'text-[#0A0A0D]/75',
    badgeBg: 'bg-[#1947FF]',
    badgeFg: 'text-[#F2ECE1]',
    tiltClass: 'lg:rotate-[0.8deg] hover:rotate-0',
  },
  {
    spanClass: 'lg:col-span-8 lg:col-start-3',
    bgClass: 'bg-[#121318]',
    textClass: 'text-[#F2ECE1]',
    mutedClass: 'text-[#F2ECE1]/75',
    badgeBg: 'bg-[#FF3B1D]',
    badgeFg: 'text-[#F2ECE1]',
    tiltClass: 'lg:-rotate-[0.5deg] hover:rotate-0',
  },
];

function matchesSkill(project: ProjectItem, skill: string): boolean {
  const needle = skill.toLowerCase().split(/[/(]/)[0]?.trim() || '';
  if (!needle) return true;
  return (
    project.stack.some((s) => s.toLowerCase().includes(needle) || needle.includes(s.toLowerCase())) ||
    project.summary.toLowerCase().includes(needle) ||
    project.approach.toLowerCase().includes(needle)
  );
}

export function LabProjectsCollage({
  projects,
  highlightedSkill,
  onClearSkill,
  inspectedProject,
  onInspectProject,
}: LabProjectsCollageProps) {
  const [slideIdx, setSlideIdx] = useState(0);

  const openInspector = (project: ProjectItem) => {
    setSlideIdx(0);
    onInspectProject(project);
  };

  const slides = inspectedProject
    ? inspectedProject.gallery && inspectedProject.gallery.length > 0
      ? inspectedProject.gallery
      : inspectedProject.imageUrl
        ? [{ label: 'Preview', src: inspectedProject.imageUrl, caption: inspectedProject.summary }]
        : []
    : [];
  const activeSlide = slides[slideIdx % Math.max(1, slides.length)];

  return (
    <section id="lab-work" className="relative py-14 sm:py-20">
      <div className="mx-auto max-w-[1380px] px-4 sm:px-8">
        {/* Asymmetric Section Poster Header */}
        <div className="mb-10 flex flex-col gap-4 sm:mb-14 md:flex-row md:items-end md:justify-between">
          <div>
            <span className="lab-shadow-sm inline-block -rotate-2 bg-[#0A0A0D] px-3 py-1 font-mono text-xs font-medium tracking-[0.16em] text-[#D9FF00] uppercase">
              01 // BROKEN-GRID ARCHIVE
            </span>
            <h2 className="mt-3 font-sans text-[clamp(2.5rem,7vw,5.5rem)] font-semibold leading-[0.88] tracking-[-0.055em] text-[#0A0A0D] uppercase">
              SHIPPED <span className="lab-outline-ink">SYSTEMS</span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {highlightedSkill ? (
              <button
                type="button"
                onClick={onClearSkill}
                className="lab-btn inline-flex items-center gap-2 bg-[#FF3B1D] px-3.5 py-2 font-mono text-xs font-medium text-[#F2ECE1] uppercase"
              >
                <span>FILTER: {highlightedSkill}</span>
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : (
              <p className="max-w-xs font-mono text-xs leading-relaxed text-[#0A0A0D]/75">
                Click any poster block to open its raw screenshot contact sheet &amp; build specs.
              </p>
            )}
          </div>
        </div>

        {/* 12-Column Asymmetric Broken-Grid Collage */}
        <div className="grid grid-cols-1 gap-7 lg:grid-cols-12 lg:gap-8">
          {projects.map((project, i) => {
            const spec = CARD_SPECS[i % CARD_SPECS.length];
            const isMatch = !highlightedSkill || matchesSkill(project, highlightedSkill);
            const shortTitle = project.title.split('—')[0]?.trim() || project.title;
            const liveHref = safeHref(project.liveUrl, { httpsOrRootOnly: true });
            const repoHref = safeHref(project.repoUrl, { httpsOrRootOnly: true });

            return (
              <article
                key={project.id}
                className={`lab-shadow-lg relative flex flex-col justify-between p-4 transition-[transform,opacity] duration-200 sm:p-6 ${spec.spanClass} ${spec.bgClass} ${spec.textClass} ${spec.tiltClass} ${
                  isMatch ? 'opacity-100' : 'opacity-30 grayscale'
                }`}
              >
                <div>
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                    <div className="flex items-center gap-2">
                      <span className={`border-2 border-[#0A0A0D] px-2 py-0.5 font-semibold ${spec.badgeBg} ${spec.badgeFg}`}>
                        {project.index}
                      </span>
                      <span className="uppercase tracking-[0.12em] opacity-85">{project.category}</span>
                    </div>
                    <span className="tabular-nums opacity-75">
                      {project.featured === false ? 'ARCHIVE · ' : 'FEATURED · '}
                      {project.year}
                    </span>
                  </div>

                  {project.imageUrl && (
                    <button
                      type="button"
                      onClick={() => openInspector(project)}
                      className="group relative mb-4 block aspect-[16/10] w-full overflow-hidden border-[2.5px] border-[#0A0A0D] bg-[#0A0A0D] text-left"
                    >
                      <img
                        src={project.imageUrl}
                        alt={project.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                      />
                      <span className="absolute right-2.5 bottom-2.5 border-2 border-[#0A0A0D] bg-[#D9FF00] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#0A0A0D] uppercase">
                        OPEN REEL ({project.gallery?.length || 1})
                      </span>
                    </button>
                  )}

                  <h3 className="text-xl font-semibold leading-tight tracking-[-0.03em] sm:text-2xl">
                    {shortTitle}
                  </h3>
                  <p className={`mt-2 text-sm leading-relaxed ${spec.mutedClass}`}>{project.summary}</p>
                </div>

                <div className="mt-5 space-y-4">
                  <div className="flex flex-wrap gap-1.5">
                    {project.stack.slice(0, 6).map((tech) => (
                      <span
                        key={tech}
                        className="border border-current/35 px-2 py-0.5 font-mono text-[11px]"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => openInspector(project)}
                      className="lab-btn inline-flex items-center gap-1.5 bg-[#D9FF00] px-3.5 py-2 font-mono text-xs font-semibold text-[#0A0A0D] uppercase"
                    >
                      <span>INSPECT</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    {liveHref && (
                      <a
                        href={liveHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="lab-btn inline-flex items-center gap-1.5 bg-[#F2ECE1] px-3.5 py-2 font-mono text-xs font-semibold text-[#0A0A0D] uppercase"
                      >
                        <span>LIVE</span>
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    )}
                    {repoHref && (
                      <a
                        href={repoHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="lab-btn inline-flex items-center gap-1.5 bg-[#121318] px-3.5 py-2 font-mono text-xs font-semibold text-[#F2ECE1] uppercase"
                      >
                        <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>CODE</span>
                      </a>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Brutalist Contact-Sheet Lightbox Inspector */}
      {inspectedProject && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Inspecting ${inspectedProject.title}`}
          className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6"
        >
          <div
            aria-hidden="true"
            onClick={() => onInspectProject(null)}
            className="fixed inset-0 bg-[#0A0A0D]/80 backdrop-blur-xs"
          />
          <div className="lab-shadow-lg relative z-10 flex max-h-[90dvh] w-full max-w-4xl flex-col overflow-hidden bg-[#F2ECE1] text-[#0A0A0D]">
            <div className="flex items-center justify-between gap-3 border-b-[3px] border-[#0A0A0D] bg-[#D9FF00] px-4 py-3">
              <div className="min-w-0">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em]">
                  CONTACT SHEET // {inspectedProject.index} · {inspectedProject.category}
                </span>
                <h3 className="truncate text-base font-semibold tracking-[-0.02em] sm:text-lg">
                  {inspectedProject.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onInspectProject(null)}
                aria-label="Close project inspector"
                className="lab-btn shrink-0 bg-[#FF3B1D] p-2 text-[#F2ECE1]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="overflow-y-auto p-4 sm:p-6">
              {activeSlide && (
                <div className="relative">
                  <div className="overflow-hidden border-[2.5px] border-[#0A0A0D] bg-[#121318]">
                    <img
                      src={activeSlide.src}
                      alt={activeSlide.label}
                      className="max-h-[48dvh] w-full object-contain"
                    />
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs leading-relaxed text-[#0A0A0D]/80 sm:text-sm">
                      <strong className="font-mono uppercase">{activeSlide.label}:</strong> {activeSlide.caption}
                    </p>
                    {slides.length > 1 && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSlideIdx((i) => (i - 1 + slides.length) % slides.length)}
                          aria-label="Previous screenshot"
                          className="lab-btn bg-[#F2ECE1] p-1.5"
                        >
                          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <span className="font-mono text-xs tabular-nums">
                          {(slideIdx % slides.length) + 1}/{slides.length}
                        </span>
                        <button
                          type="button"
                          onClick={() => setSlideIdx((i) => (i + 1) % slides.length)}
                          aria-label="Next screenshot"
                          className="lab-btn bg-[#F2ECE1] p-1.5"
                        >
                          <ChevronRight className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="mt-5 grid grid-cols-1 gap-4 border-t-2 border-dashed border-[#0A0A0D]/35 pt-4 sm:grid-cols-2">
                <div className="lab-shadow-sm bg-[#121318] p-3.5 text-[#F2ECE1]">
                  <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#D9FF00]">
                    OUTCOME
                  </span>
                  <p className="mt-1.5 text-sm leading-relaxed">{inspectedProject.outcome}</p>
                </div>
                <div className="lab-shadow-sm bg-white p-3.5 text-[#0A0A0D]">
                  <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#FF3B1D]">
                    HIGHLIGHTS
                  </span>
                  <ul className="mt-1.5 space-y-1 text-xs leading-relaxed">
                    {inspectedProject.highlights.map((h) => (
                      <li key={h}>• {h}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
