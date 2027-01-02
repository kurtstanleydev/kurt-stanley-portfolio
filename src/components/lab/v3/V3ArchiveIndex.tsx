import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Film } from 'lucide-react';
import type { ProjectItem } from '../../../data/portfolio';
import { safeHref } from '../../../utils/url';
import { DecodeMonoText, setCurtainEdge } from '../labKinetic';

export interface V3ArchiveIndexProps {
  projects: ProjectItem[];
  onInspectProject: (project: ProjectItem) => void;
  onFluidKick?: (clientX: number, clientY: number, power?: number) => void;
  onTickSound: () => void;
}

/**
 * Swiss Editorial Index Ledger for Featured Archive:
 * - Desktop: high-density typographic rows with spotlight row-dimming and a spring-damped
 *   velocity-tilted floating preview plate following the cursor.
 * - Mobile / Tablet: scannable rows with crisp inline thumbnail plates.
 */
export function V3ArchiveIndex({
  projects,
  onInspectProject,
  onFluidKick,
  onTickSound,
}: V3ArchiveIndexProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef({ tx: 0, ty: 0, cx: 0, cy: 0, vx: 0, active: false });
  const previewRafRef = useRef<number>(0);
  const canHoverPreviewRef = useRef(false);

  const hoveredProject =
    projects.find((p) => p.id === hoveredId) ?? null;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    canHoverPreviewRef.current =
      window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    return () => {
      if (previewRafRef.current) {
        window.cancelAnimationFrame(previewRafRef.current);
        previewRafRef.current = 0;
      }
    };
  }, []);

  const ensurePreviewLoop = () => {
    if (!canHoverPreviewRef.current || previewRafRef.current) return;
    const tick = () => {
      previewRafRef.current = 0;
      const p = pointerRef.current;
      const el = previewRef.current;
      if (!el || !p.active) return;
      const dx = p.tx - p.cx;
      const dy = p.ty - p.cy;
      p.cx += dx * 0.16;
      p.cy += dy * 0.16;
      p.vx += (dx * 0.32 - p.vx) * 0.2;
      const rot = Math.max(-6, Math.min(6, p.vx * 0.26));
      el.style.transform = `translate3d(${p.cx.toFixed(1)}px, ${p.cy.toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg)`;
      if (Math.abs(dx) > 0.18 || Math.abs(dy) > 0.18 || Math.abs(p.vx) > 0.08) {
        previewRafRef.current = window.requestAnimationFrame(tick);
      }
    };
    previewRafRef.current = window.requestAnimationFrame(tick);
  };

  const handleRowPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!canHoverPreviewRef.current) return;
    const p = pointerRef.current;
    const cardW = 320;
    const cardH = 212;
    const nextX = Math.min(window.innerWidth - cardW - 24, Math.max(16, e.clientX + 28));
    const nextY = Math.min(window.innerHeight - cardH - 24, Math.max(76, e.clientY - cardH * 0.52));
    if (!p.active) {
      p.cx = nextX;
      p.cy = nextY;
      p.vx = 0;
    }
    p.tx = nextX;
    p.ty = nextY;
    p.active = true;
    ensurePreviewLoop();
  };

  return (
    <div
      className="v3-archive-fade relative"
      onPointerMove={handleRowPointerMove}
      onPointerLeave={() => {
        pointerRef.current.active = false;
        setHoveredId(null);
      }}
    >
      {/* Desktop Column Header */}
      <div className="hidden grid-cols-12 items-center gap-4 border-b border-[var(--v3-border)] pb-3 font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--v3-muted)] md:grid">
        <span className="col-span-1">No.</span>
        <span className="col-span-5">Project</span>
        <span className="col-span-2">Discipline</span>
        <span className="col-span-2">Stack</span>
        <span className="col-span-2 text-right">Year / Link</span>
      </div>

      {/* Editorial Ledger Rows */}
      <div className="v3-index-list">
        {projects.map((project) => {
          const [shortTitle, subtitle] = project.title.split('—').map((s) => s.trim());
          const liveHref = safeHref(project.liveUrl);
          const isHovered = hoveredId === project.id;
          const isDimmed = hoveredId !== null && !isHovered;

          return (
            <div
              key={project.id}
              onMouseEnter={(e) => {
                setCurtainEdge(e.currentTarget, e.clientY, true);
                if (hoveredId !== project.id) {
                  onTickSound();
                  onFluidKick?.(e.clientX, e.clientY, 0.32);
                }
                setHoveredId(project.id);
              }}
              onMouseLeave={(e) => setCurtainEdge(e.currentTarget, e.clientY, false)}
              className={`v3-curtain-row group relative border-b border-[var(--v3-border)] px-2 transition-opacity duration-200 ${
                isDimmed ? 'md:opacity-40' : 'opacity-100'
              }`}
            >
              <span className="v3-curtain-bg" aria-hidden="true" />
              <div className="relative z-10 grid grid-cols-12 items-center gap-3 py-5 sm:gap-4 sm:py-6">
                {/* Main Interactive Row Trigger */}
                <button
                  type="button"
                  onClick={() => onInspectProject(project)}
                  data-v3-cursor="view"
                  data-v3-cursor-label={`VIEW ${project.index}`}
                  className="col-span-9 grid grid-cols-9 items-center gap-3 text-left transition-transform duration-200 active:scale-[0.99] md:col-span-10 md:grid-cols-10 md:gap-4"
                >
                  <span className="col-span-2 font-mono text-xs font-semibold text-[#1A4BFF] tabular-nums md:col-span-1">
                    <DecodeMonoText text={project.index} active={isHovered} />
                  </span>

                  <div className="col-span-7 min-w-0 md:col-span-5">
                    <div className="flex items-center gap-2">
                      <h3 className="truncate text-xl font-semibold tracking-[-0.035em] text-[var(--v3-ink)] transition-[color,transform] duration-200 group-hover:translate-x-1.5 group-hover:text-[#1A4BFF] sm:text-2xl lg:text-[28px]">
                        {shortTitle}
                      </h3>
                      {project.walkthroughUrl && (
                        <Film
                          className="h-3.5 w-3.5 shrink-0 text-[#FF4D1C] opacity-80"
                          aria-label="Includes walkthrough video"
                        />
                      )}
                    </div>
                    {subtitle && (
                      <p className="mt-0.5 truncate text-xs text-[var(--v3-muted)] sm:text-[13px]">
                        {subtitle}
                      </p>
                    )}
                    <p className="mt-1.5 truncate font-mono text-[10px] tracking-[0.06em] text-[var(--v3-muted)] md:hidden">
                      {project.category} · {project.stack.slice(0, 2).join(' · ')}
                    </p>
                  </div>

                  <span className="hidden font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--v3-muted)] md:col-span-2 md:block">
                    {project.category}
                  </span>

                  <span className="hidden truncate font-mono text-[11px] text-[var(--v3-muted)] md:col-span-2 md:block">
                    {project.stack.slice(0, 2).join(' · ')}
                  </span>
                </button>

                {/* Right Column: Mobile Crisp Thumbnail / Desktop Year + Action */}
                <div className="col-span-3 flex items-center justify-end gap-2.5 md:col-span-2">
                  {project.imageUrl && (
                    <button
                      type="button"
                      aria-label={`Inspect ${shortTitle}`}
                      onClick={() => onInspectProject(project)}
                      className="h-12 w-[72px] shrink-0 overflow-hidden rounded-md border border-[var(--v3-border)] md:hidden"
                    >
                      <img
                        src={project.imageUrl}
                        alt=""
                        loading="lazy"
                        className="h-full w-full object-cover object-top"
                      />
                    </button>
                  )}

                  <div className="hidden items-center justify-end gap-3 md:flex">
                    <span className="font-mono text-xs text-[var(--v3-muted)] tabular-nums">
                      {project.year}
                    </span>
                    {liveHref ? (
                      <a
                        href={liveHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={onTickSound}
                        data-v3-cursor="link"
                        aria-label={`Open ${shortTitle} live site`}
                        title="Open Live Site"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--v3-border)] text-[var(--v3-ink)] transition-colors hover:border-[#1A4BFF] hover:bg-[#1A4BFF] hover:text-white"
                      >
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onInspectProject(project)}
                        aria-label={`Inspect ${shortTitle} case study`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-transparent text-[var(--v3-muted)] transition-colors group-hover:border-[var(--v3-border)] group-hover:text-[var(--v3-ink)]"
                      >
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop Floating Spring-Velocity Preview Plate */}
      <div
        ref={previewRef}
        aria-hidden="true"
        className={`pointer-events-none fixed top-0 left-0 z-30 hidden w-[320px] overflow-hidden rounded-xl border border-black/15 bg-[#0B0B0E] shadow-[0_24px_60px_rgba(9,9,12,0.28)] transition-opacity duration-200 will-change-transform md:block ${
          hoveredProject?.imageUrl ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {hoveredProject?.imageUrl && (
          <>
            <div className="aspect-[16/10] w-full overflow-hidden bg-[#0B0B0E]">
              <img
                src={hoveredProject.imageUrl}
                alt=""
                className="h-full w-full object-cover object-top"
              />
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-white/10 bg-[#0B0B0E] px-3.5 py-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#F4F2ED]">
              <span className="truncate">
                <span className="mr-1.5 text-[#1A4BFF] tabular-nums">{hoveredProject.index}</span>
                {hoveredProject.title.split('—')[0].trim()}
              </span>
              <span className="shrink-0 text-white/60 tabular-nums">
                {hoveredProject.gallery ? `${hoveredProject.gallery.length} frames` : hoveredProject.year}
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
