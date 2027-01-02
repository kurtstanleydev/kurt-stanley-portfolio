import type { RefObject } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import type { ExperienceItem } from '../../data/portfolio';
import type { LabSceneInteraction } from './LabScene3D';
import { DecodeMonoText } from './labKinetic';
import { LabSculptureChamber } from './LabSculptureChamber';

export interface LabTrajectorySectionProps {
  experience: ExperienceItem[];
  activeIdx: number;
  interactionRef: RefObject<LabSceneInteraction>;
  onSelectIndex: (idx: number) => void;
  onSpin: (dx: number, dy?: number) => void;
  onTickSound?: () => void;
}

const EDUCATION_REGEX =
  /\b(b\.s\.|b\.a\.|m\.s\.|bachelor|master|university|college|school|degree)\b/i;

function extractShortYear(period: string): string {
  const match = /\b(20\d{2})\b/.exec(period);
  return match ? match[1] : period.slice(0, 8);
}

/**
 * 02 — Trajectory: Perimeter-Split Editorial Stage framing the centered 3D Spine Monolith,
 * anchored by a sleek bottom horizon scrubber. Zero box collisions, zero empty voids.
 */
export function LabTrajectorySection({
  experience,
  activeIdx,
  interactionRef,
  onSelectIndex,
  onSpin,
  onTickSound,
}: LabTrajectorySectionProps) {
  const count = experience.length;
  if (count === 0) return null;

  const safeIdx = Math.min(activeIdx, count - 1);
  const active = experience[safeIdx];
  const isPresent = /present/i.test(active.period);
  const isEdu =
    EDUCATION_REGEX.test(active.role) ||
    EDUCATION_REGEX.test(active.organization);

  const progressRatio = count > 1 ? safeIdx / (count - 1) : 1;

  return (
    <div className="lab-tab-panel flex h-full flex-col justify-between">
      {/* Perimeter Split: Left Identity · Open Center 3D Monolith · Right Contributions */}
      <div className="grid min-h-0 flex-1 grid-cols-12 items-center gap-6">
        <div
          key={`left-${active.period}-${active.organization}`}
          className="lab-tab-panel col-span-4"
        >
          <div className="flex items-baseline gap-4">
            <span
              aria-hidden="true"
              className="font-mono text-[clamp(3.2rem,4.8vw,4.6rem)] leading-[0.85] font-bold tracking-[-0.06em] text-transparent tabular-nums select-none"
              style={{ WebkitTextStroke: '1px rgba(244, 242, 237, 0.3)' }}
            >
              {String(safeIdx + 1).padStart(2, '0')}
            </span>
            <div className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[#B5B1A9]">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isPresent ? 'bg-[#FF4D1C]' : 'bg-white/45'
                }`}
                aria-hidden="true"
              />
              <span>
                {isEdu ? 'Academic Track' : isPresent ? 'Active Production Role' : 'Milestone'}
              </span>
            </div>
          </div>

          <p className="mt-5 font-mono text-[11px] uppercase tracking-[0.18em] text-[#FF4D1C]">
            <DecodeMonoText text={active.organization} active />
          </p>

          <h3 className="mt-2 text-[clamp(1.55rem,2.4vw,2.25rem)] leading-[1.08] font-semibold tracking-[-0.038em] text-[#F4F2ED]">
            {active.role}
          </h3>

          <p className="mt-3 max-w-[38ch] text-[13.5px] leading-[1.65] text-[#B8B4AC]">
            {active.summary}
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-white/[0.1] pt-3.5 font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#8A8882] tabular-nums">
            <span className="text-[#F4F2ED]">{active.period}</span>
            <span className="text-white/20">/</span>
            <span>{active.location}</span>
          </div>
        </div>

        {/* Center 4 Columns — 100% Open Unobstructed Interactive 3D Monolith */}
        <LabSculptureChamber
          interactionRef={interactionRef}
          onSpin={onSpin}
          onTickSound={onTickSound}
          className="col-span-4 h-full"
        />

        {/* Right 4 Columns — Crisp Hairline-Ruled Key Contributions */}
        <div
          key={`right-${active.period}-${active.organization}`}
          className="lab-tab-panel col-span-4"
        >
          <p className="mb-4 font-mono text-[10px] uppercase tracking-[0.2em] text-[#7E7B74]">
            Key Contributions
          </p>
          {active.achievements.length > 0 ? (
            <div className="divide-y divide-white/[0.1] border-y border-white/[0.1]">
              {active.achievements.map((ach, aIdx) => (
                <div
                  key={`${ach}-${aIdx}`}
                  className="flex items-start gap-3.5 py-4 text-[13px] leading-[1.6] text-[#E4E0D8]"
                >
                  <span className="mt-0.5 shrink-0 font-mono text-[10px] text-[#FF4D1C] tabular-nums">
                    {String(aIdx + 1).padStart(2, '0')}
                  </span>
                  <span>{ach}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="border-y border-white/[0.1] py-4 text-[13px] leading-relaxed text-[#9E9B94]">
              Core computer science and full-stack software engineering foundations.
            </p>
          )}
        </div>
      </div>

      {/* Bottom Horizon Chronology Scrubber (cleanly below the 3D monolith) */}
      <div className="mx-auto mt-3 flex w-full max-w-[74rem] shrink-0 items-center gap-6 rounded-2xl border border-white/[0.11] bg-[#0B0B0F]/76 px-6 py-3.5 backdrop-blur-xl">
        <div
          role="tablist"
          aria-label="Career and education chronology"
          className="relative flex-1 pt-1"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-[13px] h-px bg-white/[0.14]"
            style={{
              left: '8px',
              right: `calc(${100 / count}% - 8px)`,
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-[12.5px] h-[2px] origin-left bg-gradient-to-r from-[#FF4D1C] via-[#FF7A45] to-[#F4F2ED] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
            style={{
              left: '8px',
              right: `calc(${100 / count}% - 8px)`,
              transform: `scaleX(${progressRatio.toFixed(4)})`,
            }}
          />

          <div
            className="relative z-10 grid gap-4"
            style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
          >
            {experience.map((item, idx) => {
              const isSelected = idx === safeIdx;
              const isPassed = idx <= safeIdx;
              const itemPresent = /present/i.test(item.period);
              const shortYear = extractShortYear(item.period);
              const shortRole = item.role.split(/\s+[—–-]\s+/)[0].trim();

              return (
                <button
                  key={`${item.period}-${item.organization}`}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onMouseEnter={() => {
                    if (idx !== safeIdx) onSelectIndex(idx);
                  }}
                  onClick={() => onSelectIndex(idx)}
                  className="group flex flex-col items-start text-left focus-visible:outline-none"
                >
                  <span className="relative mb-2 flex h-4 items-center">
                    {isSelected && (
                      <span
                        aria-hidden="true"
                        className="absolute -inset-1 rounded-full bg-[#FF4D1C]/28 blur-[2px]"
                      />
                    )}
                    <span
                      className={`relative flex h-2.5 w-2.5 items-center justify-center rounded-full border transition-[transform,background-color,border-color] duration-300 ${
                        isSelected
                          ? 'scale-125 border-[#FF4D1C] bg-[#FF4D1C]'
                          : isPassed
                            ? 'border-[#FF4D1C]/80 bg-[#0B0B0F]'
                            : 'border-white/30 bg-[#0B0B0F] group-hover:border-white/70'
                      }`}
                    />
                  </span>

                  <div className="flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.14em] tabular-nums">
                    <span className={isSelected ? 'font-semibold text-[#FF4D1C]' : 'text-[#7E7B74]'}>
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="text-white/20">/</span>
                    <span className={isSelected ? 'text-[#F4F2ED]' : 'text-[#8A8882]'}>
                      {itemPresent ? `${shortYear}–NOW` : shortYear}
                    </span>
                  </div>

                  <span
                    className={`mt-0.5 line-clamp-1 text-xs font-medium transition-colors ${
                      isSelected ? 'text-[#F4F2ED]' : 'text-[#7E7B74] group-hover:text-[#C8C4BC]'
                    }`}
                  >
                    {shortRole}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 border-l border-white/[0.1] pl-5">
          <button
            type="button"
            onClick={() => onSelectIndex(safeIdx - 1)}
            aria-label="Previous trajectory milestone"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/[0.14] text-[#D4D0C8] transition-colors hover:border-[#FF4D1C] hover:bg-[#FF4D1C] hover:text-[#070709]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onSelectIndex(safeIdx + 1)}
            aria-label="Next trajectory milestone"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/[0.14] text-[#D4D0C8] transition-colors hover:border-[#FF4D1C] hover:bg-[#FF4D1C] hover:text-[#070709]"
          >
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
