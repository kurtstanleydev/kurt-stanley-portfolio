import { useCallback, useEffect, useRef, useState } from 'react';

export interface LabIntroCurtainProps {
  /** Increments each time Lab opens to replay the title interlude. */
  runKey: number;
  /** Called the moment the curtain begins lifting so the hero beneath can choreograph its entrance. */
  onRevealStart: () => void;
  /** Called once the curtain has fully lifted off-screen so it can unmount. */
  onComplete: () => void;
}

const WORDS = ['Want', 'something', 'more?'] as const;

const WORDS_IN_MS = 160;
const LIFT_START_MS = 1360;
const COMPLETE_AFTER_LIFT_MS = 700;
const MIN_SKIP_MS = 260;

export function LabIntroCurtain({
  runKey,
  onRevealStart,
  onComplete,
}: LabIntroCurtainProps) {
  const [stage, setStage] = useState<'idle' | 'words-in' | 'lifting'>('idle');
  const startedAtRef = useRef(0);
  const liftedRef = useRef(false);
  const completeTimerRef = useRef<number | null>(null);
  const onRevealStartRef = useRef(onRevealStart);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onRevealStartRef.current = onRevealStart;
    onCompleteRef.current = onComplete;
  }, [onRevealStart, onComplete]);

  const startLift = useCallback(() => {
    if (liftedRef.current) return;
    liftedRef.current = true;
    setStage('lifting');
    onRevealStartRef.current();
    completeTimerRef.current = window.setTimeout(() => {
      onCompleteRef.current();
    }, COMPLETE_AFTER_LIFT_MS);
  }, []);

  useEffect(() => {
    liftedRef.current = false;
    startedAtRef.current = performance.now();

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onRevealStartRef.current();
      onCompleteRef.current();
      return;
    }

    setStage('idle');

    const wordsInTimer = window.setTimeout(() => {
      setStage('words-in');
    }, WORDS_IN_MS);

    const liftTimer = window.setTimeout(() => {
      startLift();
    }, LIFT_START_MS);

    return () => {
      window.clearTimeout(wordsInTimer);
      window.clearTimeout(liftTimer);
      if (completeTimerRef.current !== null) {
        window.clearTimeout(completeTimerRef.current);
        completeTimerRef.current = null;
      }
    };
  }, [runKey, startLift]);

  const handleSkip = () => {
    if (performance.now() - startedAtRef.current < MIN_SKIP_MS) return;
    startLift();
  };

  return (
    <div
      onClick={handleSkip}
      aria-hidden="true"
      className={`lab-intro-curtain ${stage === 'lifting' ? 'lab-intro-curtain--lifting' : ''}`}
    >
      <p className="lab-intro-headline">
        {WORDS.map((word, index) => (
          <span key={word} className="lab-intro-mask">
            <span
              className={`lab-intro-word ${
                stage === 'words-in'
                  ? 'lab-intro-word--in'
                  : stage === 'lifting'
                    ? 'lab-intro-word--out'
                    : ''
              }`}
              style={{
                transitionDelay:
                  stage === 'words-in'
                    ? `${index * 85}ms`
                    : stage === 'lifting'
                      ? `${index * 30}ms`
                      : '0ms',
              }}
            >
              {word}
            </span>
          </span>
        ))}
      </p>
    </div>
  );
}
