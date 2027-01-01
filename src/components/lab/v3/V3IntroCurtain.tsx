import { useCallback, useEffect, useRef, useState } from 'react';

export interface V3IntroCurtainProps {
  onBeat?: (index: number) => void;
  onWordFoley?: (idx: number, accent: boolean) => void;
  onMoreImpact?: () => void;
  onSuspenseSwell?: () => void;
  onFineLock?: () => void;
  onSliceStart: () => void;
  onComplete: () => void;
}

const BEAT1_LEAD_MS = 380;
const MORE_DETONATE_MS = 1480;
const BEAT1_EXIT_MS = 2820;
const BEAT2_OKAY_MS = 3220;
const DOT_MS = [3600, 3860, 4120] as const;
const SWELL_MS = 4340;
const FINE_MS = 4920;
const SLICE_MS = 5760;
const COMPLETE_AFTER_SLICE_MS = 1120;
const MIN_SKIP_MS = 320;

const COLUMNS = [0, 1, 2, 3, 4] as const;

/**
 * Unordinary Edition v3 Intro Sequence (distinct from Lab v2's horizontal shutters):
 * - Rotating optical reticle aperture & vertical telemetry hairlines
 * - Beat 1: Elastic tracking compression on "Oh, you still want something" ->
 *   monumental chromatic RGB detonation on "MORE?"
 * - Beat 2: "Okay..." (sequential dots + charging vertical laser seam) -> "fine."
 * - 5 staggered alternating vertical architectural columns slice open as the 3D glossy
 *   physics swarm blasts outward into the Alabaster gallery.
 */
export function V3IntroCurtain({
  onBeat,
  onWordFoley,
  onMoreImpact,
  onSuspenseSwell,
  onFineLock,
  onSliceStart,
  onComplete,
}: V3IntroCurtainProps) {
  const [stage, setStage] = useState<'idle' | 'lead' | 'more' | 'beat1-out' | 'okay' | 'fine' | 'slicing'>('idle');
  const [dots, setDots] = useState(0);

  const startedAtRef = useRef(0);
  const slicedRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  const cbRef = useRef({
    onBeat,
    onWordFoley,
    onMoreImpact,
    onSuspenseSwell,
    onFineLock,
    onSliceStart,
    onComplete,
  });
  cbRef.current = {
    onBeat,
    onWordFoley,
    onMoreImpact,
    onSuspenseSwell,
    onFineLock,
    onSliceStart,
    onComplete,
  };

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current = [];
  }, []);

  const triggerSlice = useCallback(() => {
    if (slicedRef.current) return;
    slicedRef.current = true;
    clearTimers();
    setStage('slicing');
    cbRef.current.onSliceStart();
    timersRef.current.push(
      window.setTimeout(() => cbRef.current.onComplete(), COMPLETE_AFTER_SLICE_MS)
    );
  }, [clearTimers]);

  useEffect(() => {
    startedAtRef.current = performance.now();
    slicedRef.current = false;
    clearTimers();

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      cbRef.current.onSliceStart();
      cbRef.current.onComplete();
      return;
    }

    const at = (ms: number, fn: () => void) => {
      timersRef.current.push(window.setTimeout(fn, ms));
    };

    at(BEAT1_LEAD_MS, () => {
      setStage('lead');
      cbRef.current.onBeat?.(0);
      cbRef.current.onWordFoley?.(0, false);
    });

    at(BEAT1_LEAD_MS + 320, () => cbRef.current.onWordFoley?.(1, false));
    at(BEAT1_LEAD_MS + 640, () => cbRef.current.onWordFoley?.(2, false));

    at(MORE_DETONATE_MS, () => {
      setStage('more');
      cbRef.current.onMoreImpact?.();
    });

    at(BEAT1_EXIT_MS, () => setStage('beat1-out'));

    at(BEAT2_OKAY_MS, () => {
      setStage('okay');
      cbRef.current.onBeat?.(1);
      cbRef.current.onWordFoley?.(0, false);
    });

    DOT_MS.forEach((ms, idx) => {
      at(ms, () => {
        setDots(idx + 1);
        cbRef.current.onWordFoley?.(idx + 1, false);
      });
    });

    at(SWELL_MS, () => cbRef.current.onSuspenseSwell?.());

    at(FINE_MS, () => {
      setStage('fine');
      cbRef.current.onFineLock?.();
    });

    at(SLICE_MS, () => triggerSlice());

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'Escape') {
        if (performance.now() - startedAtRef.current >= MIN_SKIP_MS) {
          e.preventDefault();
          triggerSlice();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      clearTimers();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [clearTimers, triggerSlice]);

  const handleSkip = () => {
    if (performance.now() - startedAtRef.current < MIN_SKIP_MS) return;
    triggerSlice();
  };

  const showBeat1 = stage === 'lead' || stage === 'more' || stage === 'beat1-out';
  const showBeat2 = stage === 'okay' || stage === 'fine' || stage === 'slicing';

  return (
    <div
      onClick={handleSkip}
      aria-hidden="true"
      data-v3-stage={stage}
      className={`v3-intro ${stage === 'slicing' ? 'v3-intro--slicing' : ''}`}
    >
      {/* 5 Staggered Vertical Architectural Columns */}
      <div className="v3-intro-columns">
        {COLUMNS.map((col) => (
          <div
            key={col}
            className={`v3-intro-col ${col % 2 === 0 ? 'v3-intro-col--up' : 'v3-intro-col--down'}`}
            style={{ transitionDelay: `${col * 58}ms` }}
          />
        ))}
      </div>

      {/* Rotating Optical Aperture Reticle */}
      <svg
        viewBox="0 0 420 420"
        className={`v3-intro-reticle ${stage === 'more' ? 'v3-intro-reticle--pulse' : ''} ${
          stage === 'fine' ? 'v3-intro-reticle--lock' : ''
        }`}
      >
        <circle
          cx="210"
          cy="210"
          r="188"
          fill="none"
          stroke="currentColor"
          strokeWidth="0.8"
          strokeDasharray="4 10"
          opacity="0.28"
        />
        <circle
          cx="210"
          cy="210"
          r="134"
          fill="none"
          stroke="#2A5BFF"
          strokeWidth="1"
          strokeDasharray="48 164"
          opacity="0.65"
        />
        <line x1="210" y1="6" x2="210" y2="28" stroke="#FF4D1C" strokeWidth="1.2" opacity="0.85" />
        <line x1="210" y1="392" x2="210" y2="414" stroke="#FF4D1C" strokeWidth="1.2" opacity="0.85" />
      </svg>

      {/* Vertical Charging Optical Seam */}
      <div className={`v3-intro-laser ${stage === 'okay' ? 'v3-intro-laser--charge' : ''} ${stage === 'fine' || stage === 'slicing' ? 'v3-intro-laser--flash' : ''}`} />

      {/* Center Stage Typography */}
      <div className="relative z-10 flex flex-col items-center px-6 text-center select-none">
        {showBeat1 && (
          <div className={`v3-intro-beat1 ${stage === 'beat1-out' ? 'v3-intro-beat1--out' : ''}`}>
            <p className={`v3-intro-lead ${stage === 'lead' || stage === 'more' ? 'v3-intro-lead--in' : ''}`}>
              Oh, you still want something
            </p>
            <div className={`v3-intro-more-wrap ${stage === 'more' ? 'v3-intro-more-wrap--in' : ''}`}>
              <span className="v3-intro-more" data-text="MORE?">
                MORE<span className="text-[#FF4D1C]">?</span>
              </span>
            </div>
          </div>
        )}

        {showBeat2 && (
          <div className={`v3-intro-beat2 ${stage === 'slicing' ? 'v3-intro-beat2--out' : ''}`}>
            <p className="v3-intro-okay">
              <span>Okay</span>
              <span className="inline-flex">
                {[0, 1, 2].map((d) => (
                  <span key={d} className={`v3-intro-dot ${dots > d ? 'v3-intro-dot--in' : ''}`}>
                    .
                  </span>
                ))}
              </span>
            </p>

            <p className={`v3-intro-fine ${stage === 'fine' ? 'v3-intro-fine--in' : ''}`}>
              fine<span className="text-[#2A5BFF]">.</span>
            </p>
          </div>
        )}
      </div>

      {/* Quiet Edition Telemetry Corner */}
      <span className="pointer-events-none absolute bottom-7 left-1/2 z-10 -translate-x-1/2 font-mono text-[10px] uppercase tracking-[0.28em] text-[#F4F2ED]/35">
        Edition 03 // Beyond
      </span>
    </div>
  );
}
