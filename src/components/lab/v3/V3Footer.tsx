import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowUpRight, Check, Copy, Mail } from 'lucide-react';
import type { PortfolioData } from '../../../data/portfolio';
import { safeHref } from '../../../utils/url';
import { LabMagnetic } from '../LabMagnetic';

export interface V3FooterProps {
  contact: PortfolioData['contact'];
  onBackToLabV2: () => void;
  onEnterExhibition: () => void;
  onExitMinimal: () => void;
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
      className="relative flex min-h-[100svh] flex-col justify-between px-5 pt-28 pb-10 text-[#F7F6F2] sm:px-10 md:h-[100svh] md:pt-28 md:pb-12 lg:px-14"
    >
      {/* Top Asymmetric Stage: Headline left, open pocket right for floating 3D cobalt sculptures */}
      <div className="mx-auto grid w-full max-w-[1440px] grid-cols-1 gap-6 md:grid-cols-12 md:items-end">
        <div className="md:col-span-7">
          <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.24em] text-white/75 sm:text-[11px]">
            03 — Start a Conversation
          </p>
          <h2 className="text-[clamp(2.9rem,min(8.2vw,11svh),8rem)] leading-[0.88] font-bold tracking-[-0.058em] text-[#F7F6F2] uppercase">
            Let&apos;s work
            <br />
            together<span className="text-[#FF4D1C]">.</span>
          </h2>
          <p className="mt-4 max-w-[44ch] text-sm leading-relaxed text-white/80 sm:text-[15px]">
            {contact.subtext}
          </p>
        </div>
        <div className="hidden md:col-span-5 md:block" aria-hidden="true" />
      </div>

      {/* Middle Signature Full-Width Interactive Email Band */}
      <div className="mx-auto my-8 w-full max-w-[1440px] md:my-0">
        <div className="flex flex-col justify-between gap-4 border-y border-white/25 py-5 sm:flex-row sm:items-center sm:py-7">
          <button
            type="button"
            onClick={handleCopy}
            aria-label={copied ? 'Email copied to clipboard' : `Copy ${contact.email}`}
            className="group flex min-w-0 flex-1 items-center gap-3 text-left transition-transform duration-200 active:scale-[0.99]"
          >
            <span className="truncate text-[clamp(1.1rem,3.1vw,2.7rem)] font-semibold tracking-[-0.04em] text-[#F7F6F2] transition-transform duration-200 group-hover:translate-x-1.5">
              {contact.email}
            </span>
          </button>

          <div className="flex shrink-0 items-center gap-2.5">
            <LabMagnetic strength={0.2}>
              <button
                type="button"
                onClick={handleCopy}
                className={`inline-flex h-11 items-center gap-2 rounded-full px-5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] transition-[background-color,color,transform] duration-200 active:scale-[0.95] ${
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
                      <span>Copy Email</span>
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
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/30 text-[#F7F6F2] transition-[background-color,transform] duration-150 hover:bg-white/15 active:scale-95"
              >
                <Mail className="h-4 w-4" aria-hidden="true" />
              </a>
            </LabMagnetic>
          </div>
        </div>
      </div>

      {/* Bottom Clean Row — Social Links Left, Switch Pills Right (zero redundant labels) */}
      <div className="mx-auto flex w-full max-w-[1440px] flex-col justify-between gap-5 md:flex-row md:items-center">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          {socials.map((item) => (
            <a
              key={item.label}
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
              onClick={onTickSound}
              className="group inline-flex min-h-[34px] items-center gap-1.5 font-mono text-xs uppercase tracking-[0.14em] text-[#F7F6F2] transition-opacity hover:opacity-100 active:opacity-75"
            >
              <span>{item.label}</span>
              <ArrowUpRight
                className="h-3.5 w-3.5 opacity-70 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100"
                aria-hidden="true"
              />
            </a>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 md:justify-end">
          <button
            type="button"
            onClick={() => {
              onTickSound();
              onEnterExhibition();
            }}
            className="group relative inline-flex min-h-[34px] items-center gap-1.5 font-mono text-xs font-medium uppercase tracking-[0.14em] text-[#F7F6F2] transition-transform duration-150 active:scale-[0.96]"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[#FF4D1C]" aria-hidden="true" />
            <span className="border-b border-white/40 pb-0.5 transition-colors group-hover:border-white">
              3D Exhibition
            </span>
            <ArrowUpRight
              className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              aria-hidden="true"
            />
          </button>

          <span className="font-mono text-xs text-white/30 select-none" aria-hidden="true">
            /
          </span>

          <button
            type="button"
            onClick={() => {
              onTickSound();
              onBackToLabV2();
            }}
            className="group inline-flex min-h-[34px] items-center gap-1.5 font-mono text-xs uppercase tracking-[0.14em] text-white/80 transition-[color,transform] duration-150 hover:text-white active:scale-[0.96]"
          >
            <ArrowLeft
              className="h-3.5 w-3.5 opacity-75 transition-transform duration-200 group-hover:-translate-x-0.5 group-hover:opacity-100"
              aria-hidden="true"
            />
            <span>Lab v2</span>
          </button>

          <span className="font-mono text-xs text-white/30 select-none" aria-hidden="true">
            /
          </span>

          <button
            type="button"
            onClick={onExitMinimal}
            className="inline-flex min-h-[34px] items-center font-mono text-xs uppercase tracking-[0.14em] text-white/75 transition-[color,transform] duration-150 hover:text-white active:scale-[0.96]"
          >
            Minimal v1
          </button>
        </div>
      </div>
    </footer>
  );
}
