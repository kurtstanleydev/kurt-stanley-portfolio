import { ArrowUpRight, Plus } from 'lucide-react';
import type {
  ExperienceItem,
  ServiceItem,
  SkillGroup,
} from '../../data/portfolio';

export type PracticeDimension = 'capabilities' | 'trajectory' | 'stack';

export interface LabPracticeMobileProps {
  dimension: PracticeDimension;
  activeDimIndex: number;
  dimensions: ReadonlyArray<{ id: PracticeDimension; label: string }>;
  services: ServiceItem[];
  experience: ExperienceItem[];
  skills: SkillGroup[];
  openService: string;
  highlightedSkill: string | null;
  onSwitchDimension: (dim: PracticeDimension) => void;
  onToggleService: (idx: string) => void;
  onSelectSkill: (skill: string) => void;
  onTickSound?: () => void;
}

export function LabPracticeMobile({
  dimension,
  activeDimIndex,
  dimensions,
  services,
  experience,
  skills,
  openService,
  highlightedSkill,
  onSwitchDimension,
  onToggleService,
  onSelectSkill,
  onTickSound,
}: LabPracticeMobileProps) {
  return (
    <div className="relative mx-auto max-w-[680px] pt-7 sm:pt-10 lg:hidden">
      <span
        data-lab-hairline
        aria-hidden="true"
        className="lab-hairline-draw absolute top-0 right-0 left-0 h-px bg-white/[0.12]"
      />

      <p className="mb-2.5 font-mono text-[10px] uppercase tracking-[0.2em] text-[#8A8882] sm:text-[11px]">
        <span className="text-[#FF4D1C]">02</span> — Studio Dossier
      </p>
      <h2 data-lab-reveal className="lab-text-mask">
        <span className="lab-scroll-reveal block text-[clamp(2rem,8.2vw,3.15rem)] leading-[1.04] font-semibold tracking-[-0.045em] text-[#F4F2ED]">
          Systems rigor beneath tactile interfaces.
        </span>
      </h2>

      <div
        role="tablist"
        aria-label="Practice dimensions"
        className="relative mt-6 grid grid-cols-3 border-b border-white/[0.12]"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-0 h-[2px] w-1/3 bg-[#FF4D1C] transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] will-change-transform"
          style={{ transform: `translate3d(${Math.max(0, activeDimIndex) * 100}%, 0, 0)` }}
        />
        {dimensions.map((tab) => {
          const active = dimension === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onSwitchDimension(tab.id)}
              className={`min-h-[44px] px-1 font-mono text-[10px] uppercase tracking-[0.12em] transition-[color,transform] duration-150 active:scale-[0.97] sm:text-[11px] sm:tracking-[0.16em] ${
                active ? 'font-semibold text-[#F4F2ED]' : 'text-[#8A8882]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div
        key={dimension}
        className="lab-tab-panel -mx-5 border-b border-white/[0.1] bg-[#070709]/56 px-5 py-2 backdrop-blur-md sm:mx-0 sm:mt-4 sm:rounded-xl sm:border sm:px-6 sm:py-3"
      >
        {dimension === 'capabilities' && (
          <div className="divide-y divide-white/[0.09]">
            {services.map((service) => {
              const isOpen = openService === service.index;
              return (
                <div key={service.index}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => {
                      onTickSound?.();
                      onToggleService(service.index);
                    }}
                    className="flex w-full items-center justify-between gap-3 py-3.5 text-left sm:py-4"
                  >
                    <div className="flex items-baseline gap-3">
                      <span className="font-mono text-[11px] text-[#FF4D1C] tabular-nums">
                        {service.index}
                      </span>
                      <span className="text-base font-medium tracking-[-0.02em] text-[#F4F2ED]">
                        {service.title}
                      </span>
                    </div>
                    <Plus
                      className={`h-4 w-4 shrink-0 text-[#8A8882] transition-transform duration-300 ${
                        isOpen ? 'rotate-45 text-[#FF4D1C]' : 'rotate-0'
                      }`}
                      aria-hidden="true"
                    />
                  </button>

                  <div
                    className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                      isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                    }`}
                  >
                    <div className="overflow-hidden">
                      <div className="pb-4">
                        <p className="text-xs leading-relaxed text-[#B5B1A9]">
                          {service.description}
                        </p>
                        <div className="mt-3 space-y-1.5">
                          {service.deliverables.map((deliv) => (
                            <div key={deliv} className="flex items-start gap-2 text-xs text-[#9E9B94]">
                              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#FF4D1C]" />
                              <span>{deliv}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {dimension === 'trajectory' && (
          <div className="divide-y divide-white/[0.09]">
            {experience.map((item) => (
              <div key={`${item.period}-${item.organization}`} className="py-4 first:pt-1 last:pb-1">
                <div className="flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[#8A8882]">
                  <span className="tabular-nums text-[#FF4D1C]">{item.period}</span>
                  <span className="truncate">{item.location}</span>
                </div>
                <h3 className="mt-1 text-base font-medium tracking-[-0.015em] text-[#F4F2ED]">
                  {item.role}
                </h3>
                <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#9E9B94]">
                  {item.organization}
                </p>
                <p className="mt-2 text-xs leading-relaxed text-[#B5B1A9]">{item.summary}</p>
              </div>
            ))}
          </div>
        )}

        {dimension === 'stack' && (
          <div className="space-y-4 py-1">
            {skills.map((group) => (
              <div
                key={group.category}
                className="border-t border-white/[0.09] pt-3 first:border-t-0 first:pt-0"
              >
                <h3 className="mb-2.5 font-mono text-[10px] uppercase tracking-[0.16em] text-[#8A8882]">
                  {group.category}
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {group.items.map((skill) => {
                    const active = highlightedSkill === skill;
                    return (
                      <button
                        key={skill}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          onTickSound?.();
                          onSelectSkill(skill);
                        }}
                        className={`inline-flex min-h-[34px] items-center gap-1 rounded-full border px-3 py-1 font-mono text-[11px] transition-colors ${
                          active
                            ? 'border-[#FF4D1C] bg-[#FF4D1C] text-[#070709]'
                            : 'border-white/[0.11] bg-white/[0.03] text-[#D4D0C8]'
                        }`}
                      >
                        <span>{skill}</span>
                        <ArrowUpRight className="h-3 w-3 opacity-55" aria-hidden="true" />
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
