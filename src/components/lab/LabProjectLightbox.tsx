import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { ProjectItem } from '../../data/portfolio';

interface LabProjectLightboxProps {
  project: ProjectItem | null;
  onClose: () => void;
}

export function LabProjectLightbox({ project, onClose }: LabProjectLightboxProps) {
  const [slideIdx, setSlideIdx] = useState(0);

  useEffect(() => {
    setSlideIdx(0);
  }, [project?.id]);

  if (!project) return null;

  const slides =
    project.gallery && project.gallery.length > 0
      ? project.gallery
      : project.imageUrl
        ? [{ label: 'Preview', src: project.imageUrl, caption: project.summary }]
        : [];
  const activeSlide = slides[slideIdx % Math.max(1, slides.length)];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Inspecting ${project.title}`}
      className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6"
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-[#060811]/85 backdrop-blur-md"
      />
      <div className="lab-glass relative z-10 flex max-h-[90dvh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border-[#3CFF9E]/35">
        <div className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
          <div className="min-w-0">
            <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#3CFF9E]">
              ARTIFACT {project.index} · {project.category}
            </span>
            <h3 className="truncate text-base font-medium text-[#F4F6FB] sm:text-lg">
              {project.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close project inspector"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 text-[#F4F6FB] hover:border-[#FF5C1A] hover:text-[#FF5C1A]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="overflow-y-auto p-4 sm:p-6">
          {activeSlide && (
            <div>
              <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#060811]">
                <img
                  src={activeSlide.src}
                  alt={activeSlide.label}
                  className="max-h-[48dvh] w-full object-contain"
                />
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs leading-relaxed text-[#D4DEF5]/80 sm:text-sm">
                  <strong className="font-mono text-[#3CFF9E]">{activeSlide.label}:</strong>{' '}
                  {activeSlide.caption}
                </p>
                {slides.length > 1 && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSlideIdx((i) => (i - 1 + slides.length) % slides.length)}
                      aria-label="Previous screenshot"
                      className="lab-glass inline-flex h-8 w-8 items-center justify-center rounded-full"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <span className="font-mono text-xs tabular-nums text-[#D4DEF5]">
                      {(slideIdx % slides.length) + 1}/{slides.length}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSlideIdx((i) => (i + 1) % slides.length)}
                      aria-label="Next screenshot"
                      className="lab-glass inline-flex h-8 w-8 items-center justify-center rounded-full"
                    >
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#4D7CFF]">
                OUTCOME
              </span>
              <p className="mt-1.5 text-sm leading-relaxed text-[#D4DEF5]/85">{project.outcome}</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#FF5C1A]">
                HIGHLIGHTS
              </span>
              <ul className="mt-1.5 space-y-1 text-xs leading-relaxed text-[#D4DEF5]/80">
                {project.highlights.map((h) => (
                  <li key={h}>• {h}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
