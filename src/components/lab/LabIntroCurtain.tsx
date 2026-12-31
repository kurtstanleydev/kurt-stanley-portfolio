import { useCallback, useEffect, useRef, useState } from 'react';

export interface LabIntroCurtainProps {
  /** Increments each time Lab opens to replay the 3-beat sequence. */
  runKey: number;
  /** Called the moment the shutters start parting so the hero + stage settle in sync. */
  onRevealStart: () => void;
  /** Called once the split shutters have cleared the viewport so the curtain unmounts. */
  onComplete: () => void;
}

interface IntroBeat {
  id: string;
  size: 'lg' | 'md';
  words: readonly {
    text: string;
    delayMs: number;
    dim?: boolean;
    accentDot?: boolean;
  }[];
  /** Delay from sequence start (ms) when this beat enters. */
  inAtMs: number;
  /** Delay from sequence start (ms) when this beat wipes out upward. */
  outAtMs: number;
}

const BEATS: readonly IntroBeat[] = [
  {
    id: 'hook',
    size: 'lg',
    inAtMs: 300,
    outAtMs: 1240,
    words: [
      { text: 'Want', delayMs: 0 },
      { text: 'something', delayMs: 75 },
      { text: 'more?', delayMs: 150 },
    ],
  },
  {
    id: 'secret',
    size: 'md',
    inAtMs: 1540,
    outAtMs: 2740,
    words: [
      { text: "I'm", delayMs: 0, dim: true },
      { text: 'not', delayMs: 55, dim: true },
      { text: 'supposed', delayMs: 110, dim: true },
      { text: 'to', delayMs: 165, dim: true },
      { text: 'show', delayMs: 235 },
      { text: 'you', delayMs: 295 },
      { text: 'this...', delayMs: 355 },
    ],
  },
  {
    id: 'reveal',
    size: 'lg',
    inAtMs: 3040,
    outAtMs: 4120,
    words: [
      { text: 'But...', delayMs: 0, dim: true },
      { text: 'here', delayMs: 340 },
      { text: 'you', delayMs: 415 },
      { text: 'go', delayMs: 490, accentDot: true },
    ],
  },
];

const SPLIT_START_MS = 4120;
const COMPLETE_AFTER_SPLIT_MS = 900;
const MIN_SKIP_MS = 260;

export function LabIntroCurtain({
  runKey,
  onRevealStart,
  onComplete,
}: LabIntroCurtainProps) {
  const [activeBeat, setActiveBeat] = useState<number>(-1);
  const [beatPhase, setBeatPhase] = useState<'idle' | 'in' | 'out'>('idle');
  const [splitting, setSplitting] = useState(false);

  const startedAtRef = useRef(0);
  const splitRef = useRef(false);
  const timersRef = useRef<number[]>([]);
  const onRevealStartRef = useRef(onRevealStart);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onRevealStartRef.current = onRevealStart;
    onCompleteRef.current = onComplete;
  }, [onRevealStart, onComplete]);

  const clearScheduled = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const triggerSplit = useCallback(() => {
    if (splitRef.current) return;
    splitRef.current = true;
    clearScheduled();
    setBeatPhase('out');
    setSplitting(true);
    onRevealStartRef.current();
    const doneTimer = window.setTimeout(() => {
      onCompleteRef.current();
    }, COMPLETE_AFTER_SPLIT_MS);
    timersRef.current.push(doneTimer);
  }, [clearScheduled]);

  useEffect(() => {
    splitRef.current = false;
    startedAtRef.current = performance.now();
    clearScheduled();

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onRevealStartRef.current();
      onCompleteRef.current();
      return;
    }

    setActiveBeat(-1);
    setBeatPhase('idle');
    setSplitting(false);

    BEATS.forEach((beat, idx) => {
      timersRef.current.push(
        window.setTimeout(() => {
          setActiveBeat(idx);
          setBeatPhase('idle');
          // Trigger transition on the next frame so words start at translateY(112%)
          window.requestAnimationFrame(() => {
            window.requestAnimationFrame(() => {
              setBeatPhase('in');
            });
          });
        }, beat.inAtMs)
      );

      if (idx < BEATS.length - 1) {
        timersRef.current.push(
          window.setTimeout(() => {
            setBeatPhase('out');
          }, beat.outAtMs)
        );
      }
    });

    timersRef.current.push(
      window.setTimeout(() => {
        triggerSplit();
      }, SPLIT_START_MS)
    );

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') {
        if (performance.now() - startedAtRef.current >= MIN_SKIP_MS) {
          e.preventDefault();
          triggerSplit();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      clearScheduled();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [runKey, clearScheduled, triggerSplit]);

  const handleSkip = () => {
    if (performance.now() - startedAtRef.current < MIN_SKIP_MS) return;
    triggerSplit();
  };

  const currentBeat = activeBeat >= 0 ? BEATS[activeBeat] : null;

  return (
    <div
      onClick={handleSkip}
      aria-hidden="true"
      className={`lab-intro-curtain ${splitting ? 'lab-intro-curtain--splitting' : ''}`}
    >
      {/* Split obsidian shutters parting cleanly from the center horizon */}
      <div className="lab-intro-shutter lab-intro-shutter--top" />
      <div className="lab-intro-shutter lab-intro-shutter--bottom" />
      <div className="lab-intro-seam" />

      {currentBeat && (
        <p
          key={currentBeat.id}
          className={`lab-intro-headline ${
            currentBeat.size === 'md' ? 'lab-intro-headline--md' : ''
          }`}
        >
          {currentBeat.words.map((word, index) => (
            <span key={`${currentBeat.id}-${index}`} className="lab-intro-mask">
              <span
                className={`lab-intro-word ${word.dim ? 'lab-intro-word--dim' : ''} ${
                  beatPhase === 'in'
                    ? 'lab-intro-word--in'
                    : beatPhase === 'out'
                      ? 'lab-intro-word--out'
                      : ''
                }`}
                style={{
                  transitionDelay:
                    beatPhase === 'in'
                      ? `${word.delayMs}ms`
                      : beatPhase === 'out'
                        ? `${index * 24}ms`
                        : '0ms',
                }}
              >
                {word.text}
                {word.accentDot && <span className="text-[#FF4D1C]">.</span>}
              </span>
            </span>
          ))}
        </p>
      )}
    </div>
  );
}
