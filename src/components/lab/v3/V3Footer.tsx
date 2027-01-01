import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowUpRight, Check, Compass, Copy, Layers } from 'lucide-react';
import type { PortfolioData } from '../../../data/portfolio';
import { safeHref } from '../../../utils/url';
import { LabMagnetic } from '../LabMagnetic';

export interface V3FooterProps {
  profile: PortfolioData['profile'];
  contact: PortfolioData['contact'];
  onBackToLabV2: () => void;
  onEnterExhibition: () => void;
  onExitMinimal: () => void;
  onCopyChime: () => void;
  onTickSound: () => void;
}

function getManilaTime(): string {
  try {
    return new Intl.DateTimeFormat('en-PH', {
      timeZone: 'Asia/Manila',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(new Date());
  } catch {
    return '--:--:--';
  }
}

/**
 * Edition v3 Signature Electric Cobalt Architectural Footer (100% distinct from Lab v2):
 * Full-bleed Lusion royal cobalt takeover with giant kinetic display lockup,
 * 3-column studio directory (Direct / Network / Dimensions), and live Manila telemetry.
 */
export function V3Footer({
  profile,
  contact,
  onBackToLabV2,
  onEnterExhibition,
  onExitMinimal,
  onCopyChime,
  onTickSound,
}: V3FooterProps) {
  const [copied, setCopied] = useState(false);
  const [clock, setClock] = useState(getManilaTime);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => {
      if (!document.hidden) setClock(getManilaTime());
    }, 1000);
    return () => {
      window.clearInterval(id);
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
    { label: 'GitHub', handle: '@kurtstanleydev', href: safeHref(contact.githubUrl) },
    { label: 'LinkedIn', handle: 'in/kurttalastas', href: safeHref(contact.linkedinUrl) },
    { label: 'Facebook', handle: 'kurtstanley', href: safeHref(contact.facebookUrl) },
    { label: 'Instagram', handle: '@aint_kurt', href: safeHref(contact.instagramUrl) },
  ].filter((item): item is { label: string; handle: string; href: string } => Boolean(item.href));

  return (
    <footer
      id="v3-footer"
      data-v3-chapter="footer"
      className="relative flex min-h-[100svh] flex-col justify-between px-5 pt-28 pb-24 text-[#F7F6F2] sm:px-10 sm:pt-32 sm:pb-10 lg:px-14"
    >
      {/* Top Monumental Display Lockup */}
      <div className="mx-auto w-full max-w-[1440px]">
        <p className="mb-4 font-mono text-[10px] uppercase tracking-[0.24em] text-[#F7F6F2]/75 sm:text-[11px]">
          03 — Next Chapter
        </p>

        <h2 className="max-w-[11ch] text-[clamp(3rem,9.8vw,8.6rem)] leading-[0.88] font-bold tracking-[-0.058em] text-[#F7F6F2] uppercase">
          Let&apos;s craft what&apos;s next<span className="text-[#FF4D1C]">.</span>
        </h2>

        <p className="mt-6 max-w-[44ch] text-sm leading-relaxed text-[#F7F6F2]/80 sm:text-base">
          {contact.subtext}
        </p>
      </div>

      {/* 3-Column Lusion Architectural Index */}
      <div className="mx-auto my-12 grid w-full max-w-[1440px] grid-cols-1 gap-10 border-t border-white/20 pt-10 md:grid-cols-12 md:gap-8">
        {/* Column 1 — Direct Line */}
        <div className="md:col-span-5">
          <p className="mb-4 font-mono text-[10px] uppercase tracking-[0.22em] text-white/65">
            Direct Inquiry
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <LabMagnetic strength={0.2}>
              <button
                type="button"
                onClick={handleCopy}
                aria-label={copied ? 'Email copied to clipboard' : `Copy ${contact.email}`}
                className={`inline-flex min-h-[48px] items-center gap-2.5 rounded-full px-6 font-mono text-xs uppercase tracking-[0.14em] transition-[background-color,color,transform] duration-200 active:scale-[0.96] ${
                  copied
                    ? 'bg-[#FF4D1C] font-semibold text-[#070709]'
                    : 'bg-[#F7F6F2] font-semibold text-[#09090C] hover:bg-white'
                }`}
              >
                <span aria-live="polite" className="inline-flex items-center gap-2">
                  {copied ? (
                    <>
                      <Check className="h-4 w-4" aria-hidden="true" />
                      <span>Copied Email</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{contact.email}</span>
                    </>
                  )}
                </span>
              </button>
            </LabMagnetic>

            <a
              href={`mailto:${contact.email}`}
              onClick={onTickSound}
              className="group inline-flex min-h-[48px] items-center gap-1.5 rounded-full border border-white/30 px-5 font-mono text-[11px] uppercase tracking-[0.16em] text-[#F7F6F2] transition-[background-color,color,transform] duration-150 hover:bg-white/10 active:scale-[0.96]"
            >
              <span>Open Mail</span>
              <ArrowUpRight
                className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </a>
          </div>
        </div>

        {/* Column 2 — Network Directory */}
        <div className="md:col-span-4">
          <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.22em] text-white/65">
            Network
          </p>
          <div className="divide-y divide-white/15 border-y border-white/15">
            {socials.map((item) => (
              <a
                key={item.label}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={onTickSound}
                className="group flex items-center justify-between py-3 transition-opacity active:opacity-75"
              >
                <span className="text-sm font-medium tracking-[-0.01em] text-[#F7F6F2] transition-transform duration-200 group-hover:translate-x-1.5">
                  {item.label}
                </span>
                <span className="inline-flex items-center gap-2 font-mono text-[11px] text-white/65 group-hover:text-white">
                  <span>{item.handle}</span>
                  <ArrowUpRight
                    className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </span>
              </a>
            ))}
          </div>
        </div>

        {/* Column 3 — Portfolio Dimensions Switcher */}
        <div className="md:col-span-3">
          <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.22em] text-white/65">
            Dimensions
          </p>
          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => {
                onTickSound();
                onEnterExhibition();
              }}
              className="group flex items-center justify-between rounded-xl border border-white/25 bg-white/[0.08] px-4 py-3 text-left transition-[background-color,transform] duration-150 hover:bg-white/[0.15] active:scale-[0.98]"
            >
              <span className="inline-flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.14em]">
                <Compass className="h-4 w-4 text-[#FF4D1C]" aria-hidden="true" />
                <span>3D Exhibition</span>
              </span>
              <ArrowUpRight
                className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </button>

            <button
              type="button"
              onClick={() => {
                onTickSound();
                onBackToLabV2();
              }}
              className="group flex items-center justify-between rounded-xl border border-white/20 px-4 py-3 text-left transition-[background-color,transform] duration-150 hover:bg-white/10 active:scale-[0.98]"
            >
              <span className="inline-flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.14em]">
                <Layers className="h-4 w-4 opacity-80" aria-hidden="true" />
                <span>Studio Lab v2</span>
              </span>
              <ArrowLeft
                className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-0.5"
                aria-hidden="true"
              />
            </button>

            <button
              type="button"
              onClick={onExitMinimal}
              className="group flex items-center justify-between rounded-xl border border-white/15 px-4 py-3 text-left text-white/80 transition-[background-color,color,transform] duration-150 hover:bg-white/10 hover:text-white active:scale-[0.98]"
            >
              <span className="font-mono text-[11px] uppercase tracking-[0.14em]">
                Minimal Site v1
              </span>
              <ArrowLeft
                className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-0.5"
                aria-hidden="true"
              />
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Edge-to-Edge Telemetry Ledger */}
      <div className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-3 border-t border-white/20 pt-5 font-mono text-[10px] uppercase tracking-[0.2em] text-white/70 sm:text-[11px]">
        <span>
          {profile.name} — {profile.initials} // Edition 03
        </span>
        <span className="tabular-nums">Manila, PH · {clock} UTC+8</span>
      </div>
    </footer>
  );
}
