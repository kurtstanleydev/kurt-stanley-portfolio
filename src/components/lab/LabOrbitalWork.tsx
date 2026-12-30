import { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Code2,
  Layers,
  Orbit,
  X,
} from 'lucide-react';
import type { ProjectItem } from '../../data/portfolio';
import { safeHref } from '../../utils/url';
import { LabProjectLightbox } from './LabProjectLightbox';

interface LabOrbitalWorkProps {
  projects: ProjectItem[];
  highlightedSkill: string | null;
  onClearSkill: () => void;
  inspectedProject: ProjectItem | null;
  onInspectProject: (project: ProjectItem | null) => void;
}

interface DeskPos {
  x: number;
  y: number;
  rot: number;
  z: number;
}

function matchesSkill(project: ProjectItem, skill: string): boolean {
  const needle = skill.toLowerCase().split(/[/(]/)[0]?.trim() || '';
  if (!needle) return true;
  return (
    project.stack.some((s) => s.toLowerCase().includes(needle) || needle.includes(s.toLowerCase())) ||
    project.summary.toLowerCase().includes(needle)
  );
}

/**
 * Dual-mode interactive Work showcase:
 * 1) ORBITAL 3D: True 3D perspective carousel with continuous gentle drift, pointer drag + inertia,
 *    and real-time 3D cursor-tracked specular tilt on the active center card.
 * 2) SCATTER DESK: Freeform studio table where every project print can be grabbed, stacked, and tossed.
 */
export function LabOrbitalWork({
  projects,
  highlightedSkill,
  onClearSkill,
  inspectedProject,
  onInspectProject,
}: LabOrbitalWorkProps) {
  const [viewMode, setViewMode] = useState<'orbit' | 'desk'>('orbit');
  const [angle, setAngle] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [glare, setGlare] = useState({ rx: 0, ry: 0, gx: 50, gy: 50 });

  // Smooth orbital inertia engine
  const angleRef = useRef(0);
  const targetAngleRef = useRef(0);
  const dragOrbitRef = useRef<{ startX: number; startAngle: number; moved: boolean } | null>(null);
  const autoDriftPausedRef = useRef(false);

  const count = Math.max(1, projects.length);
  const stepDeg = 360 / count;

  useEffect(() => {
    if (viewMode !== 'orbit') return;
    let rafId = 0;
    const tick = () => {
      if (!dragOrbitRef.current && !autoDriftPausedRef.current) {
        targetAngleRef.current += 0.085;
      }
      const diff = targetAngleRef.current - angleRef.current;
      angleRef.current += diff * 0.1;
      setAngle(angleRef.current);

      const norm = (((-angleRef.current % 360) + 360) % 360) / stepDeg;
      setActiveIndex(Math.round(norm) % count);
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [viewMode, count, stepDeg]);

  const snapToIndex = (idx: number) => {
    const currentNorm = ((-targetAngleRef.current % 360) + 360) % 360;
    const desired = idx * stepDeg;
    let delta = desired - currentNorm;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    targetAngleRef.current -= delta;
  };

  // Freeform draggable desk coordinates for SCATTER DESK mode
  const [deskCoords, setDeskCoords] = useState<Record<string, DeskPos>>(() => {
    const map: Record<string, DeskPos> = {};
    projects.forEach((p, i) => {
      const col = i % 3;
      const row = Math.floor(i / 3);
      map[p.id] = {
        x: col * 310 + (row % 2 === 1 ? 90 : 12),
        y: row * 215 + (i % 2 === 0 ? 10 : 34),
        rot: ((i * 7) % 11) - 5,
        z: i + 1,
      };
    });
    return map;
  });
  const topZRef = useRef(projects.length + 2);
  const deskDragRef = useRef<{
    id: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const openInspector = (project: ProjectItem) => {
    onInspectProject(project);
  };

  const activeProject = projects[activeIndex] ?? projects[0];

  return (
    <section id="lab-work" className="relative py-16 sm:py-24">
      <div className="mx-auto max-w-[1380px] px-4 sm:px-8">
        {/* Section Header + Mode Switcher */}
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="font-mono text-xs uppercase tracking-[0.2em] text-[#3CFF9E]">
              01 // SPATIAL PROJECT STAGE
            </span>
            <h2 className="mt-2 font-sans text-[clamp(2.25rem,6vw,4.5rem)] font-semibold leading-[0.9] tracking-[-0.05em] text-[#F4F6FB]">
              Drag the 3D Orbit.
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {highlightedSkill && (
              <button
                type="button"
                onClick={onClearSkill}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#FF5C1A]/50 bg-[#FF5C1A]/20 px-3.5 py-1.5 font-mono text-xs text-[#FF5C1A]"
              >
                <span>FILTER: {highlightedSkill}</span>
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}

            <div className="lab-glass inline-flex rounded-full p-1">
              <button
                type="button"
                onClick={() => setViewMode('orbit')}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-mono text-xs transition-colors ${
                  viewMode === 'orbit'
                    ? 'bg-[#4D7CFF] text-white'
                    : 'text-[#D4DEF5]/70 hover:text-white'
                }`}
              >
                <Orbit className="h-3.5 w-3.5" aria-hidden="true" />
                <span>3D ORBIT</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('desk')}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-mono text-xs transition-colors ${
                  viewMode === 'desk'
                    ? 'bg-[#FF5C1A] text-white'
                    : 'text-[#D4DEF5]/70 hover:text-white'
                }`}
              >
                <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                <span>SCATTER DESK</span>
              </button>
            </div>
          </div>
        </div>

        {/* MODE 1: TRUE 3D PERSPECTIVE ORBITAL CAROUSEL */}
        {viewMode === 'orbit' && (
          <div>
            <div
              onPointerEnter={() => {
                autoDriftPausedRef.current = true;
              }}
              onPointerLeave={() => {
                autoDriftPausedRef.current = false;
                setGlare({ rx: 0, ry: 0, gx: 50, gy: 50 });
              }}
              onPointerDown={(e) => {
                dragOrbitRef.current = {
                  startX: e.clientX,
                  startAngle: targetAngleRef.current,
                  moved: false,
                };
              }}
              onPointerMove={(e) => {
                const drag = dragOrbitRef.current;
                if (drag) {
                  const dx = e.clientX - drag.startX;
                  if (Math.abs(dx) > 5) drag.moved = true;
                  targetAngleRef.current = drag.startAngle + dx * 0.28;
                  return;
                }
                const rect = e.currentTarget.getBoundingClientRect();
                const nx = (e.clientX - rect.left) / rect.width;
                const ny = (e.clientY - rect.top) / rect.height;
                setGlare({
                  rx: -(ny - 0.5) * 14,
                  ry: (nx - 0.5) * 16,
                  gx: nx * 100,
                  gy: ny * 100,
                });
              }}
              onPointerUp={() => {
                dragOrbitRef.current = null;
              }}
              onPointerCancel={() => {
                dragOrbitRef.current = null;
              }}
              className="lab-3d-stage relative mx-auto flex h-[380px] w-full cursor-grab items-center justify-center overflow-hidden select-none active:cursor-grabbing sm:h-[470px]"
            >
              {projects.map((project, idx) => {
                const thetaDeg = angle + idx * stepDeg;
                const rad = (thetaDeg * Math.PI) / 180;
                const radius = typeof window !== 'undefined' && window.innerWidth < 640 ? 225 : 440;
                const tx = Math.sin(rad) * radius;
                const tz = Math.cos(rad) * radius - radius;
                const depthNorm = (Math.cos(rad) + 1) * 0.5; // 1 = front, 0 = back
                const isFront = idx === activeIndex;
                const isMatch = !highlightedSkill || matchesSkill(project, highlightedSkill);
                const opacity = (0.18 + depthNorm * 0.82) * (isMatch ? 1 : 0.25);
                const scale = 0.68 + depthNorm * 0.34;
                const frontRx = isFront ? glare.rx : 0;
                const frontRy = isFront ? glare.ry : Math.sin(rad) * -28;

                return (
                  <div
                    key={project.id}
                    onClick={() => {
                      if (dragOrbitRef.current?.moved) return;
                      if (isFront) openInspector(project);
                      else snapToIndex(idx);
                    }}
                    style={{
                      transform: `translate3d(${tx.toFixed(1)}px, 0, ${tz.toFixed(1)}px) rotateX(${frontRx.toFixed(1)}deg) rotateY(${frontRy.toFixed(1)}deg) scale(${scale.toFixed(3)})`,
                      opacity: Number(opacity.toFixed(2)),
                      zIndex: Math.round(depthNorm * 50),
                    }}
                    className={`lab-3d-card lab-glass absolute w-[290px] cursor-pointer overflow-hidden rounded-2xl p-3 sm:w-[440px] sm:p-4 ${
                      isFront ? 'border-[#3CFF9E]/60' : 'border-white/10'
                    }`}
                  >
                    {/* Live mouse-tracked radial specular sheen on active front card */}
                    {isFront && (
                      <div
                        aria-hidden="true"
                        style={{
                          background: `radial-gradient(circle at ${glare.gx}% ${glare.gy}%, rgba(60,255,158,0.16), transparent 55%)`,
                        }}
                        className="pointer-events-none absolute inset-0 z-10"
                      />
                    )}

                    <div className="mb-2.5 flex items-center justify-between font-mono text-[11px]">
                      <span className="text-[#3CFF9E]">
                        {project.index} / 0{projects.length}
                      </span>
                      <span className="text-[#D4DEF5]/65">{project.category}</span>
                    </div>

                    <div className="aspect-[16/10] w-full overflow-hidden rounded-xl border border-white/10 bg-[#060811]">
                      {project.imageUrl && (
                        <img
                          src={project.imageUrl}
                          alt={project.title}
                          draggable={false}
                          className="h-full w-full object-cover"
                        />
                      )}
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2">
                      <h3 className="truncate text-sm font-medium text-[#F4F6FB] sm:text-base">
                        {project.title.split('—')[0]?.trim()}
                      </h3>
                      <span className="shrink-0 rounded-full border border-white/15 px-2 py-0.5 font-mono text-[10px] text-[#3CFF9E]">
                        {isFront ? 'INSPECT' : 'FOCUS'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Active Project Telemetry & Orbital Controls */}
            {activeProject && (
              <div className="lab-glass mx-auto mt-4 flex max-w-4xl flex-col gap-4 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#4D7CFF]">
                    LOCKED TARGET // {activeProject.index} · {activeProject.year}
                  </p>
                  <h3 className="mt-1 text-lg font-medium text-[#F4F6FB]">
                    {activeProject.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#D4DEF5]/70 sm:text-sm">
                    {activeProject.summary}
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => snapToIndex((activeIndex - 1 + count) % count)}
                    aria-label="Previous orbiting project"
                    className="lab-glass inline-flex h-10 w-10 items-center justify-center rounded-full hover:border-[#3CFF9E]"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => snapToIndex((activeIndex + 1) % count)}
                    aria-label="Next orbiting project"
                    className="lab-glass inline-flex h-10 w-10 items-center justify-center rounded-full hover:border-[#3CFF9E]"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openInspector(activeProject)}
                    className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#3CFF9E] px-4 font-mono text-xs font-semibold text-[#060811]"
                  >
                    <span>REEL ({activeProject.gallery?.length || 1})</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  {safeHref(activeProject.liveUrl, { httpsOrRootOnly: true }) && (
                    <a
                      href={safeHref(activeProject.liveUrl, { httpsOrRootOnly: true })}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="lab-glass inline-flex h-10 items-center gap-1.5 rounded-full px-4 font-mono text-xs text-[#F4F6FB] hover:border-[#FF5C1A] hover:text-[#FF5C1A]"
                    >
                      <span>LIVE</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                  {safeHref(activeProject.repoUrl, { httpsOrRootOnly: true }) && (
                    <a
                      href={safeHref(activeProject.repoUrl, { httpsOrRootOnly: true })}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="lab-glass inline-flex h-10 items-center gap-1.5 rounded-full px-3.5 font-mono text-xs text-[#D4DEF5]"
                    >
                      <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>CODE</span>
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* MODE 2: FREEFORM DRAGGABLE SCATTER DESK */}
        {viewMode === 'desk' && (
          <div className="lab-glass relative h-[680px] w-full overflow-hidden rounded-3xl p-4">
            <p className="pointer-events-none absolute top-4 left-5 z-0 font-mono text-xs uppercase tracking-[0.16em] text-[#D4DEF5]/45">
              // DRAG, STACK &amp; REARRANGE ANY BUILD PRINT · DOUBLE-CLICK TO INSPECT
            </p>
            {projects.map((project) => {
              const pos = deskCoords[project.id] ?? { x: 20, y: 40, rot: 0, z: 1 };
              return (
                <div
                  key={project.id}
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    topZRef.current += 1;
                    const nextZ = topZRef.current;
                    deskDragRef.current = {
                      id: project.id,
                      startX: e.clientX,
                      startY: e.clientY,
                      origX: pos.x,
                      origY: pos.y,
                    };
                    setDeskCoords((prev) => ({
                      ...prev,
                      [project.id]: { ...pos, z: nextZ },
                    }));
                  }}
                  onPointerMove={(e) => {
                    const drag = deskDragRef.current;
                    if (!drag || drag.id !== project.id) return;
                    const nx = drag.origX + (e.clientX - drag.startX);
                    const ny = drag.origY + (e.clientY - drag.startY);
                    setDeskCoords((prev) => ({
                      ...prev,
                      [project.id]: { ...prev[project.id], x: nx, y: ny },
                    }));
                  }}
                  onPointerUp={(e) => {
                    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                      e.currentTarget.releasePointerCapture(e.pointerId);
                    }
                    deskDragRef.current = null;
                  }}
                  onDoubleClick={() => openInspector(project)}
                  style={{
                    transform: `translate3d(${pos.x}px, ${pos.y}px, 0) rotate(${pos.rot}deg)`,
                    zIndex: pos.z,
                  }}
                  className="lab-glass absolute top-10 left-4 w-[240px] cursor-grab rounded-2xl p-2.5 select-none active:cursor-grabbing sm:w-[290px]"
                >
                  <div className="aspect-[16/10] overflow-hidden rounded-xl border border-white/10 bg-[#060811]">
                    {project.imageUrl && (
                      <img src={project.imageUrl} alt={project.title} draggable={false} className="h-full w-full object-cover" />
                    )}
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2 px-1">
                    <span className="truncate text-xs font-medium text-[#F4F6FB]">
                      {project.title.split('—')[0]?.trim()}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openInspector(project);
                      }}
                      className="rounded-full bg-[#3CFF9E]/20 px-2 py-0.5 font-mono text-[10px] text-[#3CFF9E]"
                    >
                      OPEN
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <LabProjectLightbox project={inspectedProject} onClose={() => onInspectProject(null)} />
    </section>
  );
}
