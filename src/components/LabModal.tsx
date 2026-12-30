import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { FlaskConical, X } from 'lucide-react';

export interface LabModalProps {
  open: boolean;
  onClose: () => void;
}

export function LabModal({ open, onClose }: LabModalProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="lab-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-zinc-950/45 backdrop-blur-xs transition-opacity dark:bg-black/70"
      />

      <div className="relative z-10 flex w-full max-w-3xl flex-col overflow-hidden rounded-lg bg-[#FCFCFB] text-zinc-950 ring-1 ring-zinc-950/[0.12] [box-shadow:var(--palette-shadow)] dark:bg-[#111113] dark:text-zinc-50 dark:ring-white/[0.12]">
        <header className="flex items-center justify-between gap-3 border-b border-zinc-950/[0.08] px-4 py-3 sm:px-5 dark:border-white/[0.09]">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-zinc-950/[0.05] text-zinc-900 ring-1 ring-zinc-950/[0.09] dark:bg-white/[0.06] dark:text-zinc-100 dark:ring-white/[0.1]">
              <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <div className="flex items-baseline gap-2.5">
              <h2
                id="lab-modal-title"
                className="text-sm font-medium tracking-[-0.015em] text-zinc-950 dark:text-zinc-50"
              >
                Lab
              </h2>
              <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500 dark:text-zinc-400">
                Experimental
              </span>
            </div>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close Lab"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-zinc-950/[0.05] hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/[0.08] dark:hover:text-zinc-50"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>

        <div className="p-4 sm:p-5">
          <div className="relative flex min-h-[340px] flex-col items-center justify-center overflow-hidden rounded-md bg-zinc-950/[0.02] px-6 py-12 text-center ring-1 ring-zinc-950/[0.08] sm:min-h-[420px] dark:bg-[#09090B] dark:ring-white/[0.09]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-40 [background-image:linear-gradient(to_right,var(--hairline)_1px,transparent_1px),linear-gradient(to_bottom,var(--hairline)_1px,transparent_1px)] [background-size:36px_36px]"
            />
            <div className="relative z-10 max-w-sm space-y-2">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-zinc-500 dark:text-zinc-400">
                Slot 01 · Standby
              </p>
              <p className="text-base font-medium tracking-[-0.02em] text-zinc-950 dark:text-zinc-100">
                Sandbox ready for the next experiment.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
