import { memo, useEffect, useRef } from 'react';
import type { ContributionDay, ContributionLevel } from '../../utils/githubClient';

export const LEVEL_CLASSES: Record<ContributionLevel, string> = {
  0: 'bg-zinc-950/[0.045] ring-1 ring-inset ring-zinc-950/[0.05] dark:bg-white/[0.055] dark:ring-white/[0.06]',
  1: 'bg-zinc-950/[0.18] ring-1 ring-inset ring-zinc-950/[0.06] dark:bg-zinc-100/[0.22] dark:ring-white/[0.07]',
  2: 'bg-zinc-950/[0.42] ring-1 ring-inset ring-zinc-950/[0.06] dark:bg-zinc-100/[0.46] dark:ring-white/[0.08]',
  3: 'bg-zinc-950/[0.70] dark:bg-zinc-100/[0.74]',
  4: 'bg-zinc-950 dark:bg-zinc-100',
};

export const LEVEL_LABELS: Record<ContributionLevel, string> = {
  0: 'No activity',
  1: 'Low activity',
  2: 'Moderate activity',
  3: 'High activity',
  4: 'Peak activity',
};

export interface PrecomputedDay extends ContributionDay {
  flatIdx: number;
  readout: string;
}

export interface PrecomputedWeek {
  padKeys: number[];
  days: PrecomputedDay[];
}

export interface ContributionGridProps {
  weeks: PrecomputedWeek[];
  monthMarkers: Array<{ colIndex: number; label: string }>;
  totalLabel: string;
  activeLevelFilter: ContributionLevel | null;
  initialScrollAlign?: 'end' | 'start';
  onHoverIdx: (idx: number | null) => void;
  onToggleIdx: (idx: number, cellEl: HTMLElement) => void;
}

export const ContributionGrid = memo(function ContributionGrid({
  weeks,
  monthMarkers,
  totalLabel,
  activeLevelFilter,
  initialScrollAlign = 'end',
  onHoverIdx,
  onToggleIdx,
}: ContributionGridProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollLeft = initialScrollAlign === 'end' ? el.scrollWidth : 0;
    }
  }, [weeks, initialScrollAlign]);

  return (
    <div
      ref={scrollRef}
      onMouseLeave={() => onHoverIdx(null)}
      onMouseOver={(e) => {
        const target = e.target instanceof HTMLElement ? e.target : null;
        const idxAttr = target?.dataset.dayIdx;
        if (idxAttr !== undefined) {
          onHoverIdx(Number(idxAttr));
        }
      }}
      onClick={(e) => {
        const target = e.target instanceof HTMLElement ? e.target : null;
        const idxAttr = target?.dataset.dayIdx;
        if (idxAttr !== undefined && target) {
          onToggleIdx(Number(idxAttr), target);
        }
      }}
      tabIndex={0}
      role="region"
      aria-label={totalLabel}
      className="no-scrollbar overflow-x-auto overscroll-x-contain pb-1 [mask-image:linear-gradient(to_right,transparent_0%,black_20px,black_100%)] sm:overflow-visible sm:[mask-image:none]"
    >
      <div className="flex min-w-[740px] flex-col gap-1.5 sm:w-full sm:min-w-0">
        <div className="relative h-4 sm:pl-8">
          <div
            className="grid gap-[3px]"
            style={{
              gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))`,
            }}
          >
            {monthMarkers.map((marker) => (
              <span
                key={`${marker.label}-${marker.colIndex}`}
                style={{ gridColumnStart: marker.colIndex + 1 }}
                className="overflow-visible whitespace-nowrap font-mono text-[10px] leading-none text-zinc-500 dark:text-zinc-400"
              >
                {marker.label}
              </span>
            ))}
          </div>
        </div>

        <div className="flex items-stretch gap-2">
          <div
            aria-hidden="true"
            className="hidden w-6 shrink-0 grid-rows-7 gap-[3px] font-mono text-[10px] leading-none text-zinc-500 dark:text-zinc-400 sm:grid"
          >
            <span />
            <span className="flex items-center">Mon</span>
            <span />
            <span className="flex items-center">Wed</span>
            <span />
            <span className="flex items-center">Fri</span>
            <span />
          </div>

          <div
            className="grid flex-1 gap-[3px]"
            style={{
              gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))`,
            }}
          >
            {weeks.map((week, weekIdx) => (
              <div key={weekIdx} className="grid grid-rows-7 gap-[3px]">
                {week.padKeys.map((padIdx) => (
                  <span
                    key={`pad-${padIdx}`}
                    className="aspect-square w-full"
                    aria-hidden="true"
                  />
                ))}
                {week.days.map((day) => {
                  const isDimmed =
                    activeLevelFilter !== null && day.level !== activeLevelFilter;
                  return (
                    <span
                      key={day.date}
                      data-day-idx={day.flatIdx}
                      title={day.readout}
                      className={`block aspect-square w-full cursor-pointer rounded-[2px] transition-opacity duration-100 hover:ring-1 hover:ring-zinc-950/60 data-[selected=true]:ring-1 data-[selected=true]:ring-zinc-950/75 dark:hover:ring-white/60 dark:data-[selected=true]:ring-white/80 ${
                        LEVEL_CLASSES[day.level]
                      } ${isDimmed ? 'opacity-20' : 'opacity-100'}`}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
});
