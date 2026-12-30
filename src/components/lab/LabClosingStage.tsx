import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowUpRight, Check, Copy } from 'lucide-react';
import type { PortfolioData } from '../../data/portfolio';
import { safeHref } from '../../utils/url';
import { LabMagnetic } from './LabMagnetic';

export interface LabClosingStageProps {
  profile: PortfolioData['profile'];
  contact: PortfolioData['contact'];
  onExitLab: (e?: React.MouseEvent<HTMLButtonElement>) => void;
  onCopyChime?: () => void;
}

function formatManilaClock(): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Manila',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(new Date());
  } catch {
    return 'UTC+8';
  }
}

export function LabClosingStage({
  profile,
  contact,
  onExitLab,
  onCopyChime,
}: LabClosingStageProps) {
  const [copied, setCopied] = useState(false);
  const [clock, setClock] = useState<string>(() => formatManilaClock());

  useEffect(() => {
    const id = window.setInterval(() => {
      if (!document.hidden) setClock(formatManilaClock());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(contact.email);
      setCopied(true);
      onCopyChime?.();
      window.setTimeout(() => setCopied(false), 2200);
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
      {/* MOBILE-NATIVE MONUMENT CLOSING STAGE */}
      <div className="flex min-h-[88svh] flex-col justify-between px-5 pt-16 pb-24 md:hidden">
        <div>
          <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.2em] text-[#8A8882]">
            <span className="text-[#FF4D1C]">03</span> — Contact
          </p>

          <h2
            data-lab-reveal
            className="max-w-[12ch] overflow-hidden pb-1 text-[clamp(2.55rem,11.5vw,3.8rem)] leading-[0.92] font-semibold tracking-[-0.05em] text-[#F4F2ED]"
          >
            <span className="lab-scroll-reveal block">
              Let&apos;s build something built to last
              <span className="text-[#FF4D1C]">.</span>
            </span>
          </h2>

          <p className="mt-4 max-w-[36ch] text-sm leading-relaxed text-[#B5B1A9]">
            {contact.subtext}
          </p>
        </div>

        {/* Centered Signature Vermilion Orb Flanked by Hairlines */}
        <div className="my-10 flex items-center gap-4">
          <span className="h-px flex-1 bg-white/[0.14]" aria-hidden="true" />
          <button
            type="button"
            onClick={handleCopyEmail}
            className="lab-orb-cta shrink-0"
          >
            <span className="relative z-10 flex flex-col items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em]">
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
        <div className="space-y-5">
          <a
            href={`mailto:${contact.email}`}
            className="flex items-center justify-between border-y border-white/[0.11] py-3.5 font-mono text-xs text-[#F4F2ED] active:opacity-75"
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

          <div className="flex items-center justify-between border-t border-white/[0.09] pt-4 font-mono text-[10px] uppercase tracking-[0.14em] text-[#78756E]">
            <button
              type="button"
              onClick={onExitLab}
              className="inline-flex min-h-[34px] items-center gap-1.5 text-[#D4D0C8] active:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Minimal Site</span>
            </button>
            <span className="tabular-nums">
              MNL {clock} {profile.timezone}
            </span>
          </div>
        </div>
      </div>

      {/* DESKTOP CLOSING STAGE (100% preserved) */}
      <div className="hidden min-h-[90svh] flex-col justify-between px-10 pt-28 pb-10 md:flex lg:px-14">
        <div className="mx-auto w-full max-w-[1440px]">
          <p className="mb-5 font-mono text-[11px] uppercase tracking-[0.2em] text-[#8A8882]">
            <span className="text-[#FF4D1C]">05</span> — Contact
          </p>

          <h2
            data-lab-reveal
            className="max-w-[13ch] overflow-hidden pb-2 text-[clamp(2.8rem,8.4vw,7.2rem)] leading-[0.92] font-semibold tracking-[-0.05em] text-[#F4F2ED]"
          >
            <span className="lab-scroll-reveal block">
              Let&apos;s build something built to last
              <span className="text-[#FF4D1C]">.</span>
            </span>
          </h2>

          {/* Dennis Snellenberg signature hairline bisected by circular magnetic orb */}
          <div className="relative mt-20 flex items-center">
            <div
              data-lab-hairline
              className="lab-hairline-draw h-px w-full bg-white/[0.16]"
              aria-hidden="true"
            />
            <div className="absolute right-16">
              <LabMagnetic strength={0.38} innerStrength={0.2}>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="lab-orb-cta group"
                >
                  <span className="relative z-10 flex flex-col items-center gap-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.14em]">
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

          <div className="mt-16 flex items-end justify-between gap-8">
            <div>
              <p className="max-w-[46ch] text-base leading-relaxed text-[#A8A49C]">
                {contact.subtext}
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-3">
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
                    className="lab-pill-btn lab-pill-btn--ghost"
                  >
                    <span className="relative z-10 inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em]">
                      <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Return to Minimal Site</span>
                    </span>
                  </button>
                </LabMagnetic>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {socials.map((item) => (
                <LabMagnetic key={item.label} strength={0.22}>
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-white/[0.12] px-4 font-mono text-[11px] uppercase tracking-[0.14em] text-[#D4D0C8] transition-colors hover:border-[#F4F2ED] hover:text-white"
                  >
                    <span>{item.label}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 opacity-60" aria-hidden="true" />
                  </a>
                </LabMagnetic>
              ))}
            </div>
          </div>
        </div>

        {/* Architectural Colophon */}
        <div className="mx-auto mt-20 flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-4 border-t border-white/[0.1] pt-6 font-mono text-[11px] uppercase tracking-[0.16em] text-[#78756E]">
          <span>{profile.name} // Lab Edition</span>
          <span className="tabular-nums">
            Manila PH — {clock} {profile.timezone}
          </span>
        </div>
      </div>
    </footer>
  );
}
