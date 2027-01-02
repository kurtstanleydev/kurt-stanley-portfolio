import { MaskLine, type WrappedSlideProps } from './WrappedSlides';
import { CraftOrbitVisual, YearTrajectoryVisual } from './WrappedVisualsMore';
export {
  WrappedFinaleBento as FinaleSlide,
  type WrappedFinaleBentoProps as FinaleSlideProps,
} from './WrappedFinaleBento';

const MILESTONES_2026 = [
  {
    index: '01',
    tag: 'BSIT Capstone',
    title: 'LikhangKamay',
    detail: 'Laravel 12, React, and Three.js 3D marketplace & ERP for Cavite pottery studios — 490 passing tests.',
  },
  {
    index: '02',
    tag: 'Systems Leap',
    title: 'Aether & Matter',
    detail: 'Stepped past web CRUD into Rust + Tauri v2 working-set compaction and multi-agent PTY orchestration.',
  },
  {
    index: '03',
    tag: 'December 2026',
    title: 'IT Intern (OJT)',
    detail: 'Started 486-hour on-site internship at Reliance Producer Cooperative while closing out 4th-year BSIT.',
  },
] as const;

/** 06 — Warm Ochre Sand × Espresso Ink × Deep Cobalt Craft Ladder */
export function CraftSlide({ stats, theme }: WrappedSlideProps) {
  const topSix = stats.topStack.slice(0, 6);

  return (
    <div className="flex h-full w-full flex-col justify-between py-4 sm:py-6">
      <div className="wrapped-fade font-mono text-[11px] uppercase tracking-[0.18em]" style={{ color: theme.accent }}>
        06 — Craft
      </div>

      <div className="my-auto grid gap-8 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-6">
          <h2
            className="text-[clamp(2.5rem,7.8vw,5.2rem)] leading-[0.92] font-medium tracking-[-0.048em]"
            style={{ color: theme.ink }}
          >
            <MaskLine delay={60}>From Laravel</MaskLine>
            <MaskLine delay={150} style={{ color: theme.accent }}>
              to Rust.
            </MaskLine>
          </h2>

          <p
            className="wrapped-fade mt-5 max-w-sm text-sm leading-relaxed sm:text-base"
            style={{ color: theme.muted, animationDelay: '240ms' }}
          >
            {stats.uniqueTechCount} technologies shipped across full-stack ERPs, 3D WebGL scenes, CLI tools, and native desktop builds.
          </p>

          <CraftOrbitVisual topStack={stats.topStack} theme={theme} />
        </div>

        {/* Unboxed ranked typographic ladder */}
        <div className="border-t lg:col-span-6" style={{ borderColor: theme.rule }}>
          {topSix.map((entry, idx) => (
            <div
              key={entry.name}
              className="wrapped-fade flex items-baseline justify-between border-b py-2 sm:py-3"
              style={{ borderColor: theme.rule, animationDelay: `${170 + idx * 55}ms` }}
            >
              <div className="flex items-baseline gap-3.5 sm:gap-4">
                <span className="font-mono text-[11px] tabular-nums" style={{ color: theme.muted }}>
                  0{idx + 1}
                </span>
                <span
                  className="font-medium tracking-[-0.025em]"
                  style={{
                    color: idx === 0 ? theme.accent : theme.ink,
                    fontSize: idx === 0 ? '1.45rem' : idx === 1 ? '1.25rem' : '1.05rem',
                  }}
                >
                  {entry.name}
                </span>
              </div>
              <span className="font-mono text-xs tabular-nums" style={{ color: theme.muted }}>
                {entry.count} {entry.count === 1 ? 'build' : 'builds'}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div
        className="wrapped-fade font-mono text-[11px] uppercase tracking-[0.14em]"
        style={{ color: theme.muted, animationDelay: '440ms' }}
      >
        Web · Systems · 3D WebGL · Developer Tooling
      </div>
    </div>
  );
}

/** 07 — Deep Slate Navy × Warm Paper × Terracotta Chapters */
export function MilestonesSlide({ theme }: WrappedSlideProps) {
  return (
    <div className="flex h-full w-full flex-col justify-between py-4 sm:py-6">
      <div className="wrapped-fade font-mono text-[11px] uppercase tracking-[0.18em]" style={{ color: theme.accent }}>
        07 — Turning Points
      </div>

      <div className="my-auto">
        <h2
          className="text-[clamp(2.3rem,7.5vw,4.8rem)] leading-[0.94] font-medium tracking-[-0.048em]"
          style={{ color: theme.ink }}
        >
          <MaskLine delay={60}>Capstone. Browser.</MaskLine>
          <MaskLine delay={150} style={{ color: theme.accent }}>
            First OJT.
          </MaskLine>
        </h2>

        <YearTrajectoryVisual theme={theme} />

        {/* Mobile: vertical connected timeline spine; sm+: 3-column hairline ledger */}
        <div
          className="relative mt-5 grid grid-cols-1 gap-5 pl-5 sm:mt-4 sm:grid-cols-3 sm:gap-8 sm:border-t sm:pt-6 sm:pl-0"
          style={{ borderColor: theme.rule }}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-2 bottom-2 left-[4px] w-px sm:hidden"
            style={{ backgroundColor: theme.rule }}
          />
          {MILESTONES_2026.map((item, idx) => (
            <div
              key={item.index}
              className="wrapped-fade relative"
              style={{ animationDelay: `${220 + idx * 80}ms` }}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-1.5 -left-[20px] h-2 w-2 rounded-full sm:hidden"
                style={{ backgroundColor: theme.accent }}
              />
              <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em]">
                <span style={{ color: theme.accent }}>{item.tag}</span>
                <span style={{ color: theme.muted }}>{item.index}</span>
              </div>
              <div
                className="mt-1.5 text-lg font-medium tracking-[-0.025em] sm:mt-2.5 sm:text-xl"
                style={{ color: theme.ink }}
              >
                {item.title}
              </div>
              <p className="mt-1 text-xs leading-relaxed sm:mt-2 sm:text-sm" style={{ color: theme.muted }}>
                {item.detail}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div>
        <div className="wrapped-rule h-px w-full" style={{ backgroundColor: theme.rule, animationDelay: '380ms' }} />
        <div
          className="wrapped-fade mt-4 font-mono text-[11px] uppercase tracking-[0.14em]"
          style={{ color: theme.muted, animationDelay: '440ms' }}
        >
          Next Horizon — <strong className="font-medium" style={{ color: theme.ink }}>BSIT Graduation · April 2027</strong>
        </div>
      </div>
    </div>
  );
}

/** 08 — Deep Plum × Warm Ivory × Warm Gold Signature Fingerprint (Living Shimmer Wave) */
export function SignatureSlide({ stats, theme }: WrappedSlideProps) {
  const weeks = stats.weeks.slice(-52);
  const heatColors = [
    'rgba(250, 245, 240, 0.08)',
    'rgba(250, 245, 240, 0.24)',
    'rgba(250, 245, 240, 0.48)',
    'rgba(230, 199, 122, 0.72)',
    '#E6C77A',
  ];
  const titleCaseArchetype = stats.archetypeTitle
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <div className="flex h-full w-full flex-col justify-between py-4 sm:py-6">
      <div className="wrapped-fade font-mono text-[11px] uppercase tracking-[0.18em]" style={{ color: theme.accent }}>
        08 — Signature
      </div>

      <div className="my-auto">
        <p className="wrapped-fade font-mono text-[11px] uppercase tracking-[0.16em]" style={{ color: theme.muted }}>
          Your 2026 Identity
        </p>

        <h2
          className="mt-2 text-[clamp(2.6rem,8.5vw,5.6rem)] leading-[0.92] font-medium tracking-[-0.048em]"
          style={{ color: theme.accent }}
        >
          <MaskLine delay={80}>{titleCaseArchetype}.</MaskLine>
        </h2>

        <p
          className="wrapped-fade mt-4 max-w-lg text-sm leading-relaxed sm:text-base"
          style={{ color: theme.muted, animationDelay: '200ms' }}
        >
          {stats.archetypeTagline}
        </p>

        {weeks.length > 0 && (
          <div className="wrapped-fade mt-7 sm:mt-9" style={{ animationDelay: '240ms' }}>
            <div className="relative overflow-hidden">
              <div
                className="grid gap-[1.5px] sm:gap-[3px]"
                style={{ gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))` }}
              >
                {weeks.map((week, wIdx) => (
                  <div key={wIdx} className="grid grid-rows-7 gap-[1.5px] sm:gap-[3px]">
                    {week.slice(0, 7).map((day) => (
                      <span
                        key={day.date}
                        className="aspect-square w-full rounded-[1px]"
                        style={{ backgroundColor: heatColors[day.level] ?? heatColors[0] }}
                      />
                    ))}
                  </div>
                ))}
              </div>
              {/* Single GPU-composited sweeping shimmer layer (replaces 52 per-column animations) */}
              <div
                aria-hidden="true"
                className="wrapped-sheen-sweep pointer-events-none absolute inset-0"
                style={{
                  background:
                    'linear-gradient(105deg, transparent 36%, rgba(230, 199, 122, 0.22) 50%, transparent 64%)',
                }}
              />
            </div>
            <div
              className="mt-2.5 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.14em]"
              style={{ color: theme.muted }}
            >
              <span>Jan 2026</span>
              <span>52-Week Footprint</span>
              <span>Dec 2026</span>
            </div>
          </div>
        )}
      </div>

      <div>
        <div className="wrapped-rule h-px w-full" style={{ backgroundColor: theme.rule, animationDelay: '340ms' }} />
        <div
          className="wrapped-fade mt-4 flex flex-wrap items-center justify-between gap-4 font-mono text-xs tabular-nums"
          style={{ color: theme.muted, animationDelay: '400ms' }}
        >
          {stats.archetypeTraits.map((trait) => (
            <span key={trait.label}>
              {trait.label}: <strong className="font-medium" style={{ color: theme.ink }}>{trait.value}</strong>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
