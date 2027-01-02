import { useRef, useState, type RefObject } from 'react';
import { ArrowUpRight, Filter } from 'lucide-react';
import type { ProjectItem, SkillGroup } from '../../data/portfolio';
import type { LabSceneInteraction } from './LabScene3D';
import {
  useOrbit3DSphere,
  type OrbitControlState,
  type SkillNode,
} from './labTechGraph';

export interface LabTechMatrixSectionProps {
  skills: SkillGroup[];
  nodes: SkillNode[];
  adjacency: Map<string, Set<string>>;
  activeNode: SkillNode | null;
  highlightedSkill: string | null;
  interactionRef: RefObject<LabSceneInteraction>;
  onSpin: (dx: number, dy?: number) => void;
  onActivateNode: (node: SkillNode) => void;
  onSelectSkill: (skill: string) => void;
  onInspectProject?: (project: ProjectItem) => void;
  onDomainChange?: (idx: number | null) => void;
  onTickSound?: () => void;
}

/**
 * 03 — Stack: True 3D Orbiting Fibonacci Sphere coupled 1:1 with the centered WebGL monolith.
 * Dragging anywhere in open space orbits BOTH the 20 3D-projected technologies and the
 * 3D obsidian core together; zero enclosing boxes, zero collisions, zero hover jitter.
 */
export function LabTechMatrixSection({
  skills,
  nodes,
  adjacency,
  activeNode,
  highlightedSkill,
  interactionRef,
  onSpin,
  onActivateNode,
  onSelectSkill,
  onInspectProject,
  onDomainChange,
  onTickSound,
}: LabTechMatrixSectionProps) {
  const [domainFilter, setDomainFilter] = useState<number | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const nodeElsRef = useRef<(HTMLButtonElement | null)[]>([]);
  const orbitRef = useRef<OrbitControlState>({
    rotY: 0.42,
    rotX: 0.14,
    velY: 0,
    velX: 0,
    hoveringNode: false,
    dragging: false,
  });
  const dragRef = useRef({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
  });

  useOrbit3DSphere({
    canvasRef,
    stageRef,
    nodeElsRef,
    orbitRef,
    nodes,
    adjacency,
    activeId: activeNode?.id ?? null,
    domainFilter,
  });

  const handleStageDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    orbitRef.current.dragging = true;
    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
    };
  };

  const handleStageMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d.active) return;
    const dx = e.clientX - d.lastX;
    const dy = e.clientY - d.lastY;
    if (Math.hypot(e.clientX - d.startX, e.clientY - d.startY) > 5) {
      d.moved = true;
      orbitRef.current.rotY += dx * 0.0065;
      orbitRef.current.rotX = Math.max(
        -0.52,
        Math.min(0.52, orbitRef.current.rotX + dy * 0.0045)
      );
      orbitRef.current.velY = dx * 0.06;
      orbitRef.current.velX = dy * 0.03;
      onSpin(dx * 0.04, dy * 0.022);
    }
    d.lastX = e.clientX;
    d.lastY = e.clientY;
  };

  const handleStageUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d.active) return;
    d.active = false;
    orbitRef.current.dragging = false;
    if (!d.moved) {
      const inter = interactionRef.current;
      if (inter) {
        const w = Math.max(1, window.innerWidth);
        const h = Math.max(1, window.innerHeight);
        inter.rippleNdcX = (e.clientX / w) * 2 - 1;
        inter.rippleNdcY = -(e.clientY / h) * 2 + 1;
        inter.rippleNonce += 1;
      }
      onTickSound?.();
    }
  };

  return (
    <div className="lab-tab-panel flex h-full flex-col justify-between">
      {/* Open Full-Width 3D Orbiting Sphere Stage around the centered WebGL monolith */}
      <div
        ref={stageRef}
        onPointerDown={handleStageDown}
        onPointerMove={handleStageMove}
        onPointerUp={handleStageUp}
        onPointerCancel={handleStageUp}
        className="relative min-h-0 flex-1 cursor-grab select-none active:cursor-grabbing"
      >
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 h-full w-full"
        />

        {nodes.map((node, i) => {
          const isSelected = activeNode?.id === node.id;
          const isHighlighted = highlightedSkill === node.label;
          return (
            <button
              key={node.id}
              ref={(el) => {
                nodeElsRef.current[i] = el;
              }}
              type="button"
              aria-pressed={isSelected || isHighlighted}
              onMouseEnter={() => {
                orbitRef.current.hoveringNode = true;
                if (activeNode?.id !== node.id) onActivateNode(node);
              }}
              onMouseLeave={() => {
                orbitRef.current.hoveringNode = false;
              }}
              onFocus={() => onActivateNode(node)}
              onClick={() => {
                onTickSound?.();
                onActivateNode(node);
                onSelectSkill(node.label);
              }}
              className={`absolute top-0 left-0 inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-[11px] font-medium whitespace-nowrap backdrop-blur-md transition-[background-color,border-color,color,box-shadow] duration-200 will-change-transform ${
                isSelected || isHighlighted
                  ? 'border-[#FF4D1C] bg-[#FF4D1C] text-[#070709] shadow-[0_0_24px_rgba(255,77,28,0.45)]'
                  : 'border-white/[0.14] bg-[#0B0B0F]/72 text-[#E4E0D8] hover:border-[#FF4D1C] hover:text-white'
              }`}
            >
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 rounded-full ${
                  isSelected || isHighlighted ? 'bg-[#070709]' : 'bg-[#FF4D1C]'
                }`}
              />
              <span>{node.label}</span>
            </button>
          );
        })}
      </div>

      {/* Sleek Single-Line Floating Bottom Dock (Domain Focus + Shipped Builds + Filter CTA) */}
      <div className="mx-auto mt-3 flex w-full max-w-[74rem] shrink-0 flex-wrap items-center justify-between gap-3 rounded-full border border-white/[0.12] bg-[#0B0B0F]/78 px-3 py-2 backdrop-blur-xl">
        <div
          role="group"
          aria-label="Highlight technical domain"
          className="inline-flex items-center gap-0.5"
        >
          <button
            type="button"
            aria-pressed={domainFilter === null}
            onClick={() => {
              onTickSound?.();
              setDomainFilter(null);
              onDomainChange?.(null);
            }}
            className={`min-h-[30px] rounded-full px-3 font-mono text-[10px] uppercase tracking-[0.14em] transition-colors ${
              domainFilter === null
                ? 'bg-[#F4F2ED] font-semibold text-[#070709]'
                : 'text-[#8E8B84] hover:text-[#F4F2ED]'
            }`}
          >
            All ({nodes.length})
          </button>
          {skills.map((group, idx) => {
            const active = domainFilter === idx;
            const shortName = group.category.split(/[,&]/)[0].trim();
            return (
              <button
                key={group.category}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  onTickSound?.();
                  const next = active ? null : idx;
                  setDomainFilter(next);
                  onDomainChange?.(next);
                }}
                className={`min-h-[30px] rounded-full px-3 font-mono text-[10px] uppercase tracking-[0.14em] transition-colors ${
                  active
                    ? 'bg-[#FF4D1C] font-semibold text-[#070709]'
                    : 'text-[#8E8B84] hover:text-[#F4F2ED]'
                }`}
              >
                {shortName}
              </button>
            );
          })}
        </div>

        <div className="flex min-w-0 items-center gap-2">
          {activeNode && activeNode.matchedProjects.length > 0 && (
            <div className="hidden items-center gap-1.5 xl:flex">
              <span className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-[#7E7B74]">
                Shipped:
              </span>
              {activeNode.matchedProjects.slice(0, 3).map((proj) => {
                const short = proj.title.split('—')[0].trim();
                return (
                  <button
                    key={proj.id}
                    type="button"
                    onClick={() => {
                      onTickSound?.();
                      if (onInspectProject) onInspectProject(proj);
                      else onSelectSkill(activeNode.label);
                    }}
                    className="inline-flex items-center gap-1 rounded-full border border-white/[0.1] bg-white/[0.04] px-2.5 py-1 font-mono text-[10px] text-[#E4E0D8] transition-colors hover:border-[#FF4D1C] hover:text-white"
                  >
                    <span className="max-w-[11ch] truncate">{short}</span>
                    <ArrowUpRight className="h-2.5 w-2.5 text-[#FF4D1C]" aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          )}

          {activeNode && (
            <button
              type="button"
              onClick={() => {
                onTickSound?.();
                onSelectSkill(activeNode.label);
              }}
              className="inline-flex min-h-[30px] shrink-0 items-center gap-1.5 rounded-full bg-[#F4F2ED] px-3.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#070709] transition-colors hover:bg-[#FF4D1C]"
            >
              <Filter className="h-3 w-3" aria-hidden="true" />
              <span>Filter: {activeNode.label}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
