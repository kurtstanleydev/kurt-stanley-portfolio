import { useCallback, useEffect, useRef, useState } from 'react';

export interface LabIntroCurtainProps {
  /** Increments each time Lab opens to replay the slow-burn sequence. */
  runKey: number;
  /** Called as each of the 3 thriller text beats enters for synced cinema audio. */
  onBeat?: (beatIndex: number) => void;
  /** Called as each individual word rises from its baseline mask for tactile thriller foley. */
  onWordReveal?: (beatIndex: number, wordIndex: number, dimmed: boolean) => void;
  /** Called during the 760ms suspense pause right after "But..." for a tension vacuum swell. */
  onSuspenseSwell?: () => void;
  /** Called right as "here you go." lands after the "But..." suspense pause. */
  onBeatAccent?: () => void;
  /** Called the moment the vault shutters unlock so the hero + stage settle in sync. */
  onRevealStart: () => void;
  /** Called once the split shutters have cleared the viewport so the curtain unmounts. */
  onComplete: () => void;
}

interface IntroWord {
  text: string;
  delayMs: number;
  dim?: boolean;
  accentDot?: boolean;
}

interface IntroBeat {
  id: string;
  size: 'lg' | 'md';
  /** Tension level (1..3) subtly intensifies the dark ambient ember breath behind the text. */
  tension: 1 | 2 | 3;
  words: readonly IntroWord[];
  /** Delay from sequence start (ms) when this beat enters. */
  inAtMs: number;
  /** Delay from sequence start (ms) when this beat fades/slices into darkness. */
  outAtMs: number;
}

const BEATS: readonly IntroBeat[] = [
  {
    id: 'hook',
    size: 'lg',
    tension: 1,
    inAtMs: 650,
    outAtMs: 2450,
    words: [
      { text: 'Want', delayMs: 0 },
      { text: 'something', delayMs: 150 },
      { text: 'more?', delayMs: 330 },
    ],
  },
  {
    id: 'secret',
    size: 'md',
    tension: 2,
    inAtMs: 2880,
    outAtMs: 5200,
    words: [
      { text: "I'm", delayMs: 0, dim: true },
      { text: 'not', delayMs: 110, dim: true },
      { text: 'supposed', delayMs: 220, dim: true },
      { text: 'to', delayMs: 340, dim: true },
      { text: 'show', delayMs: 640 },
      { text: 'you', delayMs: 790 },
      { text: 'this...', delayMs: 950 },
    ],
  },
  {
    id: 'reveal',
    size: 'lg',
    tension: 3,
    inAtMs: 5720,
    outAtMs: 7520,
    words: [
      { text: 'But...', delayMs: 0, dim: true },
      { text: 'here', delayMs: 760 },
      { text: 'you', delayMs: 910 },
      { text: 'go', delayMs: 1080, accentDot: true },
    ],
  },
];

const SPLIT_START_MS = 7520;
const COMPLETE_AFTER_SPLIT_MS = 1320;
const MIN_SKIP_MS = 300;

export function LabIntroCurtain({
  runKey,
  onBeat,
  onWordReveal,
  onSuspenseSwell,
  onBeatAccent,
  onRevealStart,
  onComplete,
}: LabIntroCurtainProps) {
  const [activeBeat, setActiveBeat] = useState<number>(-1);
  const [beatPhase, setBeatPhase] = useState<'idle' | 'in' | 'out'>('idle');
  const [splitting, setSplitting] = useState(false);

  const startedAtRef = useRef(0);
  const splitRef = useRef(false);
  const timersRef = useRef<number[]>([]);
  const onBeatRef = useRef(onBeat);
  const onWordRevealRef = useRef(onWordReveal);
  const onSuspenseSwellRef = useRef(onSuspenseSwell);
  const onBeatAccentRef = useRef(onBeatAccent);
  const onRevealStartRef = useRef(onRevealStart);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onBeatRef.current = onBeat;
    onWordRevealRef.current = onWordReveal;
    onSuspenseSwellRef.current = onSuspenseSwell;
    onBeatAccentRef.current = onBeatAccent;
    onRevealStartRef.current = onRevealStart;
    onCompleteRef.current = onComplete;
  }, [onBeat, onWordReveal, onSuspenseSwell, onBeatAccent, onRevealStart, onComplete]);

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
          onBeatRef.current?.(idx);
          window.requestAnimationFrame(() => {
            window.requestAnimationFrame(() => {
              setBeatPhase('in');
            });
          });
        }, beat.inAtMs)
      );

      // Schedule crisp per-word cinema micro-foley synced to each word's baseline rise
      beat.words.forEach((word, wIdx) => {
        timersRef.current.push(
          window.setTimeout(() => {
            onWordRevealRef.current?.(idx, wIdx, Boolean(word.dim));
          }, beat.inAtMs + word.delayMs + 40)
        );
      });

      if (idx === BEATS.length - 1) {
        // Suspense reverse-breath vacuum swell during the 760ms silence after "But..."
        timersRef.current.push(
          window.setTimeout(() => {
            onSuspenseSwellRef.current?.();
          }, beat.inAtMs + 220)
        );
        timersRef.current.push(
          window.setTimeout(() => {
            onBeatAccentRef.current?.();
          }, beat.inAtMs + 760)
        );
      }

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
  const tension = splitting ? 3 : (currentBeat?.tension ?? 0);

  return (
    <div
      onClick={handleSkip}
      aria-hidden="true"
      data-tension={tension}
      className={`lab-intro-curtain ${splitting ? 'lab-intro-curtain--splitting' : ''}`}
    >
      {/* Heavy obsidian vault shutters parting from the center horizon */}
      <div className="lab-intro-shutter lab-intro-shutter--top" />
      <div className="lab-intro-shutter lab-intro-shutter--bottom" />

      {/* Subtle living darkroom pulse that builds tension across beats */}
      <div className="lab-intro-atmosphere" />

      {/* Center slit of light cracking open right before the shutters part */}
      <div className="lab-intro-seam" />

      {currentBeat && (
        <p
          key={currentBeat.id}
          className={`lab-intro-headline ${
            currentBeat.size === 'md' ? 'lab-intro-headline--md' : ''
          } ${beatPhase === 'in' ? 'lab-intro-headline--drift' : ''}`}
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
                        ? `${index * 32}ms`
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
