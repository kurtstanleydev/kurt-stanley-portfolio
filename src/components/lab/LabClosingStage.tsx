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
    const id = window.setInterval(() => setClock(formatManilaClock()), 1000);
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
    <footer
      id="lab-contact"
      data-lab-chapter="contact"
      className="relative flex min-h-[82svh] flex-col justify-between px-5 pt-20 pb-28 sm:min-h-[88svh] sm:px-10 sm:pt-28 md:pb-10 lg:px-14"
    >
      <div className="mx-auto w-full max-w-[1440px]">
        <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.2em] text-[#8A8882] sm:mb-5">
          <span className="text-[#FF4D1C]">05</span> — Contact
        </p>

        {/* Font size lives on the mask <h2> so max-w-[13ch] measures in actual display ems */}
        <h2
          data-lab-reveal
          className="max-w-[13ch] overflow-hidden pb-2 text-[clamp(2.45rem,8.4vw,7.2rem)] leading-[0.92] font-semibold tracking-[-0.05em] text-[#F4F2ED]"
        >
          <span className="lab-scroll-reveal block">
            Let&apos;s build something built to last
            <span className="text-[#FF4D1C]">.</span>
          </span>
        </h2>

        {/* Dennis Snellenberg signature hairline bisected by circular magnetic orb */}
        <div className="relative my-16 flex items-center sm:mt-20 sm:mb-16">
          <div
            data-lab-hairline
            className="lab-hairline-draw h-px w-full bg-white/[0.16]"
            aria-hidden="true"
          />
          <div className="absolute right-2 sm:right-16">
            <LabMagnetic strength={0.38} innerStrength={0.2}>
              <button
                type="button"
                onClick={handleCopyEmail}
                className="lab-orb-cta group"
              >
                <span className="relative z-10 flex flex-col items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em] sm:text-[11px]">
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

        <div className="mt-14 flex flex-col gap-8 md:mt-16 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="max-w-[46ch] text-sm leading-relaxed text-[#A8A49C] sm:text-base">
              {contact.subtext}
            </p>
            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
              <LabMagnetic strength={0.2} className="w-full sm:w-auto">
                <a
                  href={`mailto:${contact.email}`}
                  className="lab-pill-btn lab-pill-btn--ghost w-full sm:w-auto"
                >
                  <span className="relative z-10 inline-flex items-center gap-2 font-mono text-xs">
                    <span className="truncate">{contact.email}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </span>
                </a>
              </LabMagnetic>

              <LabMagnetic strength={0.2} className="w-full sm:w-auto">
                <button
                  type="button"
                  onClick={onExitLab}
                  className="lab-pill-btn lab-pill-btn--ghost w-full sm:w-auto"
                >
                  <span className="relative z-10 inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em]">
                    <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Return to Minimal Site</span>
                  </span>
                </button>
              </LabMagnetic>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center sm:gap-2.5">
            {socials.map((item) => (
              <LabMagnetic key={item.label} strength={0.22} className="w-full sm:w-auto">
                <a
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-full border border-white/[0.12] px-4 font-mono text-[11px] uppercase tracking-[0.14em] text-[#D4D0C8] transition-colors hover:border-[#F4F2ED] hover:text-white active:scale-[0.97] sm:min-h-[40px] sm:w-auto"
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
      <div className="mx-auto mt-16 flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-3 border-t border-white/[0.1] pt-5 font-mono text-[10px] uppercase tracking-[0.16em] text-[#78756E] sm:mt-20 sm:pt-6 sm:text-[11px]">
        <span>{profile.name} // Lab Edition</span>
        <span className="tabular-nums">
          Manila PH — {clock} {profile.timezone}
        </span>
      </div>
    </footer>
  );
}
