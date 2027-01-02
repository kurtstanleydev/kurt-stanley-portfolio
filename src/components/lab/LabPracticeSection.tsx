import { useEffect, useMemo, useState, type RefObject } from 'react';
import type {
  ExperienceItem,
  ProjectItem,
  ServiceItem,
  SkillGroup,
} from '../../data/portfolio';
import type { LabSceneInteraction } from './LabScene3D';
import { DecodeMonoText } from './labKinetic';
import { LabTrajectorySection } from './LabTrajectorySection';
import { LabTechMatrixSection } from './LabTechMatrixSection';
import { LabSculptureChamber } from './LabSculptureChamber';
import { LabPracticeMobile, type PracticeDimension } from './LabPracticeMobile';
import { buildStackGraph, type SkillNode } from './labTechGraph';

export interface LabPracticeSectionProps {
  services: ServiceItem[];
  experience: ExperienceItem[];
  skills: SkillGroup[];
  projects: ProjectItem[];
  highlightedSkill: string | null;
  interactionRef: RefObject<LabSceneInteraction>;
  onSelectSkill: (skill: string) => void;
  onInspectProject?: (project: ProjectItem) => void;
  onTickSound?: () => void;
}

const DIMENSIONS: ReadonlyArray<{
  id: PracticeDimension;
  index: string;
  label: string;
  mode: 0 | 1 | 2;
}> = [
  { id: 'capabilities', index: '01', label: 'Capabilities', mode: 0 },
  { id: 'trajectory', index: '02', label: 'Trajectory', mode: 1 },
  { id: 'stack', index: '03', label: 'Stack', mode: 2 },
];

const DISCIPLINE_MOODS = ['#FF4D1C', '#38BDF8', '#F59E0B'];
const TRAJECTORY_MOODS = ['#FF4D1C', '#F59E0B', '#38BDF8', '#A855F7'];
const DOMAIN_MOODS = ['#FF4D1C', '#38BDF8', '#10B981', '#A855F7'];

export function LabPracticeSection({
  services,
  experience,
  skills,
  projects,
  highlightedSkill,
  interactionRef,
  onSelectSkill,
  onInspectProject,
  onTickSound,
}: LabPracticeSectionProps) {
  const [dimension, setDimension] = useState<PracticeDimension>('capabilities');
  const [openService, setOpenService] = useState<string>(services[0]?.index ?? '01');
  const [hoveredService, setHoveredService] = useState<string | null>(null);
  const [trajIdx, setTrajIdx] = useState(0);

  const { nodes, adjacency } = useMemo(
    () => buildStackGraph(skills, projects),
    [skills, projects]
  );

  const defaultNode = useMemo(() => {
    if (highlightedSkill) {
      const found = nodes.find((n) => n.label === highlightedSkill);
      if (found) return found;
    }
    return nodes.find((n) => n.matchedProjects.length >= 2) ?? nodes[0] ?? null;
  }, [nodes, highlightedSkill]);

  const [activeSkillId, setActiveSkillId] = useState<string | null>(defaultNode?.id ?? null);
  const activeSkillNode = useMemo(
    () => nodes.find((n) => n.id === activeSkillId) ?? defaultNode,
    [nodes, activeSkillId, defaultNode]
  );

  const activeDimIndex = DIMENSIONS.findIndex((d) => d.id === dimension);
  const activeDim = DIMENSIONS[Math.max(0, activeDimIndex)];
  const activeServiceIdx = Math.max(
    0,
    services.findIndex((s) => s.index === (hoveredService ?? openService))
  );
  const activeSpec = services[activeServiceIdx] ?? services[0];

  const activeMoodHex =
    dimension === 'capabilities'
      ? DISCIPLINE_MOODS[activeServiceIdx % DISCIPLINE_MOODS.length]
      : dimension === 'trajectory'
        ? TRAJECTORY_MOODS[trajIdx % TRAJECTORY_MOODS.length]
        : DOMAIN_MOODS[(activeSkillNode?.domainIndex ?? 0) % DOMAIN_MOODS.length];

  // Live-couple active dimension, focus tier/milestone/domain, and core hue to the centered 3D monolith
  useEffect(() => {
    const inter = interactionRef.current;
    if (!inter) return;
    inter.practiceMode = activeDim.mode;
    inter.practiceFocus =
      dimension === 'capabilities'
        ? activeServiceIdx
        : dimension === 'trajectory'
          ? trajIdx
          : activeSkillNode?.domainIndex ?? 0;
    inter.practiceMoodHex = activeMoodHex;
  }, [interactionRef, activeDim.mode, dimension, activeServiceIdx, trajIdx, activeSkillNode, activeMoodHex]);

  const spinSculpture = (dx: number, dy = 0) => {
    const inter = interactionRef.current;
    if (!inter) return;
    inter.spinImpulseX += dx;
    inter.spinImpulseY += dy;
  };

  const handleDimensionSwitch = (next: PracticeDimension) => {
    if (next === dimension) return;
    onTickSound?.();
    spinSculpture(0.85, 0.06);
    setDimension(next);
  };

  const handleTrajSelect = (nextIdx: number) => {
    const count = experience.length;
    if (count === 0) return;
    const clamped = ((nextIdx % count) + count) % count;
    if (clamped === trajIdx) return;
    const dir = clamped > trajIdx ? 1 : -1;
    onTickSound?.();
    spinSculpture(dir * 0.55, dir * 0.05);
    setTrajIdx(clamped);
  };

  const handleSkillActivate = (node: SkillNode) => {
    onTickSound?.();
    spinSculpture(node.sx > 0 ? 0.22 : -0.22, 0.02);
    setActiveSkillId(node.id);
  };

  return (
    <section
      id="lab-practice"
      data-lab-chapter="practice"
      className="relative px-5 pt-8 pb-24 sm:px-10 sm:pt-16 sm:pb-28 lg:flex lg:h-[100svh] lg:min-h-[680px] lg:flex-col lg:justify-between lg:px-14 lg:pt-20 lg:pb-8"
    >
      <div className="mx-auto flex w-full max-w-[96rem] flex-1 flex-col">
        <LabPracticeMobile
          dimension={dimension}
          activeDimIndex={activeDimIndex}
          dimensions={DIMENSIONS}
          services={services}
          experience={experience}
          skills={skills}
          openService={openService}
          highlightedSkill={highlightedSkill}
          onSwitchDimension={handleDimensionSwitch}
          onToggleService={(idx) =>
            setOpenService((prev) => (prev === idx ? '' : idx))
          }
          onSelectSkill={onSelectSkill}
          onTickSound={onTickSound}
        />

        {/* DESKTOP IGLOO / ACTIVE-THEORY CENTERED 3D SPATIAL STAGE */}
        <div className="hidden flex-1 flex-col lg:flex">
          {/* Clean Top Horizon Bar (generous open space above centered 3D monolith — zero collision) */}
          <div className="relative flex shrink-0 items-center justify-between gap-6 border-t border-white/[0.11] pt-5 pb-3">
            <div className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.2em] text-[#8A8882]">
              <span className="text-[#FF4D1C]">02</span>
              <span className="text-white/20">/</span>
              <DecodeMonoText text="Studio Practice" />
            </div>

            <div
              role="tablist"
              aria-label="Studio practice modes"
              className="inline-flex items-center gap-1 rounded-full border border-white/[0.13] bg-[#0B0B0F]/82 p-1 backdrop-blur-xl"
            >
              {DIMENSIONS.map((tab) => {
                const active = dimension === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleDimensionSwitch(tab.id)}
                    className={`inline-flex min-h-[34px] items-center gap-2 rounded-full px-4 font-mono text-[10px] uppercase tracking-[0.16em] transition-colors ${
                      active
                        ? 'bg-[#FF4D1C] font-semibold text-[#070709]'
                        : 'text-[#9E9B94] hover:text-[#F4F2ED]'
                    }`}
                  >
                    <span className={active ? 'opacity-80' : 'text-[#FF4D1C]'}>{tab.index}</span>
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#7E7B74]">
              Drag 3D · Click to Pulse
            </span>
          </div>

          {/* Open Spatial Arena — Zero Accordion Cards, Zero Box Collisions */}
          <div className="relative min-h-0 flex-1 py-2">
            {dimension === 'capabilities' && activeSpec && (
              <div className="lab-tab-panel grid h-full grid-cols-12 items-center gap-6">
                {/* Left 4 Cols — Bare Architectural Discipline Selector */}
                <div className="col-span-4">
                  <p className="mb-5 font-mono text-[10px] uppercase tracking-[0.2em] text-[#7E7B74]">
                    Select Stratum
                  </p>
                  <div className="divide-y divide-white/[0.1] border-y border-white/[0.1]">
                    {services.map((service, sIdx) => {
                      const isActive = activeSpec.index === service.index;
                      return (
                        <button
                          key={service.index}
                          type="button"
                          aria-pressed={isActive}
                          onMouseEnter={() => {
                            if (openService !== service.index) {
                              onTickSound?.();
                              spinSculpture(sIdx % 2 === 0 ? 0.36 : -0.36, 0.04);
                            }
                            setHoveredService(service.index);
                            setOpenService(service.index);
                          }}
                          onMouseLeave={() => setHoveredService(null)}
                          onClick={() => {
                            onTickSound?.();
                            spinSculpture(0.45, 0.04);
                            setOpenService(service.index);
                          }}
                          className="group relative flex w-full items-baseline gap-4 py-5 text-left transition-colors focus-visible:outline-none"
                        >
                          <span
                            aria-hidden="true"
                            className={`absolute top-5 bottom-5 -left-3 w-[2px] rounded-full transition-opacity duration-200 ${
                              isActive ? 'opacity-100' : 'opacity-0'
                            }`}
                            style={{ backgroundColor: activeMoodHex }}
                          />
                          <span
                            className={`font-mono text-xs tabular-nums transition-colors ${
                              isActive ? 'text-[#FF4D1C]' : 'text-[#7E7B74]'
                            }`}
                          >
                            {service.index}
                          </span>
                          <span
                            className={`text-[clamp(1.25rem,1.9vw,1.75rem)] leading-[1.15] font-semibold tracking-[-0.03em] transition-[color,transform] duration-250 ${
                              isActive
                                ? 'translate-x-1 text-[#F4F2ED]'
                                : 'text-[#7E7B74] group-hover:text-[#D4D0C8]'
                            }`}
                          >
                            {service.title}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Center 4 Cols — 100% Open Unobstructed 3D Cantilevered Monolith */}
                <LabSculptureChamber
                  interactionRef={interactionRef}
                  onSpin={spinSculpture}
                  onTickSound={onTickSound}
                  className="col-span-4 h-full"
                />

                {/* Right 4 Cols — Content-Fitted Editorial Spec Readout (zero empty dark voids!) */}
                <div key={activeSpec.index} className="lab-tab-panel col-span-4">
                  <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.2em] text-[#7E7B74]">
                    <span>Scope &amp; Deliverables</span>
                    <span className="tabular-nums" style={{ color: activeMoodHex }}>
                      Tier {activeSpec.index} / {String(services.length).padStart(2, '0')}
                    </span>
                  </div>

                  <p className="mt-4 max-w-[40ch] text-[14.5px] leading-[1.68] text-[#D0CCC4]">
                    {activeSpec.description}
                  </p>

                  <div className="mt-6 divide-y divide-white/[0.09] border-y border-white/[0.1]">
                    {activeSpec.deliverables.map((deliv, dIdx) => (
                      <div
                        key={deliv}
                        className="flex items-start gap-3.5 py-3 text-[13px] leading-relaxed text-[#E4E0D8]"
                      >
                        <span className="mt-0.5 shrink-0 font-mono text-[10px] text-[#FF4D1C] tabular-nums">
                          {String(dIdx + 1).padStart(2, '0')}
                        </span>
                        <span>{deliv}</span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 flex items-center justify-between font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#8A8882] tabular-nums">
                    <span>Typical Cadence</span>
                    <span className="text-[#F4F2ED]">{activeSpec.timeline}</span>
                  </div>
                </div>
              </div>
            )}

            {dimension === 'trajectory' && (
              <LabTrajectorySection
                experience={experience}
                activeIdx={trajIdx}
                interactionRef={interactionRef}
                onSelectIndex={handleTrajSelect}
                onSpin={spinSculpture}
                onTickSound={onTickSound}
              />
            )}

            {dimension === 'stack' && (
              <LabTechMatrixSection
                skills={skills}
                nodes={nodes}
                adjacency={adjacency}
                activeNode={activeSkillNode}
                highlightedSkill={highlightedSkill}
                interactionRef={interactionRef}
                onSpin={spinSculpture}
                onActivateNode={handleSkillActivate}
                onSelectSkill={onSelectSkill}
                onInspectProject={onInspectProject}
                onDomainChange={(idx) => {
                  spinSculpture(idx === null ? 0.5 : idx % 2 === 0 ? 0.35 : -0.35, 0.04);
                }}
                onTickSound={onTickSound}
              />
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
