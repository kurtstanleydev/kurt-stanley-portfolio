import { useCallback, useEffect, useRef, useState } from 'react';

export type LabVaultPhase = 'sealing' | 'opening';

export interface LabVaultState {
  phase: LabVaultPhase;
  kicker: string;
  title: string;
}

export function useLabVaultTransition() {
  const [vault, setVault] = useState<LabVaultState | null>(null);
  const sealTimerRef = useRef<number | null>(null);
  const openTimerRef = useRef<number | null>(null);

  const clearVaultTimers = useCallback(() => {
    if (sealTimerRef.current !== null) {
      window.clearTimeout(sealTimerRef.current);
      sealTimerRef.current = null;
    }
    if (openTimerRef.current !== null) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearVaultTimers, [clearVaultTimers]);

  const runVaultSwap = useCallback(
    (
      kicker: string,
      title: string,
      onSwap: () => void,
      sealMs = 460,
      openMs = 720
    ) => {
      clearVaultTimers();
      setVault({ phase: 'sealing', kicker, title });
      sealTimerRef.current = window.setTimeout(() => {
        onSwap();
        setVault({ phase: 'opening', kicker, title });
        openTimerRef.current = window.setTimeout(() => setVault(null), openMs);
      }, sealMs);
    },
    [clearVaultTimers]
  );

  const sealVault = useCallback(
    (kicker: string, title: string) => {
      clearVaultTimers();
      setVault({ phase: 'sealing', kicker, title });
    },
    [clearVaultTimers]
  );

  const resetVault = useCallback(() => {
    clearVaultTimers();
    setVault(null);
  }, [clearVaultTimers]);

  return { vault, runVaultSwap, sealVault, resetVault };
}

export interface LabTransitionCurtainProps {
  phase: LabVaultPhase;
  kicker: string;
  title: string;
}

/**
 * Cinema-grade twin obsidian vault-shutter transition shared across:
 * - Lab -> 3D Spatial Exhibition (seal -> swap -> split open)
 * - 3D Spatial Exhibition -> Lab (seal -> swap -> split open)
 * - Lab / Exhibition -> Minimal Site (seal with seam lock -> glide upward to reveal Minimal Site)
 */
export function LabTransitionCurtain({
  phase,
  kicker,
  title,
}: LabTransitionCurtainProps) {
  return (
    <div aria-hidden="true" className={`lab-vault lab-vault--${phase}`}>
      <div className="lab-vault-shutter lab-vault-shutter--top" />
      <div className="lab-vault-shutter lab-vault-shutter--bottom" />
      <div className="lab-vault-seam" />

      <div className="lab-vault-caption">
        <span className="font-mono text-[10px] uppercase tracking-[0.28em] text-[#FF4D1C]">
          {kicker}
        </span>
        <span className="mt-2 block text-xl font-semibold tracking-[-0.03em] text-[#F4F2ED] sm:text-2xl">
          {title}
        </span>
      </div>
    </div>
  );
}
