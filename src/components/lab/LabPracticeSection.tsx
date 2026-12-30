import { useState } from 'react';
import { ArrowUpRight, Plus } from 'lucide-react';
import type {
  ExperienceItem,
  ServiceItem,
  SkillGroup,
} from '../../data/portfolio';

export interface LabPracticeSectionProps {
  services: ServiceItem[];
  experience: ExperienceItem[];
  skills: SkillGroup[];
  highlightedSkill: string | null;
  onSelectSkill: (skill: string) => void;
  onTickSound?: () => void;
}

export function LabPracticeSection({
  services,
  experience,
  skills,
  highlightedSkill,
  onSelectSkill,
  onTickSound,
}: LabPracticeSectionProps) {
  const [openService, setOpenService] = useState<string>(services[0]?.index ?? '01');

  return (
    <section
      id="lab-practice"
      data-lab-chapter="practice"
      className="relative px-5 py-24 sm:px-10 sm:py-32 lg:px-14"
    >
      <div className="mx-auto max-w-[1440px]">
        {/* Asymmetric Editorial Statement + Capabilities Accordion */}
        <div className="relative grid grid-cols-1 gap-12 pt-14 lg:grid-cols-12 lg:gap-16">
          <span
            data-lab-hairline
            aria-hidden="true"
            className="lab-hairline-draw absolute top-0 right-0 left-0 h-px bg-white/[0.12]"
          />

          <div className="lg:col-span-5">
            <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.2em] text-[#8A8882]">
              <span className="text-[#FF4D1C]">02</span> — Practice & Capabilities
            </p>
            <h2 className="overflow-hidden">
              <span
                data-lab-reveal
                className="lab-scroll-reveal block text-[clamp(2rem,4.2vw,3.6rem)] leading-[1.02] font-semibold tracking-[-0.04em] text-[#F4F2ED]"
              >
                Systems rigor beneath tactile interfaces.
              </span>
            </h2>
            <p className="mt-6 max-w-[40ch] text-sm leading-[1.68] text-[#A09C94] sm:text-[15px]">
              From multi-tenant Laravel & PostgreSQL ERPs to native Rust browsers and
              WebGL spaces — engineered for reliability first, then sharpened down to
              every millisecond of motion.
            </p>
          </div>

          <div className="lg:col-span-7">
            <div className="border-b border-white/[0.11]">
              {services.map((service) => {
                const isOpen = openService === service.index;
                return (
                  <div
                    key={service.index}
                    className="border-t border-white/[0.11]"
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      data-lab-cursor={isOpen ? 'COLLAPSE' : 'EXPAND'}
                      data-lab-cursor-tone="light"
                      onClick={() => {
                        onTickSound?.();
                        setOpenService((prev) =>
                          prev === service.index ? '' : service.index
                        );
                      }}
                      className="group flex w-full items-center justify-between gap-4 py-6 text-left"
                    >
                      <div className="flex items-baseline gap-4">
                        <span className="font-mono text-xs text-[#FF4D1C] tabular-nums">
                          {service.index}
                        </span>
                        <span className="text-lg font-medium tracking-[-0.02em] text-[#F4F2ED] transition-colors group-hover:text-white sm:text-2xl">
                          {service.title}
                        </span>
                      </div>
                      <Plus
                        className={`h-4 w-4 shrink-0 text-[#8A8882] transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                          isOpen ? 'rotate-45 text-[#FF4D1C]' : 'rotate-0'
                        }`}
                        aria-hidden="true"
                      />
                    </button>

                    <div
                      className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                        isOpen
                          ? 'grid-rows-[1fr] opacity-100'
                          : 'grid-rows-[0fr] opacity-0'
                      }`}
                    >
                      <div className="overflow-hidden">
                        <div className="pb-7 pl-0 sm:pl-9">
                          <p className="max-w-[54ch] text-sm leading-relaxed text-[#B5B1A9]">
                            {service.description}
                          </p>
                          <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                            {service.deliverables.map((deliv) => (
                              <div
                                key={deliv}
                                className="flex items-start gap-2.5 text-xs leading-relaxed text-[#9E9B94]"
                              >
                                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#FF4D1C]" />
                                <span>{deliv}</span>
                              </div>
                            ))}
                          </div>
                          <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.14em] text-[#78756E] tabular-nums">
                            {service.timeline}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Trajectory Ledger & Clickable Stack Matrix */}
        <div className="relative mt-24 grid grid-cols-1 gap-14 pt-14 lg:grid-cols-12 lg:gap-16">
          <span
            data-lab-hairline
            aria-hidden="true"
            className="lab-hairline-draw absolute top-0 right-0 left-0 h-px bg-white/[0.12]"
          />

          <div className="lg:col-span-7">
            <p className="mb-6 font-mono text-[11px] uppercase tracking-[0.2em] text-[#8A8882]">
              <span className="text-[#FF4D1C]">03</span> — Trajectory
            </p>
            <div className="divide-y divide-white/[0.09] border-y border-white/[0.09]">
              {experience.map((item) => (
                <div
                  key={`${item.period}-${item.organization}`}
                  className="grid grid-cols-1 gap-2 py-6 sm:grid-cols-12 sm:gap-4"
                >
                  <div className="font-mono text-xs text-[#8A8882] tabular-nums sm:col-span-4">
                    {item.period}
                  </div>
                  <div className="sm:col-span-8">
                    <h3 className="text-base font-medium tracking-[-0.015em] text-[#F4F2ED]">
                      {item.role}
                    </h3>
                    <p className="mt-0.5 font-mono text-[11px] uppercase tracking-[0.12em] text-[#9E9B94]">
                      {item.organization} — {item.location}
                    </p>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#A8A49C]">
                      {item.summary}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="mb-6 flex items-baseline justify-between gap-4">
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#8A8882]">
                <span className="text-[#FF4D1C]">04</span> — Technical Matrix
              </p>
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#6E6B65]">
                Click to filter works
              </span>
            </div>

            <div className="space-y-6">
              {skills.map((group) => (
                <div
                  key={group.category}
                  className="border-t border-white/[0.09] pt-4"
                >
                  <h3 className="mb-3 font-mono text-[11px] uppercase tracking-[0.16em] text-[#8A8882]">
                    {group.category}
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {group.items.map((skill) => {
                      const active = highlightedSkill === skill;
                      return (
                        <button
                          key={skill}
                          type="button"
                          data-lab-cursor="FILTER"
                          data-lab-cursor-tone="light"
                          onClick={() => {
                            onTickSound?.();
                            onSelectSkill(skill);
                          }}
                          className={`group inline-flex items-center gap-1 rounded-full border px-3 py-1.5 font-mono text-[11px] transition-colors ${
                            active
                              ? 'border-[#FF4D1C] bg-[#FF4D1C] text-[#070709]'
                              : 'border-white/[0.11] bg-white/[0.02] text-[#D4D0C8] hover:border-white/30 hover:bg-white/[0.06]'
                          }`}
                        >
                          <span>{skill}</span>
                          <ArrowUpRight
                            className="h-3 w-3 opacity-45 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100"
                            aria-hidden="true"
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
