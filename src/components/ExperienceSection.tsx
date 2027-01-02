import { lazy, Suspense, useMemo, useState } from 'react';
import { ArrowDownToLine, FileText, Plus } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import type { ExperienceItem } from '../data/portfolio';
import { useReveal } from '../hooks/useReveal';
import { isExternalHttpUrl, safeHref } from '../utils/url';
import { SkillsSection } from './experience/SkillsSection';
import { useTimelineSpine } from './experience/useTimelineSpine';

const LazyGitHubContributions = lazy(() =>
  import('./experience/GitHubContributions').then((m) => ({
    default: m.GitHubContributions,
  }))
);

interface ExperienceSectionProps {
  onAskSkill?: (skill: string) => void;
  onOpenResume?: () => void;
}

const EDUCATION_REGEX =
  /\b(b\.s\.|b\.a\.|m\.s\.|bachelor|master|university|college|school|high school|senior high|junior high|degree)\b/i;

function isEducationEntry(item: { role: string; organization: string }) {
  return (
    EDUCATION_REGEX.test(item.role) || EDUCATION_REGEX.test(item.organization)
  );
}

function getExperienceKey(
  item: Pick<ExperienceItem, 'role' | 'organization' | 'period'>
) {
  return `${item.role}-${item.organization}-${item.period}`;
}

export function ExperienceSection({
  onAskSkill,
  onOpenResume,
}: ExperienceSectionProps) {
  const { data: portfolio } = usePortfolio();
  const { ref: revealRef, isVisible } = useReveal<HTMLDivElement>();
  const resumeHref = safeHref(portfolio.profile.resumeUrl, {
    httpsOrRootOnly: true,
  });
  const isExternalResume = isExternalHttpUrl(resumeHref);

  const entries = useMemo(
    () =>
      portfolio.experience.map((item, idx) => ({
        item,
        kind: isEducationEntry(item) ? 'Education' : 'Work',
        isPresent: /present/i.test(item.period),
        stateKey: `exp-${getExperienceKey(item)}-${idx}`,
      })),
    [portfolio.experience]
  );

  const [expandedKeys, setExpandedKeys] = useState<Record<string, boolean>>(() =>
    entries[0] ? { [entries[0].stateKey]: true } : {}
  );

  const { containerRef, fillRef, setNodeRef } = useTimelineSpine(entries.length);

  const toggleEntry = (key: string) => {
    setExpandedKeys((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  return (
    <section
      id="experience"
      className="section-deferred [--section-intrinsic-h:1080px] relative overflow-x-clip bg-[#FCFCFB] py-12 dark:bg-[#09090B] sm:py-20"
    >
      <span
        aria-hidden="true"
        className="scroll-divider-draw pointer-events-none absolute top-0 right-0 left-0 h-px bg-zinc-950/[0.08] dark:bg-white/[0.09]"
      />
      <div className="mx-auto max-w-5xl px-5 sm:px-6 xl:max-w-6xl xl:px-8 2xl:max-w-[1320px] 3xl:max-w-[1400px]">
        <div ref={revealRef}>
        <div
          className={`reveal flex items-center justify-between gap-3 pb-6 sm:items-end sm:gap-6 sm:pb-8 ${
            isVisible ? 'reveal-visible' : ''
          }`}
        >
          <h2 className="reveal-heading text-2xl font-medium tracking-[-0.025em] text-zinc-950 dark:text-zinc-50 sm:text-3xl">
            Experience
          </h2>

          {resumeHref &&
            (!isExternalResume && onOpenResume ? (
              <button
                type="button"
                onClick={onOpenResume}
                aria-label="Preview or download Resume PDF"
                className="inline-flex min-h-[38px] shrink-0 items-center gap-2 rounded-md bg-zinc-950 px-3.5 py-2 text-xs font-medium text-white transition-[color,background-color,box-shadow,transform] duration-150 ease-out hover:bg-zinc-800 active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white sm:min-h-[44px] sm:px-4"
              >
                <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Resume PDF</span>
              </button>
            ) : (
              <a
                href={resumeHref}
                download={!isExternalResume ? portfolio.profile.resumeFileName : undefined}
                target={isExternalResume ? '_blank' : undefined}
                rel={isExternalResume ? 'noopener noreferrer' : undefined}
                aria-label="Download Resume PDF"
                className="inline-flex min-h-[38px] shrink-0 items-center gap-2 rounded-md bg-zinc-950 px-3.5 py-2 text-xs font-medium text-white transition-[color,background-color,box-shadow,transform] duration-150 ease-out hover:bg-zinc-800 active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white sm:min-h-[44px] sm:px-4"
              >
                <ArrowDownToLine className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Resume PDF</span>
              </a>
            ))}
        </div>

        <div ref={containerRef} className="relative pl-7 sm:pl-10">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-6 bottom-6 left-[7px] w-px bg-zinc-950/[0.1] dark:bg-white/[0.12] sm:left-[9px]"
          />
          <span
            ref={fillRef}
            aria-hidden="true"
            className="pointer-events-none absolute top-6 bottom-6 left-[6.75px] w-[1.5px] origin-top bg-zinc-950 will-change-transform motion-reduce:transform-none dark:bg-zinc-100 sm:left-[8.75px]"
            style={{ transform: 'scaleY(0)' }}
          />

          <div className="divide-y divide-zinc-950/[0.08] border-y border-zinc-950/[0.08] dark:divide-white/[0.09] dark:border-white/[0.09]">
            {entries.map(({ item, kind, isPresent, stateKey }, idx) => {
              const panelId = `experience-panel-${stateKey
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/^-|-$/g, '')}`;
              const isOpen = Boolean(expandedKeys[stateKey]);

              return (
                <article
                  key={stateKey}
                  className={`relative transition-colors duration-200 motion-reduce:transition-none ${
                    isOpen ? 'bg-zinc-950/[0.018] dark:bg-white/[0.024]' : ''
                  }`}
                >
                  <span
                    ref={(el) => setNodeRef(idx, el)}
                    aria-hidden="true"
                    data-reached="false"
                    data-present={isPresent ? 'true' : undefined}
                    className="pointer-events-none absolute top-[22px] -left-[25px] h-[9px] w-[9px] rounded-[2px] bg-[#FCFCFB] ring-1 ring-zinc-950/25 transition-[background-color,box-shadow,transform] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] data-[reached=true]:scale-110 data-[reached=true]:bg-zinc-950 data-[reached=true]:ring-zinc-950 data-[present=true]:data-[reached=true]:outline-1 data-[present=true]:data-[reached=true]:outline-zinc-950/25 data-[present=true]:data-[reached=true]:outline-offset-2 dark:bg-[#09090B] dark:ring-white/30 dark:data-[reached=true]:bg-zinc-100 dark:data-[reached=true]:ring-zinc-100 dark:data-[present=true]:data-[reached=true]:outline-white/30 sm:top-[26px] sm:-left-[35px]"
                  />

                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => toggleEntry(stateKey)}
                    className="scroll-build-from-spine group grid w-full min-h-[44px] grid-cols-1 gap-1.5 py-4 pr-2 pl-2 text-left transition-colors motion-reduce:transition-none hover:bg-zinc-950/[0.02] dark:hover:bg-white/[0.03] sm:grid-cols-12 sm:items-start sm:gap-6 sm:px-3 sm:py-5"
                  >
                    <span className="flex items-center justify-between gap-2 sm:col-span-3 sm:block">
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 sm:block">
                        <span className="font-mono text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
                          {item.period}
                        </span>
                        <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400 sm:mt-1 sm:block">
                          {kind}
                        </span>
                      </span>
                      <Plus
                        aria-hidden="true"
                        className={`h-4 w-4 shrink-0 text-zinc-500 transition-transform duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:text-zinc-950 motion-reduce:transition-none dark:text-zinc-400 dark:group-hover:text-zinc-50 sm:hidden ${
                          isOpen ? 'rotate-45 text-zinc-950 dark:text-zinc-50' : 'rotate-0'
                        }`}
                      />
                    </span>

                    <span className="sm:col-span-6">
                      <span className="block text-base font-medium tracking-[-0.02em] text-zinc-950 dark:text-zinc-50 sm:text-lg">
                        {item.role}
                      </span>
                      <span className="mt-0.5 block text-sm text-zinc-600 dark:text-zinc-400">
                        {item.organization}
                        <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400 sm:hidden">
                          {' · '}
                          {item.location}
                        </span>
                      </span>
                    </span>

                    <span className="hidden items-center justify-end gap-3 pt-0.5 sm:col-span-3 sm:flex">
                      <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                        {item.location}
                      </span>
                      <Plus
                        aria-hidden="true"
                        className={`h-4 w-4 shrink-0 text-zinc-500 transition-transform duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:text-zinc-950 motion-reduce:transition-none dark:text-zinc-400 dark:group-hover:text-zinc-50 ${
                          isOpen ? 'rotate-45 text-zinc-950 dark:text-zinc-50' : 'rotate-0'
                        }`}
                      />
                    </span>
                  </button>

                  <div
                    id={panelId}
                    aria-hidden={!isOpen}
                    inert={!isOpen}
                    className={`grid transition-[grid-template-rows] duration-[300ms] ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none ${
                      isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
                    }`}
                  >
                    <div className="min-h-0 overflow-hidden">
                      <div
                        className={`grid grid-cols-1 gap-4 pr-2 pb-6 pl-2 transition-opacity duration-[300ms] ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none sm:grid-cols-12 sm:gap-6 sm:px-3 ${
                          isOpen ? 'opacity-100' : 'opacity-0'
                        }`}
                      >
                        <div className="sm:col-span-6 sm:col-start-4">
                          {item.summary && (
                            <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                              {item.summary}
                            </p>
                          )}

                          {item.achievements.length > 0 && (
                            <ul className="mt-3.5 space-y-1.5">
                              {item.achievements.map((ach, achIdx) => (
                                <li
                                  key={`${ach}-${achIdx}`}
                                  className="flex items-start gap-2.5 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300"
                                >
                                  <span
                                    className="mt-2.5 h-1 w-1 shrink-0 rounded-full bg-zinc-950 dark:bg-zinc-100"
                                    aria-hidden="true"
                                  />
                                  <span>{ach}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
        </div>

        <SkillsSection
          skills={portfolio.skills}
          onAskSkill={onAskSkill}
        />

        <Suspense
          fallback={
            <div
              className="mt-10 min-h-[220px] border-t border-zinc-950/[0.08] pt-8 dark:border-white/[0.09] sm:mt-12 sm:pt-10"
              aria-hidden="true"
            />
          }
        >
          <LazyGitHubContributions
            githubUrl={portfolio.contact.githubUrl}
          />
        </Suspense>
      </div>
    </section>
  );
}
