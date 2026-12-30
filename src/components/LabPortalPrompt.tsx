import { ArrowUpRight } from 'lucide-react';
import { useReveal } from '../hooks/useReveal';
import { dispatchOpenLab } from './lab/labLauncher';

const prefetchLab = () => {
  void import('./lab/LabExperience');
};

const PROMPT_WORDS = ['Want', 'something', 'more?'] as const;

export function LabPortalPrompt() {
  const { ref: revealRef, isVisible } = useReveal<HTMLDivElement>();

  const handleLaunch = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const hasPointerCoords = e.clientX > 0 || e.clientY > 0;
    dispatchOpenLab({
      x: Math.round(hasPointerCoords ? e.clientX : rect.left + rect.width * 0.5),
      y: Math.round(hasPointerCoords ? e.clientY : rect.top + rect.height * 0.5),
    });
  };

  return (
    <section
      aria-label="Enter Studio Lab"
      className="section-deferred [--section-intrinsic-h:260px] relative overflow-x-clip bg-[#FCFCFB] py-10 dark:bg-[#09090B] sm:py-14"
    >
      <span
        aria-hidden="true"
        className="scroll-divider-draw pointer-events-none absolute top-0 right-0 left-0 h-px bg-zinc-950/[0.08] dark:bg-white/[0.09]"
      />

      <div
        ref={revealRef}
        className="mx-auto max-w-5xl px-5 sm:px-6 xl:max-w-6xl xl:px-8 2xl:max-w-[1320px]"
      >
        <button
          type="button"
          onPointerEnter={prefetchLab}
          onFocus={prefetchLab}
          onClick={handleLaunch}
          className="group surface-card relative block w-full overflow-hidden rounded-lg bg-white px-5 py-8 text-left ring-1 ring-zinc-950/[0.09] transition-[transform,ring-color] duration-200 ease-out active:scale-[0.99] motion-reduce:transition-none motion-reduce:transform-none dark:bg-[#111113] dark:ring-white/[0.11] sm:px-8 sm:py-11 lg:px-10 lg:py-12"
        >
          {/* Bold monochrome curtain wipe on fine-pointer hover */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 translate-y-[102%] bg-zinc-950 transition-transform duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:translate-y-0 motion-reduce:transition-none dark:bg-zinc-50"
          />

          <div className="relative z-10 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-500 transition-colors duration-300 group-hover:text-zinc-400 dark:text-zinc-400 dark:group-hover:text-zinc-600">
                Studio Lab // Spatial 3D Edition
              </p>

              <h2 className="flex flex-wrap gap-x-[0.26em] text-[clamp(2.15rem,6.4vw,4.9rem)] leading-[0.96] font-semibold tracking-[-0.048em] text-zinc-950 transition-colors duration-300 group-hover:text-white dark:text-zinc-50 dark:group-hover:text-zinc-950">
                {PROMPT_WORDS.map((word, idx) => (
                  <span key={word} className="inline-block overflow-hidden pb-[0.06em]">
                    <span
                      style={{
                        transitionDelay: isVisible ? `${idx * 75}ms` : '0ms',
                      }}
                      className={`inline-block transition-[transform,opacity] duration-700 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none ${
                        isVisible
                          ? 'translate-y-0 opacity-100'
                          : 'translate-y-[110%] opacity-0 motion-reduce:translate-y-0 motion-reduce:opacity-100'
                      }`}
                    >
                      {word}
                    </span>
                  </span>
                ))}
              </h2>
            </div>

            <div className="flex shrink-0 items-center justify-between gap-4 border-t border-zinc-950/[0.08] pt-4 transition-colors duration-300 group-hover:border-white/15 dark:border-white/[0.09] dark:group-hover:border-zinc-950/15 sm:border-t-0 sm:pt-0">
              <span className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-zinc-700 transition-colors duration-300 group-hover:text-white dark:text-zinc-300 dark:group-hover:text-zinc-950">
                Enter Studio Lab
              </span>
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-md bg-zinc-950 text-white transition-[transform,background-color,color] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:scale-105 group-hover:bg-white group-hover:text-zinc-950 motion-reduce:transition-none dark:bg-zinc-100 dark:text-zinc-950 dark:group-hover:bg-zinc-950 dark:group-hover:text-zinc-50 sm:h-12 sm:w-12">
                <ArrowUpRight
                  className="h-5 w-5 transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none"
                  aria-hidden="true"
                />
              </span>
            </div>
          </div>
        </button>
      </div>
    </section>
  );
}
