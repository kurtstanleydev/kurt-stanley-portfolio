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

type MobilePracticeTab = 'capabilities' | 'trajectory' | 'stack';

const MOBILE_TABS: ReadonlyArray<{ id: MobilePracticeTab; label: string }> = [
  { id: 'capabilities', label: 'Capabilities' },
  { id: 'trajectory', label: 'Trajectory' },
  { id: 'stack', label: 'Stack' },
];

export function LabPracticeSection({
  services,
  experience,
  skills,
  highlightedSkill,
  onSelectSkill,
  onTickSound,
}: LabPracticeSectionProps) {
  const [openService, setOpenService] = useState<string>(services[0]?.index ?? '01');
  const [mobileTab, setMobileTab] = useState<MobilePracticeTab>('capabilities');
  const mobileTabIndex = MOBILE_TABS.findIndex((t) => t.id === mobileTab);

  return (
    <section
      id="lab-practice"
      data-lab-chapter="practice"
      className="relative px-5 pt-8 pb-28 sm:px-10 sm:pt-20 sm:pb-32 lg:px-14 lg:py-32"
    >
      <div className="mx-auto max-w-[1440px]">
        {/* MOBILE & PORTRAIT TABLET SWISS EDITORIAL LEDGER (borderless over live 3D halo) */}
        <div className="relative mx-auto max-w-[680px] pt-7 sm:pt-10 lg:hidden">
          <span
            data-lab-hairline
            aria-hidden="true"
            className="lab-hairline-draw absolute top-0 right-0 left-0 h-px bg-white/[0.12]"
          />

          <p className="mb-2.5 font-mono text-[10px] uppercase tracking-[0.2em] text-[#8A8882] sm:text-[11px]">
            <span className="text-[#FF4D1C]">02</span> — Practice
          </p>
          <h2 data-lab-reveal className="lab-text-mask">
            <span className="lab-scroll-reveal block text-[clamp(2rem,8.2vw,3.15rem)] leading-[1.04] font-semibold tracking-[-0.045em] text-[#F4F2ED]">
              Systems rigor beneath tactile interfaces.
            </span>
          </h2>

          {/* Connected Underline Tab Bar with Fluid Sliding Vermilion Rule */}
          <div
            role="tablist"
            aria-label="Practice dimensions"
            className="relative mt-6 grid grid-cols-3 border-b border-white/[0.12]"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 left-0 h-[2px] w-1/3 bg-[#FF4D1C] transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] will-change-transform"
              style={{ transform: `translate3d(${Math.max(0, mobileTabIndex) * 100}%, 0, 0)` }}
            />
            {MOBILE_TABS.map((tab) => {
              const active = mobileTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    if (mobileTab !== tab.id) onTickSound?.();
                    setMobileTab(tab.id);
                  }}
                  className={`min-h-[44px] px-1 font-mono text-[10px] uppercase tracking-[0.12em] transition-[color,transform] duration-150 active:scale-[0.97] sm:text-[11px] sm:tracking-[0.16em] ${
                    active ? 'font-semibold text-[#F4F2ED]' : 'text-[#8A8882]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Open Architectural Ledger Floating Over 3D Wireframe Halo */}
          <div
            key={mobileTab}
            className="lab-tab-panel -mx-5 border-b border-white/[0.1] bg-[#070709]/56 px-5 py-2 backdrop-blur-md sm:mx-0 sm:mt-4 sm:rounded-xl sm:border sm:px-6 sm:py-3"
          >
            {mobileTab === 'capabilities' && (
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
                          setOpenService((prev) =>
                            prev === service.index ? '' : service.index
                          );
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
                          isOpen
                            ? 'grid-rows-[1fr] opacity-100'
                            : 'grid-rows-[0fr] opacity-0'
                        }`}
                      >
                        <div className="overflow-hidden">
                          <div className="pb-4">
                            <p className="text-xs leading-relaxed text-[#B5B1A9]">
                              {service.description}
                            </p>
                            <div className="mt-3 space-y-1.5">
                              {service.deliverables.map((deliv) => (
                                <div
                                  key={deliv}
                                  className="flex items-start gap-2 text-xs text-[#9E9B94]"
                                >
                                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#FF4D1C]" />
                                  <span>{deliv}</span>
                                </div>
                              ))}
                            </div>
                            <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.14em] text-[#78756E] tabular-nums">
                              {service.timeline}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {mobileTab === 'trajectory' && (
              <div className="divide-y divide-white/[0.09]">
                {experience.map((item) => (
                  <div
                    key={`${item.period}-${item.organization}`}
                    className="py-4 first:pt-1 last:pb-1"
                  >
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
                    <p className="mt-2 text-xs leading-relaxed text-[#B5B1A9]">
                      {item.summary}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {mobileTab === 'stack' && (
              <div className="space-y-4 py-1">
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#78756E]">
                  Tap any technology to filter the work deck
                </p>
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
                            className={`inline-flex min-h-[34px] items-center gap-1 rounded-full border px-3 py-1 font-mono text-[11px] transition-[color,background-color,border-color,transform] duration-150 active:scale-[0.96] ${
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

        {/* DESKTOP ASYMMETRIC 12-COLUMN SPREADS (100% preserved) */}
        <div className="hidden lg:block">
          <div className="relative grid grid-cols-12 gap-12 pt-14 lg:gap-16">
            <span
              data-lab-hairline
              aria-hidden="true"
              className="lab-hairline-draw absolute top-0 right-0 left-0 h-px bg-white/[0.12]"
            />

            <div className="col-span-5">
              <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.2em] text-[#8A8882]">
                <span className="text-[#FF4D1C]">02</span> — Practice & Capabilities
              </p>
              <h2 data-lab-reveal className="lab-text-mask">
                <span className="lab-scroll-reveal block text-[clamp(2rem,4.2vw,3.6rem)] leading-[1.06] font-semibold tracking-[-0.04em] text-[#F4F2ED]">
                  Systems rigor beneath tactile interfaces.
                </span>
              </h2>
              <p className="mt-6 max-w-[40ch] text-[15px] leading-[1.68] text-[#A09C94]">
                From multi-tenant Laravel & PostgreSQL ERPs to native Rust browsers and
                WebGL spaces — engineered for reliability first, then sharpened down to
                every millisecond of motion.
              </p>
            </div>

            <div className="col-span-7">
              <div className="border-b border-white/[0.11]">
                {services.map((service) => {
                  const isOpen = openService === service.index;
                  return (
                    <div key={service.index} className="border-t border-white/[0.11]">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => {
                          onTickSound?.();
                          setOpenService((prev) =>
                            prev === service.index ? '' : service.index
                          );
                        }}
                        className="group flex w-full items-center justify-between gap-4 py-6 text-left transition-opacity duration-150 active:opacity-80"
                      >
                        <div className="flex items-baseline gap-4">
                          <span className="font-mono text-xs text-[#FF4D1C] tabular-nums">
                            {service.index}
                          </span>
                          <span className="text-2xl font-medium tracking-[-0.02em] text-[#F4F2ED] transition-colors group-hover:text-white">
                            {service.title}
                          </span>
                        </div>
                        <Plus
                          className={`h-4 w-4 shrink-0 text-[#8A8882] transition-[transform,color] duration-250 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:text-[#F4F2ED] ${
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
                          <div className="pb-7 pl-9">
                            <p className="max-w-[54ch] text-sm leading-relaxed text-[#B5B1A9]">
                              {service.description}
                            </p>
                            <div className="mt-5 grid grid-cols-2 gap-2">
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

          <div className="relative mt-24 grid grid-cols-12 gap-14 pt-14 lg:gap-16">
            <span
              data-lab-hairline
              aria-hidden="true"
              className="lab-hairline-draw absolute top-0 right-0 left-0 h-px bg-white/[0.12]"
            />

            <div className="col-span-7">
              <p className="mb-6 font-mono text-[11px] uppercase tracking-[0.2em] text-[#8A8882]">
                <span className="text-[#FF4D1C]">03</span> — Trajectory
              </p>
              <div className="divide-y divide-white/[0.09] border-y border-white/[0.09]">
                {experience.map((item) => (
                  <div
                    key={`${item.period}-${item.organization}`}
                    className="grid grid-cols-12 gap-4 py-6"
                  >
                    <div className="col-span-4 font-mono text-xs text-[#8A8882] tabular-nums">
                      {item.period}
                    </div>
                    <div className="col-span-8">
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

            <div className="col-span-5">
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
                            aria-pressed={active}
                            onClick={() => {
                              onTickSound?.();
                              onSelectSkill(skill);
                            }}
                            className={`group inline-flex items-center gap-1 rounded-full border px-3 py-1.5 font-mono text-[11px] transition-[color,background-color,border-color,transform] duration-150 active:scale-[0.96] ${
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
      </div>
    </section>
  );
}
