import { useMemo, useState } from 'react';
import { ArrowUpRight, Film } from 'lucide-react';
import type { ProjectItem } from '../../../data/portfolio';
import { safeHref } from '../../../utils/url';
import { DecodeMonoText, KineticRollText, resetCardTilt, updateCardTilt } from '../labKinetic';

export interface V3ArchiveCardProps {
  project: ProjectItem;
  index: number;
  variant: 'lead' | 'grid';
  spanClass: string;
  aspectClass: string;
  onInspectProject: (project: ProjectItem) => void;
  onFluidKick?: (clientX: number, clientY: number, power?: number) => void;
  onTickSound: () => void;
}

export function V3ArchiveCard({
  project,
  index,
  variant,
  spanClass,
  aspectClass,
  onInspectProject,
  onFluidKick,
  onTickSound,
}: V3ArchiveCardProps) {
  const [frameIdx, setFrameIdx] = useState(0);

  const frames = useMemo(() => {
    if (project.gallery && project.gallery.length > 0) {
      return project.gallery;
    }
    if (project.imageUrl) {
      return [{ label: 'Overview', src: project.imageUrl, caption: project.summary }];
    }
    return [];
  }, [project]);

  const activeFrame = frames[frameIdx] ?? frames[0];
  const activeSrc = activeFrame?.src ?? project.imageUrl ?? '';
  const [shortTitle, subtitle] = project.title.split('—').map((s) => s.trim());
  const liveHref = safeHref(project.liveUrl);
  const isLead = variant === 'lead';
  const hasMultiFrames = frames.length > 1;
  const timelineLabel =
    project.timeline === project.year
      ? project.year
      : `${project.timeline} · ${project.year}`;

  const handleSelectFrame = (nextIdx: number) => {
    if (nextIdx === frameIdx) return;
    onTickSound();
    setFrameIdx(nextIdx);
  };

  return (
    <article
      data-v3-reveal
      data-v3-card={isLead ? undefined : 'true'}
      className={`v3-archive-card group relative will-change-transform ${spanClass}`}
    >
      {/* Top Swiss Specification Strip */}
      <div className="mb-3 flex items-center justify-between gap-3 border-b border-[var(--v3-border)] pb-2.5 font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--v3-muted)] sm:text-[11px]">
        <span className="inline-flex min-w-0 items-center gap-2">
          <span className="font-semibold text-[#1A4BFF] tabular-nums">
            <DecodeMonoText text={project.index} />
          </span>
          <span className="opacity-35">/</span>
          <span className="truncate">{project.category}</span>
          {isLead && (
            <span className="hidden items-center gap-1.5 text-[var(--v3-ink)] sm:inline-flex">
              <span className="opacity-35">·</span>
              <span>Flagship</span>
            </span>
          )}
        </span>

        <div className="flex shrink-0 items-center gap-3 tabular-nums">
          {project.walkthroughUrl && (
            <span className="hidden items-center gap-1 text-[var(--v3-ink)] sm:inline-flex">
              <Film className="h-3 w-3 text-[#FF4D1C]" aria-hidden="true" />
              <span>Film</span>
            </span>
          )}
          {hasMultiFrames && (
            <span className="hidden text-[var(--v3-muted)] sm:inline">
              {String(frameIdx + 1).padStart(2, '0')}/{String(frames.length).padStart(2, '0')}
            </span>
          )}
          <span className="truncate text-right">{timelineLabel}</span>
        </div>
      </div>

      {/* DOM-Synced WebGL Liquid-Tilt Plate (click opens full case study) */}
      <div
        onPointerMove={(e) => updateCardTilt(e.currentTarget, e.clientX, e.clientY, 2.2)}
        onPointerLeave={(e) => resetCardTilt(e.currentTarget)}
        className="v3-tilt-wrap v3-plate-unmask relative p-0.5"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-1.5 -left-1.5 h-3.5 w-3.5 border-t border-l border-[#1A4BFF] opacity-0 transition-[opacity,transform] duration-200 group-hover:translate-x-1 group-hover:translate-y-1 group-hover:opacity-100"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-1.5 -bottom-1.5 h-3.5 w-3.5 border-r border-b border-[#1A4BFF] opacity-0 transition-[opacity,transform] duration-200 group-hover:-translate-x-1 group-hover:-translate-y-1 group-hover:opacity-100"
        />

        <button
          type="button"
          aria-label={`Inspect ${shortTitle} case study`}
          data-v3-cursor="view"
          data-v3-cursor-label={`VIEW ${project.index}`}
          onMouseEnter={(e) => {
            onTickSound();
            onFluidKick?.(e.clientX, e.clientY, 0.35);
          }}
          onClick={() => onInspectProject(project)}
          className="block w-full text-left transition-transform duration-200 active:scale-[0.992]"
        >
          <div
            data-v3-plate={project.id}
            data-v3-plate-src={activeSrc}
            className={`v3-webgl-slot relative w-full overflow-hidden rounded-xl border border-[var(--v3-border)] ${aspectClass}`}
          >
            {activeSrc && (
              <img
                src={activeSrc}
                alt={`${project.title}${activeFrame?.label ? ` — ${activeFrame.label}` : ''}`}
                loading={index <= 1 ? 'eager' : 'lazy'}
                className="v3-webgl-fallback h-full w-full object-cover object-top"
              />
            )}
          </div>
        </button>
      </div>

      {/* Interactive Live WebGL Frame Switcher (liquid-crossfades texture right inside the archive) */}
      {hasMultiFrames && (
        <div
          role="tablist"
          aria-label={`${shortTitle} preview frames`}
          className={`mt-2.5 flex items-center justify-between gap-4 border-b border-[var(--v3-border)] ${
            isLead ? '' : 'sm:mt-3'
          }`}
        >
          <div className="lab-no-scrollbar lab-scroll-fade-r flex min-w-0 flex-1 items-center gap-3.5 overflow-x-auto pr-7 sm:gap-5 sm:pr-4">
            {frames.slice(0, isLead ? 6 : 4).map((frame, fIdx) => {
              const active = fIdx === frameIdx;
              return (
                <button
                  key={frame.label}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={(e) => {
                    onFluidKick?.(e.clientX, e.clientY, 0.35);
                    handleSelectFrame(fIdx);
                  }}
                  className={`relative shrink-0 py-2.5 font-mono text-[10px] uppercase tracking-[0.12em] whitespace-nowrap transition-colors duration-150 active:scale-[0.96] ${
                    active
                      ? 'font-semibold text-[var(--v3-ink)]'
                      : 'text-[var(--v3-muted)] hover:text-[var(--v3-ink)]'
                  }`}
                >
                  <span className="mr-1 tabular-nums opacity-55">
                    {String(fIdx + 1).padStart(2, '0')}
                  </span>
                  <span>{frame.label}</span>
                  <span
                    aria-hidden="true"
                    className={`absolute right-0 bottom-0 left-0 h-[1.5px] origin-left bg-[#1A4BFF] transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                      active ? 'scale-x-100' : 'scale-x-0'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          {isLead && activeFrame?.caption && (
            <p className="hidden max-w-[44ch] truncate py-2 text-right text-xs text-[var(--v3-muted)] lg:block">
              {activeFrame.caption}
            </p>
          )}
        </div>
      )}

      {/* Editorial Caption — Monograph Dossier for Lead, Clean Architectural Footer for Grid Plates */}
      {isLead ? (
        <div className="mt-5 grid grid-cols-1 gap-5 sm:mt-6 lg:grid-cols-12 lg:items-end lg:gap-10">
          <div className="lg:col-span-7">
            <button
              type="button"
              onClick={() => onInspectProject(project)}
              className="group/title text-left"
            >
              <h3 className="text-[clamp(1.85rem,4.4vw,3.35rem)] leading-[0.98] font-semibold tracking-[-0.045em] text-[var(--v3-ink)] transition-colors duration-200 group-hover/title:text-[#1A4BFF]">
                {shortTitle}
              </h3>
              {subtitle && (
                <p className="mt-1.5 text-sm text-[var(--v3-muted)] sm:text-base">
                  {subtitle}
                </p>
              )}
            </button>
            <p className="mt-3 max-w-[56ch] text-[13.5px] leading-[1.6] text-[var(--v3-muted)] sm:text-[14.5px]">
              {project.summary}
            </p>
          </div>

          <div className="flex flex-col justify-between gap-4 border-t border-[var(--v3-border)] pt-4 lg:col-span-5 lg:border-t-0 lg:pt-0">
            <div className="grid grid-cols-2 gap-4 font-mono text-[10px] uppercase tracking-[0.14em]">
              <div>
                <span className="block text-[var(--v3-muted)]">Role</span>
                <span className="mt-1 block normal-case tracking-normal text-xs font-medium text-[var(--v3-ink)]">
                  {project.role}
                </span>
              </div>
              <div>
                <span className="block text-[var(--v3-muted)]">Core Stack</span>
                <span className="mt-1 block normal-case tracking-normal text-xs font-medium text-[var(--v3-ink)]">
                  {project.stack.slice(0, 4).join(' · ')}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-[var(--v3-border)] pt-3.5">
              <button
                type="button"
                onClick={() => onInspectProject(project)}
                className="group/cta inline-flex min-h-[38px] items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--v3-ink)] transition-colors hover:text-[#1A4BFF] active:scale-[0.97]"
              >
                <KineticRollText text="Open Case Study" />
                <span className="v3-arrow-swap inline-flex h-7 w-7 items-center justify-center rounded-full border border-[var(--v3-border)] transition-colors duration-200 group-hover/cta:border-[#1A4BFF] group-hover/cta:bg-[#1A4BFF] group-hover/cta:text-white">
                  <ArrowUpRight className="v3-arrow-primary h-3.5 w-3.5" aria-hidden="true" />
                  <ArrowUpRight className="v3-arrow-secondary h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </button>

              {liveHref && (
                <a
                  href={liveHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={onTickSound}
                  data-v3-cursor="link"
                  className="inline-flex min-h-[38px] items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.14em] text-[var(--v3-muted)] transition-colors hover:text-[var(--v3-ink)]"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-[#1A4BFF]" aria-hidden="true" />
                  <KineticRollText text="Live Site" />
                  <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-4 flex items-start justify-between gap-4 sm:mt-5">
          <div className="min-w-0 flex-1">
            <button
              type="button"
              onClick={() => onInspectProject(project)}
              className="block w-full text-left"
            >
              <h3 className="text-[25px] leading-[1.06] font-semibold tracking-[-0.04em] text-[var(--v3-ink)] transition-colors duration-200 group-hover:text-[#1A4BFF] sm:text-[30px]">
                {shortTitle}
              </h3>
              {subtitle && (
                <p className="mt-1 line-clamp-1 text-[13px] text-[var(--v3-muted)] sm:text-sm">
                  {subtitle}
                </p>
              )}
            </button>

            <div className="mt-2.5 flex items-center justify-between gap-3 font-mono text-[10.5px] tracking-[0.04em] text-[var(--v3-muted)]">
              <span className="min-w-0 truncate">{project.stack.slice(0, 3).join(' · ')}</span>
              {liveHref && (
                <a
                  href={liveHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={onTickSound}
                  data-v3-cursor="link"
                  className="inline-flex shrink-0 items-center gap-1.5 uppercase tracking-[0.12em] whitespace-nowrap text-[var(--v3-ink)] transition-colors hover:text-[#1A4BFF]"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-[#1A4BFF]" aria-hidden="true" />
                  <span>Live</span>
                  <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>

          <button
            type="button"
            aria-label={`Inspect ${shortTitle}`}
            onClick={() => onInspectProject(project)}
            className="v3-arrow-swap mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--v3-border)] text-[var(--v3-ink)] transition-[background-color,border-color,color,transform] duration-200 group-hover:border-[#1A4BFF] group-hover:bg-[#1A4BFF] group-hover:text-white active:scale-90"
          >
            <ArrowUpRight className="v3-arrow-primary h-4 w-4" aria-hidden="true" />
            <ArrowUpRight className="v3-arrow-secondary h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </article>
  );
}
