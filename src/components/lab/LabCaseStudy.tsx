import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ExternalLink,
  Film,
  Images,
  X,
} from 'lucide-react';
import type { ProjectItem } from '../../data/portfolio';
import { safeHref } from '../../utils/url';
import { LabMagnetic } from './LabMagnetic';

export interface LabCaseStudyProps {
  project: ProjectItem | null;
  projects: ProjectItem[];
  onClose: () => void;
  onSelectProject: (project: ProjectItem) => void;
  onTickSound?: () => void;
}

export function LabCaseStudy({
  project,
  projects,
  onClose,
  onSelectProject,
  onTickSound,
}: LabCaseStudyProps) {
  const [activeSlide, setActiveSlide] = useState(0);
  const [mediaMode, setMediaMode] = useState<'gallery' | 'video'>('gallery');
  const sheetRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef({ active: false, pointerId: -1, startY: 0, startAt: 0, lastY: 0 });

  useEffect(() => {
    setActiveSlide(0);
    setMediaMode('gallery');
    if (sheetRef.current) {
      sheetRef.current.style.transition = '';
      sheetRef.current.style.transform = '';
      sheetRef.current.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [project?.id]);

  // Native mobile swipe-down-to-dismiss on the top grab-handle header (velocity + distance)
  const handleGrabDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement | null)?.closest('button, a')) return;
    if (window.innerWidth >= 640) return;
    const sheet = sheetRef.current;
    if (!sheet || sheet.scrollTop > 4) return;
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startY: e.clientY,
      startAt: performance.now(),
      lastY: 0,
    };
    sheet.style.transition = 'none';
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
  };

  const handleGrabMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d.active || d.pointerId !== e.pointerId || !sheetRef.current) return;
    const rawDy = e.clientY - d.startY;
    const damped = rawDy < 0 ? rawDy * 0.16 : rawDy;
    d.lastY = damped;
    sheetRef.current.style.transform = `translate3d(0, ${damped.toFixed(1)}px, 0)`;
  };

  const handleGrabEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d.active || d.pointerId !== e.pointerId || !sheetRef.current) return;
    d.active = false;
    const elapsed = Math.max(1, performance.now() - d.startAt);
    const velocity = d.lastY / elapsed;
    if (d.lastY > 92 || velocity > 0.16) {
      sheetRef.current.style.transition = 'transform 220ms cubic-bezier(0.23, 1, 0.32, 1)';
      sheetRef.current.style.transform = 'translate3d(0, 100%, 0)';
      window.setTimeout(onClose, 180);
    } else {
      sheetRef.current.style.transition = 'transform 260ms cubic-bezier(0.23, 1, 0.32, 1)';
      sheetRef.current.style.transform = 'translate3d(0, 0, 0)';
    }
  };

  useEffect(() => {
    if (!project) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        const idx = projects.findIndex((p) => p.id === project.id);
        if (idx === -1) return;
        const nextIdx =
          e.key === 'ArrowRight'
            ? (idx + 1) % projects.length
            : (idx - 1 + projects.length) % projects.length;
        onTickSound?.();
        onSelectProject(projects[nextIdx]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [project, projects, onSelectProject, onTickSound]);

  if (!project) return null;

  const slides =
    project.gallery && project.gallery.length > 0
      ? project.gallery
      : project.imageUrl
        ? [{ label: 'Preview', src: project.imageUrl, caption: project.summary }]
        : [];
  const currentSlide = slides[activeSlide] ?? slides[0];

  const currentIdx = projects.findIndex((p) => p.id === project.id);
  const nextProject =
    currentIdx >= 0 ? projects[(currentIdx + 1) % projects.length] : projects[0];
  const prevProject =
    currentIdx >= 0
      ? projects[(currentIdx - 1 + projects.length) % projects.length]
      : projects[0];

  const liveHref = safeHref(project.liveUrl);
  const repoHref = safeHref(project.repoUrl);
  const [shortTitle, subtitle] = project.title.split('—').map((s) => s.trim());

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${project.title} case study`}
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#040406]/82 backdrop-blur-md sm:items-center sm:p-6"
      onClick={onClose}
    >
      <div
        ref={sheetRef}
        data-lab-native-scroll="true"
        onClick={(e) => e.stopPropagation()}
        className="lab-case-sheet relative flex max-h-[92svh] w-full max-w-[74rem] flex-col overflow-y-auto rounded-t-2xl border border-white/[0.12] bg-[#0B0B0E] text-[#F4F2ED] sm:max-h-[94svh] sm:rounded-xl"
      >
        {/* Top Sticky Case Bar (supports mobile swipe-down-to-dismiss) */}
        <div
          onPointerDown={handleGrabDown}
          onPointerMove={handleGrabMove}
          onPointerUp={handleGrabEnd}
          onPointerCancel={handleGrabEnd}
          className="sticky top-0 z-20 touch-none border-b border-white/[0.1] bg-[#0B0B0E]/94 px-4 pt-2.5 pb-3.5 backdrop-blur-md sm:touch-auto sm:px-8 sm:py-4"
        >
          <div className="mx-auto mb-2.5 h-1 w-9 rounded-full bg-white/20 sm:hidden" aria-hidden="true" />
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-[#8E8B84] sm:gap-3 sm:text-[11px] sm:tracking-[0.18em]">
              <span className="shrink-0 text-[#FF4D1C] tabular-nums">{project.index}</span>
              <span className="shrink-0">/</span>
              <span className="truncate">{project.category}</span>
              <span className="hidden sm:inline">/</span>
              <span className="hidden tabular-nums sm:inline">{project.timeline}</span>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => {
                  onTickSound?.();
                  onSelectProject(prevProject);
                }}
                aria-label="Previous project"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.12] text-[#C8C4BC] transition-[color,border-color,transform] duration-150 hover:border-white/30 hover:text-white active:scale-95"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => {
                  onTickSound?.();
                  onSelectProject(nextProject);
                }}
                aria-label="Next project"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.12] text-[#C8C4BC] transition-[color,border-color,transform] duration-150 hover:border-white/30 hover:text-white active:scale-95"
              >
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close case study"
                className="ml-0.5 inline-flex h-9 items-center gap-1.5 rounded-full border border-white/[0.14] bg-white/[0.04] px-3 font-mono text-[10px] uppercase tracking-[0.14em] text-[#F4F2ED] transition-colors hover:border-[#FF4D1C] hover:bg-[#FF4D1C] hover:text-[#070709] active:scale-95 sm:ml-1 sm:px-3.5 sm:text-[11px]"
              >
                <span className="hidden sm:inline">Close</span>
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Body — choreographed staggered entrance whenever case study opens or cycles */}
        <div
          key={project.id}
          className="lab-case-stagger px-4 pt-6 pb-[calc(2rem+env(safe-area-inset-bottom,0px))] sm:px-8 sm:py-10"
        >
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-end lg:gap-6">
            <div className="lg:col-span-8">
              <h2 className="text-[clamp(1.75rem,4.4vw,3.5rem)] leading-[1.04] font-semibold tracking-[-0.04em] text-[#F4F2ED]">
                {shortTitle}
              </h2>
              {subtitle && (
                <p className="mt-2 text-sm text-[#9E9B94] sm:text-lg">{subtitle}</p>
              )}
            </div>
            <div className="flex items-center gap-2.5 sm:flex-wrap lg:col-span-4 lg:justify-end">
              {liveHref && (
                <LabMagnetic strength={0.2} className="flex-1 sm:flex-initial">
                  <a
                    href={liveHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="lab-pill-btn lab-pill-btn--primary w-full sm:w-auto"
                  >
                    <span className="relative z-10 inline-flex items-center gap-1.5 text-xs">
                      <span>Live Site</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </a>
                </LabMagnetic>
              )}
              {repoHref && (
                <LabMagnetic strength={0.2} className="flex-1 sm:flex-initial">
                  <a
                    href={repoHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="lab-pill-btn lab-pill-btn--ghost w-full sm:w-auto"
                  >
                    <span className="relative z-10 inline-flex items-center gap-1.5 text-xs">
                      <span>Source</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </a>
                </LabMagnetic>
              )}
            </div>
          </div>

          {/* Media Stage (Gallery + Optional Walkthrough Video) */}
          {(currentSlide || project.walkthroughUrl) && (
            <div className="mt-6 sm:mt-8">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="lab-no-scrollbar lab-scroll-fade-r flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto pr-7 pb-0.5 sm:pr-0">
                  {slides.map((s, idx) => (
                    <button
                      key={s.label}
                      type="button"
                      aria-pressed={mediaMode === 'gallery' && activeSlide === idx}
                      onClick={() => {
                        if (mediaMode !== 'gallery' || activeSlide !== idx) onTickSound?.();
                        setMediaMode('gallery');
                        setActiveSlide(idx);
                      }}
                      className={`shrink-0 rounded-full px-3 py-1.5 font-mono text-[11px] transition-[color,background-color,border-color,transform] duration-150 active:scale-[0.96] sm:py-1 ${
                        mediaMode === 'gallery' && activeSlide === idx
                          ? 'bg-[#F4F2ED] text-[#070709]'
                          : 'border border-white/[0.1] text-[#9E9B94] hover:text-[#F4F2ED]'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>

                {project.walkthroughUrl && (
                  <button
                    type="button"
                    aria-pressed={mediaMode === 'video'}
                    onClick={() => {
                      onTickSound?.();
                      setMediaMode((prev) => (prev === 'video' ? 'gallery' : 'video'));
                    }}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] transition-[color,background-color,border-color,transform] duration-150 active:scale-[0.96] sm:px-3.5 sm:py-1 sm:text-[11px] ${
                      mediaMode === 'video'
                        ? 'border-[#FF4D1C] bg-[#FF4D1C] text-[#070709]'
                        : 'border-white/[0.14] text-[#F4F2ED] hover:border-[#FF4D1C]'
                    }`}
                  >
                    {mediaMode === 'video' ? (
                      <>
                        <Images className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Stills</span>
                      </>
                    ) : (
                      <>
                        <Film className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Walkthrough</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              <div className="overflow-hidden rounded-lg border border-white/[0.1] bg-[#070709]">
                {mediaMode === 'video' && project.walkthroughUrl ? (
                  <video
                    src={project.walkthroughUrl}
                    controls
                    autoPlay
                    muted
                    playsInline
                    className="aspect-[16/10] w-full bg-black object-contain"
                  />
                ) : (
                  currentSlide && (
                    <img
                      src={currentSlide.src}
                      alt={`${project.title} — ${currentSlide.label}`}
                      className="aspect-[16/10] w-full object-cover object-top"
                    />
                  )
                )}
              </div>

              {mediaMode === 'gallery' && currentSlide?.caption && (
                <p className="mt-3 text-xs leading-relaxed text-[#8E8B84]">
                  {currentSlide.caption}
                </p>
              )}
            </div>
          )}

          {/* Editorial Architecture Breakdown */}
          <div className="mt-10 grid grid-cols-1 gap-8 border-t border-white/[0.1] pt-8 md:grid-cols-3">
            <div>
              <h3 className="mb-2.5 font-mono text-[11px] uppercase tracking-[0.18em] text-[#FF4D1C]">
                01 / Context
              </h3>
              <p className="text-sm leading-relaxed text-[#C8C4BC]">{project.problem}</p>
            </div>
            <div>
              <h3 className="mb-2.5 font-mono text-[11px] uppercase tracking-[0.18em] text-[#FF4D1C]">
                02 / Architecture
              </h3>
              <p className="text-sm leading-relaxed text-[#C8C4BC]">{project.approach}</p>
            </div>
            <div>
              <h3 className="mb-2.5 font-mono text-[11px] uppercase tracking-[0.18em] text-[#FF4D1C]">
                03 / Engineering Invariant
              </h3>
              <p className="text-sm leading-relaxed text-[#C8C4BC]">{project.outcome}</p>
            </div>
          </div>

          {/* Highlights & Stack */}
          <div className="mt-9 grid grid-cols-1 gap-8 border-t border-white/[0.1] pt-8 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <h3 className="mb-4 font-mono text-[11px] uppercase tracking-[0.18em] text-[#8E8B84]">
                Key Technical Highlights
              </h3>
              <ul className="space-y-3">
                {project.highlights.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-3 text-sm leading-relaxed text-[#DFDCD6]"
                  >
                    <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#FF4D1C]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-4">
              <h3 className="mb-4 font-mono text-[11px] uppercase tracking-[0.18em] text-[#8E8B84]">
                Stack & Role
              </h3>
              <p className="mb-4 text-sm text-[#C8C4BC]">{project.role}</p>
              <div className="flex flex-wrap gap-1.5">
                {project.stack.map((tech) => (
                  <span
                    key={tech}
                    className="rounded-sm border border-white/[0.1] bg-white/[0.03] px-2.5 py-1 font-mono text-[11px] text-[#C8C4BC]"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Next Project Footer Strip */}
          {nextProject && nextProject.id !== project.id && (
            <button
              type="button"
              onClick={() => {
                onTickSound?.();
                onSelectProject(nextProject);
              }}
              className="group mt-10 flex w-full items-center justify-between border-t border-white/[0.12] pt-6 text-left transition-[border-color,transform] duration-150 hover:border-[#FF4D1C]/60 active:scale-[0.992]"
            >
              <div>
                <span className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[#8E8B84]">
                  Next Case Study — {nextProject.index}
                </span>
                <span className="mt-1 block text-xl font-semibold tracking-[-0.03em] text-[#F4F2ED] transition-colors group-hover:text-[#FF4D1C] sm:text-2xl">
                  {nextProject.title.split('—')[0].trim()}
                </span>
              </div>
              <ArrowRight
                className="h-5 w-5 text-[#8E8B84] transition-transform duration-200 group-hover:translate-x-1.5 group-hover:text-[#FF4D1C]"
                aria-hidden="true"
              />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
