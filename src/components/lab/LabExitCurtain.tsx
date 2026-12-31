import { useCallback, useEffect, useRef, useState } from 'react';

export interface LabExitCurtainProps {
  /** Called right after the obsidian shutters fully seal so Lab's background unmounts cleanly behind them. */
  onSealed: () => void;
  /** Called for per-word mechanical foley on "It looks good". */
  onWordReveal?: (wordIndex: number) => void;
  /** Called as each of the three sequential dots lands. */
  onDotReveal?: (dotIndex: number) => void;
  /** Called during the 1-second suspense beat before "right?". */
  onSuspenseSwell?: () => void;
  /** Called when "right?" lands with the blinking vermilion question mark. */
  onRightReveal?: () => void;
  /** Called as the shutters split back open to reveal the Minimal Site underneath. */
  onSplitStart?: () => void;
  /** Called once the split shutters have cleared the viewport so the portal unmounts. */
  onComplete: () => void;
}

const SEAL_DONE_MS = 430;
const LINE_IN_MS = 520;
const DOT_OFFSETS_MS = [660, 940, 1220] as const;
const RIGHT_AT_MS = LINE_IN_MS + 1220 + 1000; // Full 1.0s suspense pause after "..."
const SPLIT_AT_MS = RIGHT_AT_MS + 1750;
const COMPLETE_AFTER_SPLIT_MS = 860;
const MIN_SKIP_MS = 320;

const LEAD_WORDS = [
  { text: 'It', delayMs: 0 },
  { text: 'looks', delayMs: 150 },
  { text: 'good', delayMs: 310 },
] as const;

export function LabExitCurtain({
  onSealed,
  onWordReveal,
  onDotReveal,
  onSuspenseSwell,
  onRightReveal,
  onSplitStart,
  onComplete,
}: LabExitCurtainProps) {
  const [phase, setPhase] = useState<'sealing' | 'holding' | 'splitting'>('sealing');
  const [leadIn, setLeadIn] = useState(false);
  const [dotsShown, setDotsShown] = useState(0);
  const [rightIn, setRightIn] = useState(false);
  const [wordsOut, setWordsOut] = useState(false);

  const startedAtRef = useRef(0);
  const splitRef = useRef(false);
  const sealedRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  const cbRef = useRef({
    onSealed,
    onWordReveal,
    onDotReveal,
    onSuspenseSwell,
    onRightReveal,
    onSplitStart,
    onComplete,
  });
  cbRef.current = {
    onSealed,
    onWordReveal,
    onDotReveal,
    onSuspenseSwell,
    onRightReveal,
    onSplitStart,
    onComplete,
  };

  const clearAll = useCallback(() => {
    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current = [];
  }, []);

  const triggerSplit = useCallback(() => {
    if (splitRef.current) return;
    splitRef.current = true;
    clearAll();
    if (!sealedRef.current) {
      sealedRef.current = true;
      cbRef.current.onSealed();
    }
    setWordsOut(true);
    setPhase('splitting');
    cbRef.current.onSplitStart?.();
    timersRef.current.push(
      window.setTimeout(() => cbRef.current.onComplete(), COMPLETE_AFTER_SPLIT_MS)
    );
  }, [clearAll]);

  useEffect(() => {
    startedAtRef.current = performance.now();
    splitRef.current = false;
    sealedRef.current = false;
    clearAll();

    // 1. Shutters finish sealing over Lab -> unmount Lab stage cleanly underneath
    timersRef.current.push(
      window.setTimeout(() => {
        sealedRef.current = true;
        setPhase('holding');
        cbRef.current.onSealed();
      }, SEAL_DONE_MS)
    );

    // 2. "It looks good" rises word-by-word
    timersRef.current.push(
      window.setTimeout(() => {
        setLeadIn(true);
      }, LINE_IN_MS)
    );
    LEAD_WORDS.forEach((w, idx) => {
      timersRef.current.push(
        window.setTimeout(() => {
          cbRef.current.onWordReveal?.(idx);
        }, LINE_IN_MS + w.delayMs + 35)
      );
    });

    // 3. Sequential "..." dots appear one by one
    DOT_OFFSETS_MS.forEach((offset, idx) => {
      timersRef.current.push(
        window.setTimeout(() => {
          setDotsShown(idx + 1);
          cbRef.current.onDotReveal?.(idx);
        }, LINE_IN_MS + offset)
      );
    });

    // 4. Subtle suspense breath swell during the 1-second pause before "right?"
    timersRef.current.push(
      window.setTimeout(() => {
        cbRef.current.onSuspenseSwell?.();
      }, RIGHT_AT_MS - 540)
    );

    // 5. After 1 second -> "right?" with blinking vermilion question mark
    timersRef.current.push(
      window.setTimeout(() => {
        setRightIn(true);
        cbRef.current.onRightReveal?.();
      }, RIGHT_AT_MS)
    );

    // 6. Split shutters open over the Minimal Site
    timersRef.current.push(
      window.setTimeout(() => {
        triggerSplit();
      }, SPLIT_AT_MS)
    );

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'Escape') {
        if (performance.now() - startedAtRef.current >= MIN_SKIP_MS) {
          e.preventDefault();
          triggerSplit();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      clearAll();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [clearAll, triggerSplit]);

  const handleSkip = () => {
    if (performance.now() - startedAtRef.current < MIN_SKIP_MS) return;
    triggerSplit();
  };

  const tension = rightIn ? 3 : dotsShown > 0 ? 2 : leadIn ? 1 : 0;

  return (
    <div
      onClick={handleSkip}
      aria-hidden="true"
      data-tension={tension}
      className={`lab-exit-curtain lab-exit-curtain--${phase}`}
    >
      <div className="lab-exit-shutter lab-exit-shutter--top" />
      <div className="lab-exit-shutter lab-exit-shutter--bottom" />
      <div className="lab-intro-atmosphere" />
      <div className="lab-exit-seam" />

      <div
        className={`lab-exit-stack ${
          leadIn && !wordsOut ? 'lab-intro-headline--drift' : ''
        }`}
      >
        <p className="lab-intro-headline lab-exit-lead">
          {LEAD_WORDS.map((word, idx) => (
            <span key={word.text} className="lab-intro-mask">
              <span
                className={`lab-intro-word ${
                  wordsOut
                    ? 'lab-intro-word--out'
                    : leadIn
                      ? 'lab-intro-word--in'
                      : ''
                }`}
                style={{
                  transitionDelay: wordsOut ? `${idx * 28}ms` : `${word.delayMs}ms`,
                }}
              >
                {word.text}
                {idx === LEAD_WORDS.length - 1 && (
                  <span className="inline-flex">
                    {[0, 1, 2].map((d) => (
                      <span
                        key={d}
                        className={`lab-exit-dot ${dotsShown > d ? 'lab-exit-dot--in' : ''}`}
                      >
                        .
                      </span>
                    ))}
                  </span>
                )}
              </span>
            </span>
          ))}
        </p>

        <p className="lab-intro-headline lab-exit-reply">
          <span className="lab-intro-mask">
            <span
              className={`lab-intro-word ${
                wordsOut
                  ? 'lab-intro-word--out'
                  : rightIn
                    ? 'lab-intro-word--in'
                    : ''
              }`}
              style={{ transitionDelay: wordsOut ? '90ms' : '0ms' }}
            >
              right
              <span
                className={`lab-exit-qmark text-[#FF4D1C] ${
                  rightIn && !wordsOut ? 'lab-exit-qmark--blink' : ''
                }`}
              >
                ?
              </span>
            </span>
          </span>
        </p>
      </div>
    </div>
  );
}
