import { useEffect, useRef, useState, type RefObject } from 'react';
import { ArrowDown, ArrowLeft, ArrowUpRight, Check, Copy } from 'lucide-react';
import type { PortfolioData } from '../../data/portfolio';
import { safeHref } from '../../utils/url';
import { LabMagnetic } from './LabMagnetic';

export interface LabClosingStageProps {
  contact: PortfolioData['contact'];
  overscrollBarRef: RefObject<HTMLSpanElement | null>;
  overscrollLabelRef: RefObject<HTMLSpanElement | null>;
  mobileOverscrollBarRef: RefObject<HTMLSpanElement | null>;
  mobileOverscrollLabelRef: RefObject<HTMLSpanElement | null>;
  onEnterWorld: () => void;
  onEnterV3?: () => void;
  onExitLab: (e?: React.MouseEvent<HTMLButtonElement>) => void;
  onCopyChime?: () => void;
  onTickSound?: () => void;
}

export function LabClosingStage({
  contact,
  overscrollBarRef,
  overscrollLabelRef,
  mobileOverscrollBarRef,
  mobileOverscrollLabelRef,
  onEnterWorld,
  onEnterV3,
  onExitLab,
  onCopyChime,
  onTickSound,
}: LabClosingStageProps) {
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(contact.email);
      setCopied(true);
      onCopyChime?.();
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => {
        setCopied(false);
        copyTimerRef.current = null;
      }, 2200);
    } catch {
      window.location.href = `mailto:${contact.email}`;
    }
  };

  const socials = [
    { label: 'GitHub', href: safeHref(contact.githubUrl) },
    { label: 'LinkedIn', href: safeHref(contact.linkedinUrl) },
    { label: 'Facebook', href: safeHref(contact.facebookUrl) },
    { label: 'Instagram', href: safeHref(contact.instagramUrl) },
  ].filter((item): item is { label: string; href: string } => Boolean(item.href));

  return (
    <footer id="lab-contact" data-lab-chapter="contact" className="relative">
      {/* MOBILE & PORTRAIT TABLET MONUMENT CLOSING STAGE */}
      <div
        className="mx-auto flex min-h-[100svh] max-w-[680px] flex-col justify-between px-5 pt-[70px] sm:px-10 sm:pt-24 lg:hidden"
        style={{ paddingBottom: 'calc(84px + env(safe-area-inset-bottom, 0px))' }}
      >
        <div>
          <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.2em] text-[#8A8882] sm:mb-3 sm:text-[11px]">
            <span className="text-[#FF4D1C]">03</span> — Contact
          </p>

          <h2
            data-lab-reveal
            className="lab-text-mask max-w-[12ch] text-[clamp(2.25rem,10vw,4.6rem)] leading-[0.94] font-semibold tracking-[-0.05em] text-[#F4F2ED]"
          >
            <span className="lab-scroll-reveal block">
              Let&apos;s build something built to last
              <span className="text-[#FF4D1C]">.</span>
            </span>
          </h2>

          <p className="mt-3 max-w-[38ch] text-[13.5px] leading-relaxed text-[#D0CCC4] sm:mt-4 sm:text-base">
            {contact.subtext}
          </p>
        </div>

        {/* Centered Signature Vermilion Orb Flanked by Hairlines */}
        <div className="my-5 flex items-center gap-4 sm:my-10">
          <span className="h-px flex-1 bg-white/[0.14]" aria-hidden="true" />
          <button
            type="button"
            onClick={handleCopyEmail}
            aria-label={copied ? 'Email copied to clipboard' : `Copy ${contact.email}`}
            className={`lab-orb-cta shrink-0 ${copied ? 'lab-orb-cta--copied' : ''}`}
          >
            <span
              aria-live="polite"
              className="relative z-10 flex flex-col items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em]"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4 opacity-85" aria-hidden="true" />
                  <span>Copy Email</span>
                </>
              )}
            </span>
          </button>
          <span className="h-px flex-1 bg-white/[0.14]" aria-hidden="true" />
        </div>

        {/* Clean Editorial Links — Zero Pill Box Clutter */}
        <div className="space-y-3.5 sm:space-y-5">
          <a
            href={`mailto:${contact.email}`}
            className="flex items-center justify-between border-y border-white/[0.11] py-3 font-mono text-xs text-[#F4F2ED] active:opacity-75 sm:py-3.5"
          >
            <span className="truncate">{contact.email}</span>
            <ArrowUpRight className="h-4 w-4 shrink-0 text-[#FF4D1C]" aria-hidden="true" />
          </a>

          <div className="flex items-center justify-between gap-2">
            {socials.map((item) => (
              <a
                key={item.label}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[34px] items-center gap-1 font-mono text-[10px] uppercase tracking-[0.1em] text-[#C8C4BC] active:text-white"
              >
                <span>{item.label}</span>
                <ArrowUpRight className="h-2.5 w-2.5 opacity-60" aria-hidden="true" />
              </a>
            ))}
          </div>

          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={onExitLab}
              className="group inline-flex min-h-[34px] items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.15em] text-[#9E9B94] transition-colors active:text-white"
            >
              <ArrowLeft className="h-3 w-3 text-[#FF4D1C]" aria-hidden="true" />
              <span>Minimal Site</span>
            </button>

            {onEnterV3 && (
              <button
                type="button"
                onClick={() => {
                  onTickSound?.();
                  onEnterV3();
                }}
                className="inline-flex min-h-[34px] items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.15em] text-[#D4D0C8] transition-colors active:text-white"
              >
                <span className="border-b border-white/25 pb-0.5">Edition v3</span>
                <ArrowUpRight className="h-3 w-3 text-[#FF4D1C]" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Tactile Architectural 3D Exhibition Portal Card */}
          <button
            type="button"
            onClick={() => {
              onTickSound?.();
              onEnterWorld();
            }}
            className="group relative block w-full overflow-hidden rounded-xl border border-white/[0.14] bg-[#0B0B0F]/76 px-3.5 py-3 text-left shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] backdrop-blur-md transition-[border-color,transform] duration-150 active:scale-[0.985]"
          >
            <div className="absolute inset-x-0 top-0 h-[2px] overflow-hidden bg-white/[0.08]">
              <span
                ref={mobileOverscrollBarRef}
                className="block h-full w-full origin-left bg-[#FF4D1C]"
                style={{ transform: 'scaleX(0)' }}
              />
            </div>
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <span className="block font-mono text-[9px] uppercase tracking-[0.18em] text-[#8E8B84] sm:text-[9.5px]">
                  <span className="text-[#FF4D1C]">04</span> — Walkable Spatial Gallery
                </span>
                <span className="mt-0.5 block truncate text-[13px] font-medium tracking-[-0.015em] text-[#F4F2ED] sm:text-sm">
                  Pull up or tap — 3D Exhibition
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span
                  ref={mobileOverscrollLabelRef}
                  className="font-mono text-[10px] text-[#FF4D1C] tabular-nums"
                >
                  00%
                </span>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/[0.14] bg-white/[0.05] text-[#F4F2ED]">
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#FF4D1C]" aria-hidden="true" />
                </span>
              </div>
            </div>
          </button>
        </div>
      </div>

      {/* DESKTOP CLOSING STAGE — owns the full viewport cleanly across laptop, 1440p, and ultrawide */}
      <div className="hidden min-h-[100svh] flex-col justify-between px-10 pt-[84px] pb-5 lg:flex lg:px-14 lg:pb-7">
        <div className="mx-auto my-auto flex w-full max-w-[1440px] flex-col justify-between gap-10 py-6 2xl:gap-14">
        <div className="w-full">
          <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.2em] text-[#8A8882]">
            <span className="text-[#FF4D1C]">05</span> — Contact
          </p>

          <h2
            data-lab-reveal
            className="lab-text-mask max-w-[13ch] text-[clamp(2.6rem,min(7.5vw,10.2svh),6.4rem)] leading-[0.96] font-semibold tracking-[-0.05em] text-[#F4F2ED]"
          >
            <span className="lab-scroll-reveal block">
              Let&apos;s build something built to last
              <span className="text-[#FF4D1C]">.</span>
            </span>
          </h2>
        </div>

        {/* Dennis Snellenberg signature hairline bisected by circular magnetic orb */}
        <div className="relative flex min-h-[148px] w-full items-center">
          <div
            data-lab-hairline
            className="lab-hairline-draw h-px w-full bg-white/[0.16]"
            aria-hidden="true"
          />
          <div className="absolute right-12 lg:right-16">
            <LabMagnetic strength={0.38} innerStrength={0.2}>
              <button
                type="button"
                onClick={handleCopyEmail}
                aria-label={copied ? 'Email copied to clipboard' : `Copy ${contact.email}`}
                className={`lab-orb-cta group ${copied ? 'lab-orb-cta--copied' : ''}`}
              >
                <span
                  aria-live="polite"
                  className="relative z-10 flex flex-col items-center gap-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.14em]"
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4 opacity-80" aria-hidden="true" />
                      <span>Copy Email</span>
                    </>
                  )}
                </span>
              </button>
            </LabMagnetic>
          </div>
        </div>

        <div className="flex w-full items-end justify-between gap-8">
          <div>
            <p className="max-w-[46ch] text-[15px] leading-relaxed text-[#A8A49C] lg:text-base">
              {contact.subtext}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-4">
              <LabMagnetic strength={0.2}>
                <a
                  href={`mailto:${contact.email}`}
                  className="lab-pill-btn lab-pill-btn--ghost"
                >
                  <span className="relative z-10 inline-flex items-center gap-2 font-mono text-xs">
                    <span>{contact.email}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </a>
              </LabMagnetic>

              <LabMagnetic strength={0.2}>
                <button
                  type="button"
                  onClick={onExitLab}
                  className="group inline-flex min-h-[38px] items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.16em] text-[#9E9B94] transition-[color,transform] duration-150 hover:text-[#F4F2ED] active:scale-[0.96]"
                >
                  <ArrowLeft
                    className="h-3.5 w-3.5 text-[#FF4D1C] transition-transform duration-200 group-hover:-translate-x-0.5"
                    aria-hidden="true"
                  />
                  <span>Minimal Site</span>
                </button>
              </LabMagnetic>

              {onEnterV3 && (
                <>
                  <span className="h-3 w-px bg-white/[0.14]" aria-hidden="true" />
                  <LabMagnetic strength={0.2}>
                    <button
                      type="button"
                      onClick={() => {
                        onTickSound?.();
                        onEnterV3();
                      }}
                      className="group inline-flex min-h-[38px] items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.16em] text-[#D4D0C8] transition-[color,transform] duration-150 hover:text-white active:scale-[0.96]"
                    >
                      <span className="border-b border-white/25 pb-0.5 transition-colors group-hover:border-[#FF4D1C]">
                        Edition v3
                      </span>
                      <ArrowUpRight
                        className="h-3.5 w-3.5 text-[#FF4D1C] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                        aria-hidden="true"
                      />
                    </button>
                  </LabMagnetic>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            {socials.map((item) => (
              <LabMagnetic key={item.label} strength={0.2}>
                <a
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => onTickSound?.()}
                  className="group inline-flex min-h-[38px] items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.16em] text-[#B8B4AC] transition-[color,transform] duration-150 hover:text-[#F4F2ED] active:scale-[0.96]"
                >
                  <span>{item.label}</span>
                  <ArrowUpRight
                    className="h-3.5 w-3.5 opacity-55 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#FF4D1C] group-hover:opacity-100"
                    aria-hidden="true"
                  />
                </a>
              </LabMagnetic>
            ))}
          </div>
        </div>
        </div>

        {/* Desktop Lusion-Style Overscroll Tension Rail into Proving Ground */}
        <div className="mx-auto mt-6 w-full max-w-[1440px]">
          <div className="h-[2px] w-full overflow-hidden bg-white/[0.09]">
            <span
              ref={overscrollBarRef}
              className="block h-full w-full origin-left bg-[#FF4D1C]"
              style={{ transform: 'scaleX(0)' }}
            />
          </div>
          <div className="mt-2.5 flex items-center justify-between gap-4">
            <div className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-[#8A8882]">
              <ArrowDown className="lab-overscroll-arrow h-3 w-3 text-[#FF4D1C]" aria-hidden="true" />
              <span>Keep scrolling past the end — Infinite 3D Exhibition</span>
            </div>

            <div className="flex items-center gap-4">
              <span
                ref={overscrollLabelRef}
                className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#FF4D1C] tabular-nums"
              >
                00%
              </span>
              <button
                type="button"
                onClick={() => {
                  onTickSound?.();
                  onEnterWorld();
                }}
                className="group inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.18em] text-[#C8C4BC] transition-[color,transform] duration-150 hover:text-[#F4F2ED] active:scale-[0.96]"
              >
                <span>Enter</span>
                <ArrowUpRight
                  className="h-3 w-3 text-[#FF4D1C] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
