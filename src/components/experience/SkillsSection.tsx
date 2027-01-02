import { memo, useEffect, useMemo, useRef, useState } from 'react';
import './skillsMarquee.css';
import type { SkillGroup } from '../../data/portfolio';
import { useReveal } from '../../hooks/useReveal';

export interface SkillsSectionProps {
  skills: SkillGroup[];
  onAskSkill?: (skill: string) => void;
}

export const SkillsSection = memo(function SkillsSection({
  skills,
  onAskSkill,
}: SkillsSectionProps) {
  const { ref: revealRef, isVisible } = useReveal<HTMLDivElement>();
  const [viewMode, setViewMode] = useState<'marquee' | 'index'>('marquee');
  const [pausedBand, setPausedBand] = useState<number | null>(null);
  const [isInView, setIsInView] = useState(
    () => typeof IntersectionObserver === 'undefined'
  );
  const sectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = sectionRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const nextVisible = entries.some((entry) => entry.isIntersecting);
        setIsInView((prev) => (prev === nextVisible ? prev : nextVisible));
      },
      { rootMargin: '120px 0px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const bands = useMemo(() => {
    const seen = new Set<string>();
    const allSkills: string[] = [];

    for (const group of skills) {
      for (const item of group.items) {
        if (seen.has(item)) continue;
        seen.add(item);
        allSkills.push(item);
      }
    }

    const midpoint = Math.ceil(allSkills.length / 2);
    return [allSkills.slice(0, midpoint), allSkills.slice(midpoint)].filter(
      (band) => band.length > 0
    );
  }, [skills]);

  const groups = useMemo(
    () => skills.filter((group) => group.items.length > 0),
    [skills]
  );

  if (bands.length === 0) return null;

  return (
    <div
      ref={sectionRef}
      className="relative mt-10 pt-8 sm:mt-12 sm:pt-10"
    >
      <span
        aria-hidden="true"
        className="scroll-divider-draw pointer-events-none absolute top-0 right-0 left-0 h-px bg-zinc-950/[0.08] dark:bg-white/[0.09]"
      />
      <div
        ref={revealRef}
        className={`reveal flex items-center justify-between gap-3 pb-4 sm:pb-5 ${
          isVisible ? 'reveal-visible' : ''
        }`}
      >
        <h3
          id="skills-heading"
          className="font-mono text-[0.6875rem] uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400"
        >
          Skills
        </h3>

        <div
          role="group"
          aria-label="Skills display layout"
          className="inline-flex shrink-0 rounded-md bg-zinc-950/[0.04] p-0.5 ring-1 ring-zinc-950/[0.08] dark:bg-white/[0.045] dark:ring-white/[0.1]"
        >
          <button
            type="button"
            aria-pressed={viewMode === 'marquee'}
            onClick={() => setViewMode('marquee')}
            className={`min-h-[36px] rounded px-2.5 text-xs font-medium transition-[color,background-color,transform] duration-150 active:scale-[0.96] motion-reduce:transition-none sm:px-3 ${
              viewMode === 'marquee'
                ? 'bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950'
                : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50'
            }`}
          >
            Marquee
          </button>
          <button
            type="button"
            aria-pressed={viewMode === 'index'}
            onClick={() => setViewMode('index')}
            className={`min-h-[36px] rounded px-2.5 text-xs font-medium transition-[color,background-color,transform] duration-150 active:scale-[0.96] motion-reduce:transition-none sm:px-3 ${
              viewMode === 'index'
                ? 'bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950'
                : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50'
            }`}
          >
            Index
          </button>
        </div>
      </div>

      {viewMode === 'index' ? (
        <div
          className={`reveal-stagger grid grid-cols-1 gap-3 sm:grid-cols-2 ${
            isVisible ? 'reveal-visible' : ''
          } ${
            groups.length === 2 || groups.length === 4
              ? 'lg:grid-cols-2'
              : 'lg:grid-cols-3'
          }`}
        >
          {groups.map((group) => (
            <div
              key={group.category}
              className="surface-card scroll-build-row relative rounded-lg bg-white p-5 ring-1 ring-zinc-950/[0.085] dark:bg-[#111113] dark:ring-white/[0.11]"
            >
              <div className="flex items-center justify-between gap-2 border-b border-zinc-950/[0.06] pb-3 dark:border-white/[0.08]">
                <h4 className="font-mono text-[0.6875rem] uppercase tracking-[0.08em] text-zinc-600 dark:text-zinc-400">
                  {group.category}
                </h4>
                <span className="font-mono text-[0.6875rem] tabular-nums text-zinc-500 dark:text-zinc-400">
                  {String(group.items.length).padStart(2, '0')}
                </span>
              </div>

              <div className="mt-3.5 flex flex-wrap gap-1.5">
                {group.items.map((skill) =>
                  onAskSkill ? (
                    <button
                      key={`${group.category}-${skill}`}
                      type="button"
                      data-chat-trigger="true"
                      onClick={() => onAskSkill(skill)}
                      aria-label={`Ask assistant about ${skill}`}
                      className="inline-flex min-h-[44px] touch-manipulation items-center rounded-md bg-[#FCFCFB] px-3 py-1.5 text-xs font-medium text-zinc-800 ring-1 ring-zinc-950/[0.08] transition-[color,background-color,box-shadow,transform] duration-150 hover:bg-zinc-50 hover:text-zinc-950 hover:ring-zinc-950/25 active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none dark:bg-[#0D0D10] dark:text-zinc-200 dark:ring-white/[0.1] dark:hover:bg-zinc-900 dark:hover:text-zinc-50 dark:hover:ring-white/25 sm:min-h-[34px] sm:px-2.5 sm:py-1"
                    >
                      {skill}
                    </button>
                  ) : (
                    <span
                      key={`${group.category}-${skill}`}
                      className="inline-flex min-h-[34px] items-center rounded-md bg-[#FCFCFB] px-2.5 py-1 text-xs font-medium text-zinc-800 ring-1 ring-zinc-950/[0.08] dark:bg-[#0D0D10] dark:text-zinc-200 dark:ring-white/[0.1]"
                    >
                      {skill}
                    </span>
                  )
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div
          className={`reveal-marquee-unmask reveal-delay-1 divide-y divide-zinc-950/[0.08] border-y border-zinc-950/[0.08] dark:divide-white/[0.09] dark:border-white/[0.09] ${
            isVisible ? 'reveal-visible' : ''
          }`}
        >
        {bands.map((band, bandIdx) => {
          const trackClass =
            bandIdx % 2 === 0
              ? 'skills-marquee-track-left'
              : 'skills-marquee-track-right';

          return (
            <div
              key={`skills-band-${bandIdx}`}
              className="skills-marquee-band py-4 sm:py-5"
              data-paused={pausedBand === bandIdx || !isInView ? 'true' : undefined}
              onTouchStart={() => setPausedBand(bandIdx)}
              onTouchEnd={() => setPausedBand(null)}
              onTouchCancel={() => setPausedBand(null)}
            >
              <div className={bandIdx % 2 === 0 ? 'scroll-skills-left' : 'scroll-skills-right'}>
              <div className={`skills-marquee-track ${trackClass}`}>
                {[0, 1].map((copyIdx) => {
                  const isDuplicate = copyIdx === 1;
                  return (
                    <div
                      key={`copy-${copyIdx}`}
                      aria-hidden={isDuplicate || undefined}
                      className="skills-marquee-group"
                    >
                      {band.map((skill, skillIdx) => (
                        <div
                          key={`${skill}-${copyIdx}-${skillIdx}`}
                          className="flex shrink-0 items-center"
                        >
                          {onAskSkill ? (
                            <button
                              type="button"
                              data-chat-trigger="true"
                              tabIndex={isDuplicate ? -1 : undefined}
                              onClick={() => onAskSkill(skill)}
                              aria-label={`Ask assistant about ${skill}`}
                              className="skills-marquee-item inline-flex min-h-[2.75rem] shrink-0 items-center whitespace-nowrap text-xl font-medium tracking-[-0.025em] text-zinc-950 transition-colors duration-200 active:opacity-60 dark:text-zinc-100 sm:min-h-[2.5rem] sm:text-[1.75rem] sm:leading-tight"
                            >
                              {skill}
                            </button>
                          ) : (
                            <span className="skills-marquee-item inline-flex min-h-[2.75rem] shrink-0 items-center whitespace-nowrap text-xl font-medium tracking-[-0.025em] text-zinc-950 transition-colors duration-200 dark:text-zinc-100 sm:min-h-[2.5rem] sm:text-[1.75rem] sm:leading-tight">
                              {skill}
                            </span>
                          )}
                          <span
                            aria-hidden="true"
                            className="mx-4 select-none font-mono text-sm font-light text-zinc-300 dark:text-zinc-700 sm:mx-6 sm:text-base"
                          >
                            /
                          </span>
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>
              </div>
            </div>
          );
        })}
        </div>
      )}
    </div>
  );
});
