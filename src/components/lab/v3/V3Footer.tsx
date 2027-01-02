import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowUpRight, Check, Copy, Mail } from 'lucide-react';
import type { PortfolioData } from '../../../data/portfolio';
import { safeHref } from '../../../utils/url';
import { LabMagnetic } from '../LabMagnetic';
import { DecodeMonoText, KineticRollText } from '../labKinetic';

export interface V3FooterProps {
  contact: PortfolioData['contact'];
  onBackToLabV2: () => void;
  onEnterExhibition: () => void;
  onExitMinimal: () => void;
  onFluidKick?: (clientX: number, clientY: number, power?: number) => void;
  onCopyChime: () => void;
  onTickSound: () => void;
}

/**
 * Edition v3 Signature Electric Cobalt Monument Footer:
 * Strictly single-viewport on desktop/laptop, zero redundant micro-labels or bottom telemetry strip.
 */
export function V3Footer({
  contact,
  onBackToLabV2,
  onEnterExhibition,
  onExitMinimal,
  onFluidKick,
  onCopyChime,
  onTickSound,
}: V3FooterProps) {
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(contact.email);
      setCopied(true);
      onCopyChime();
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => {
        setCopied(false);
        copyTimerRef.current = null;
      }, 2400);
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
    <footer
      id="v3-footer"
      data-v3-chapter="footer"
      className="relative flex min-h-[100svh] flex-col justify-between px-4 pt-24 text-[#F7F6F2] sm:px-10 sm:pt-28 md:h-[100svh] lg:px-14"
      style={{ paddingBottom: 'calc(28px + env(safe-area-inset-bottom, 0px))' }}
    >
      {/* Subtle Cobalt Legibility Cushion strictly along top & bottom text bands (keeps center 3D window razor-vivid) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 lg:hidden"
        style={{
          background:
            'linear-gradient(180deg, rgba(19, 50, 230, 0.56) 0%, transparent 32%, transparent 58%, rgba(19, 50, 230, 0.72) 100%)',
        }}
      />

      {/* Zone 1 (Top): Asymmetric Headline Stage */}
      <div
        data-v3-reveal
        className="mx-auto grid w-full max-w-[96rem] grid-cols-1 gap-6 md:grid-cols-12 md:items-end"
      >
        <div className="v3-scroll-reveal md:col-span-8 lg:col-span-7">
          <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.24em] text-white/80 sm:text-[11px]">
            <DecodeMonoText text="03 — Start a Conversation" />
          </p>
          <h2 className="text-[clamp(2.85rem,12vw,8rem)] leading-[0.87] font-bold tracking-[-0.058em] text-[#F7F6F2] uppercase sm:text-[clamp(3.2rem,min(8.2vw,11svh),8rem)]">
            Let&apos;s work
            <br />
            together<span className="text-[#FF4D1C]">.</span>
          </h2>
          <p className="mt-3.5 max-w-[42ch] text-sm leading-relaxed text-white/88 sm:mt-4 sm:text-[15px]">
            {contact.subtext}
          </p>
        </div>
        <div className="hidden md:col-span-4 md:block lg:col-span-5" aria-hidden="true" />
      </div>

      {/* Zone 2 (Mobile & Portrait Tablet Center): Unobstructed Cobalt 3D Sculptural Showcase Window */}
      <div className="min-h-[24svh] flex-1 lg:hidden" aria-hidden="true" />

      {/* Zone 3 (Bottom on Mobile, Middle + Bottom on Desktop): Interactive Email Band + Crisp Links */}
      <div className="mx-auto flex w-full max-w-[96rem] flex-col gap-6 lg:contents">
      {/* Middle Signature Full-Width Interactive Email Band */}
      <div className="relative mx-auto w-full max-w-[96rem]">
        <span
          data-v3-hairline
          aria-hidden="true"
          className="v3-hairline-draw pointer-events-none absolute top-0 right-0 left-0 h-px bg-white/25"
        />
        <span
          data-v3-hairline
          aria-hidden="true"
          className="v3-hairline-draw pointer-events-none absolute right-0 bottom-0 left-0 h-px bg-white/25"
        />
        <div className="flex flex-col justify-between gap-4 py-5 sm:flex-row sm:items-center sm:py-7">
          <button
            type="button"
            onMouseEnter={(e) => onFluidKick?.(e.clientX, e.clientY, 0.55)}
            onClick={(e) => {
              onFluidKick?.(e.clientX, e.clientY, 0.95);
              handleCopy();
            }}
            aria-label={copied ? 'Email copied to clipboard' : `Copy ${contact.email}`}
            className="group flex min-w-0 flex-1 items-center gap-3 text-left transition-transform duration-200 active:scale-[0.99]"
          >
            <span className="truncate text-[clamp(1.02rem,4.3vw,2.7rem)] font-semibold tracking-[-0.04em] text-[#F7F6F2] transition-transform duration-200 group-hover:translate-x-1.5 sm:text-[clamp(1.25rem,3.1vw,2.7rem)]">
              {contact.email}
            </span>
          </button>

          <div className="flex shrink-0 items-center gap-2.5">
            <LabMagnetic strength={0.2} className="flex-1 sm:flex-initial">
              <button
                type="button"
                onClick={(e) => {
                  onFluidKick?.(e.clientX, e.clientY, 0.9);
                  handleCopy();
                }}
                className={`group inline-flex h-12 w-full items-center justify-center gap-2 rounded-full px-5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] transition-[background-color,color,transform] duration-200 active:scale-[0.95] sm:h-11 sm:w-auto ${
                  copied
                    ? 'bg-[#FF4D1C] text-[#070709]'
                    : 'bg-[#F7F6F2] text-[#09090C] hover:bg-white'
                }`}
              >
                <span aria-live="polite" className="inline-flex items-center gap-2">
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <KineticRollText text="Copy Email" />
                    </>
                  )}
                </span>
              </button>
            </LabMagnetic>

            <LabMagnetic strength={0.2}>
              <a
                href={`mailto:${contact.email}`}
                onClick={onTickSound}
                aria-label="Open default mail app"
                title="Open Mail"
                className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-white/30 text-[#F7F6F2] transition-[background-color,transform] duration-150 hover:bg-white/15 active:scale-95 sm:h-11 sm:w-11"
              >
                <Mail className="h-4 w-4" aria-hidden="true" />
              </a>
            </LabMagnetic>
          </div>
        </div>
      </div>

      {/* Bottom Clean Row — Single-Line Socials & Single-Line Dimension Switchers across all viewports */}
      <div className="mx-auto flex w-full max-w-[96rem] flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center justify-between gap-2 sm:justify-start sm:gap-6">
          {socials.map((item) => (
            <a
              key={item.label}
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
              onClick={onTickSound}
              className="group inline-flex min-h-[40px] items-center gap-1 font-mono text-[10px] uppercase tracking-[0.1em] whitespace-nowrap text-[#F7F6F2] transition-opacity hover:opacity-100 active:opacity-75 sm:gap-1.5 sm:text-xs sm:tracking-[0.14em]"
            >
              <KineticRollText text={item.label} />
              <ArrowUpRight
                className="h-3 w-3 opacity-70 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100 sm:h-3.5 sm:w-3.5"
                aria-hidden="true"
              />
            </a>
          ))}
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-white/18 pt-3 sm:justify-start sm:gap-4 lg:justify-end lg:border-t-0 lg:pt-0">
          <button
            type="button"
            onClick={() => {
              onTickSound();
              onEnterExhibition();
            }}
            className="group relative inline-flex min-h-[40px] items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.1em] whitespace-nowrap text-[#F7F6F2] transition-transform duration-150 active:scale-[0.96] sm:text-xs sm:tracking-[0.14em]"
          >
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#FF4D1C]" aria-hidden="true" />
            <span className="border-b border-white/40 pb-0.5 transition-colors group-hover:border-white">
              3D Exhibition
            </span>
            <ArrowUpRight
              className="h-3 w-3 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 sm:h-3.5 sm:w-3.5"
              aria-hidden="true"
            />
          </button>

          <span className="font-mono text-[10px] text-white/30 select-none sm:text-xs" aria-hidden="true">
            /
          </span>

          <button
            type="button"
            onClick={() => {
              onTickSound();
              onBackToLabV2();
            }}
            className="group inline-flex min-h-[40px] items-center gap-1 font-mono text-[10px] uppercase tracking-[0.1em] whitespace-nowrap text-white/85 transition-[color,transform] duration-150 hover:text-white active:scale-[0.96] sm:gap-1.5 sm:text-xs sm:tracking-[0.14em]"
          >
            <ArrowLeft
              className="h-3 w-3 shrink-0 opacity-75 transition-transform duration-200 group-hover:-translate-x-0.5 group-hover:opacity-100 sm:h-3.5 sm:w-3.5"
              aria-hidden="true"
            />
            <span>Lab v2</span>
          </button>

          <span className="font-mono text-[10px] text-white/30 select-none sm:text-xs" aria-hidden="true">
            /
          </span>

          <button
            type="button"
            onClick={onExitMinimal}
            className="inline-flex min-h-[40px] items-center font-mono text-[10px] uppercase tracking-[0.1em] whitespace-nowrap text-white/80 transition-[color,transform] duration-150 hover:text-white active:scale-[0.96] sm:text-xs sm:tracking-[0.14em]"
          >
            Minimal v1
          </button>
        </div>
      </div>
      </div>
    </footer>
  );
}
