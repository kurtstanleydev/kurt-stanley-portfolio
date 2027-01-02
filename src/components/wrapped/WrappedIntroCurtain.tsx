import { ArrowRight, X } from 'lucide-react';

export interface WrappedIntroCurtainProps {
  isLeaving: boolean;
  onBegin: () => void;
  onClose: () => void;
}

const YEAR_DIGITS = ['2', '0', '2', '6'] as const;

/**
 * Unhurried darkroom pre-show title sequence. Nothing auto-plays until the
 * visitor deliberately chooses "Begin 2026" (or presses Enter / Space).
 */
export function WrappedIntroCurtain({
  isLeaving,
  onBegin,
  onClose,
}: WrappedIntroCurtainProps) {
  return (
    <div
      className={`relative z-20 flex h-full w-full flex-col justify-between px-6 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-10 sm:py-8 ${
        isLeaving ? 'wrapped-intro-leaving' : ''
      }`}
    >
      {/* Whisper-thin ambient orbital ring behind the sculptural 2026 title */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
      >
        <svg
          viewBox="0 0 560 560"
          className="wrapped-orbit-spin h-[340px] w-[340px] opacity-[0.16] sm:h-[520px] sm:w-[520px] 2xl:h-[620px] 2xl:w-[620px]"
          style={{ animationDuration: '96s' }}
        >
          <circle
            cx="280"
            cy="280"
            r="240"
            fill="none"
            stroke="#F5F2EB"
            strokeWidth="0.8"
            strokeDasharray="2 10"
          />
          <circle
            cx="280"
            cy="280"
            r="188"
            fill="none"
            stroke="#F5F2EB"
            strokeWidth="0.6"
            strokeOpacity="0.45"
          />
          <circle cx="280" cy="40" r="2.6" fill="#F5F2EB" />
        </svg>
      </div>

      {/* Top-right Close only — pure minimal cinema */}
      <div
        className="wrapped-intro-fade relative z-10 mx-auto flex w-full max-w-5xl items-center justify-end 2xl:max-w-[1200px] 3xl:max-w-[1320px]"
        style={{ animationDelay: '80ms' }}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close 2026 Wrapped and return to portfolio"
          className="inline-flex h-10 items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[#F5F2EB]/55 transition-colors hover:text-[#F5F2EB]"
        >
          <span>Close</span>
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Center sculptural title */}
      <div className="relative z-10 mx-auto my-auto flex w-full max-w-4xl flex-col items-center text-center">
        <div
          className="wrapped-intro-fade font-mono text-[11px] uppercase tracking-[0.24em] text-[#F5F2EB]/55"
          style={{ animationDelay: '160ms' }}
        >
          Year in Review
        </div>

        <div
          aria-label="2026"
          className="mt-4 flex items-baseline justify-center font-medium tracking-[-0.06em] text-[#F5F2EB] tabular-nums select-none text-[clamp(4.8rem,22vw,13.5rem)] leading-[0.84]"
        >
          {YEAR_DIGITS.map((digit, idx) => (
            <span
              key={`${digit}-${idx}`}
              className="inline-block overflow-hidden px-[0.01em] pb-[0.04em]"
            >
              <span
                className="wrapped-intro-digit inline-block"
                style={{ animationDelay: `${200 + idx * 90}ms` }}
              >
                {digit}
              </span>
            </span>
          ))}
        </div>

        <div className="wrapped-intro-line mt-6 h-px w-40 bg-[#F5F2EB]/20 sm:mt-7 sm:w-64" />

        <p
          className="wrapped-intro-fade mt-5 max-w-[30ch] text-sm leading-relaxed text-[#F5F2EB]/60 sm:mt-6 sm:max-w-md sm:text-[15px]"
          style={{ animationDelay: '620ms' }}
        >
          Ten brief chapters on what was built, broken, and shipped between January and December.
        </p>

        <button
          type="button"
          onClick={onBegin}
          className="wrapped-intro-fade group mt-8 inline-flex min-h-[46px] touch-manipulation items-center gap-3 rounded-full border border-[#F5F2EB]/25 bg-[#F5F2EB]/[0.05] px-7 py-2.5 text-sm font-medium tracking-[-0.01em] text-[#F5F2EB] transition-all duration-200 hover:border-[#F5F2EB] hover:bg-[#F5F2EB] hover:text-[#070709] active:scale-[0.98] sm:mt-9"
          style={{ animationDelay: '780ms' }}
        >
          <span>Begin 2026</span>
          <ArrowRight
            className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
            aria-hidden="true"
          />
        </button>
      </div>

      {/* Balanced empty spacer to keep the center lockup optically centered */}
      <div aria-hidden="true" className="h-10 shrink-0" />
    </div>
  );
}
