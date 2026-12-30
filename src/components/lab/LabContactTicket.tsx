import { useState } from 'react';
import { ArrowLeft, ArrowUpRight, Check, Copy } from 'lucide-react';
import type { PortfolioData } from '../../data/portfolio';
import { safeHref } from '../../utils/url';

interface LabContactTicketProps {
  profile: PortfolioData['profile'];
  contact: PortfolioData['contact'];
  onExitLab: (e: React.MouseEvent<HTMLButtonElement>) => void;
}

export function LabContactTicket({ profile, contact, onExitLab }: LabContactTicketProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(contact.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      window.location.href = `mailto:${contact.email}`;
    }
  };

  const socials = [
    { label: 'GitHub', href: contact.githubUrl },
    { label: 'LinkedIn', href: contact.linkedinUrl },
    { label: 'Facebook', href: contact.facebookUrl },
    { label: 'Instagram', href: contact.instagramUrl },
  ];

  return (
    <section id="lab-contact" className="border-t-[3px] border-[#0A0A0D] py-16 sm:py-24">
      <div className="mx-auto max-w-[1380px] px-4 sm:px-8">
        {/* Giant Perforated Concert-Ticket Contact Block */}
        <div className="lab-shadow-lg lab-ticket-notch overflow-hidden bg-[#FF3B1D] text-[#F2ECE1]">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Ticket Main Stub */}
            <div className="p-6 sm:p-10 lg:col-span-8">
              <div className="flex flex-wrap items-center gap-2.5 font-mono text-xs uppercase tracking-[0.16em]">
                <span className="border-2 border-[#0A0A0D] bg-[#D9FF00] px-2.5 py-0.5 font-semibold text-[#0A0A0D]">
                  ADMIT ONE // DIRECT LINE
                </span>
                <span className="text-[#F2ECE1]/90">{profile.location}</span>
              </div>

              <h2 className="mt-5 font-sans text-[clamp(2.5rem,7.5vw,6rem)] font-semibold leading-[0.86] tracking-[-0.055em] uppercase">
                LET&apos;S BUILD SOMETHING <span className="lab-outline-light">LOUD</span>
              </h2>

              <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#F2ECE1]/90 sm:text-base">
                {contact.subtext}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="lab-btn inline-flex min-h-[44px] items-center gap-2 bg-[#D9FF00] px-5 py-2.5 font-mono text-xs font-semibold text-[#0A0A0D]"
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4" aria-hidden="true" />
                      <span>COPIED: {contact.email}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" aria-hidden="true" />
                      <span>COPY {contact.email}</span>
                    </>
                  )}
                </button>

                <a
                  href={`mailto:${contact.email}`}
                  className="lab-btn inline-flex min-h-[44px] items-center gap-2 bg-[#121318] px-5 py-2.5 font-mono text-xs font-semibold text-[#F2ECE1] uppercase"
                >
                  <span>OPEN MAIL</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </div>

            {/* Ticket Tear-Off Right Stub */}
            <div className="flex flex-col justify-between border-t-[3px] border-dashed border-[#0A0A0D] bg-[#121318] p-6 text-[#F2ECE1] sm:p-8 lg:col-span-4 lg:border-t-0 lg:border-l-[3px]">
              <div>
                <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#D9FF00]">
                  // SOCIAL STUBS
                </span>
                <ul className="mt-4 space-y-2.5">
                  {socials.map((soc) => {
                    const href = safeHref(soc.href, { httpsOrRootOnly: true });
                    if (!href) return null;
                    return (
                      <li key={soc.label}>
                        <a
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="lab-btn flex items-center justify-between bg-[#F2ECE1] px-3.5 py-2 font-mono text-xs font-semibold text-[#0A0A0D] uppercase"
                        >
                          <span>{soc.label}</span>
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div className="mt-8 border-t-2 border-dashed border-[#F2ECE1]/25 pt-4 font-mono text-[11px] text-[#F2ECE1]/70">
                <p>SERIAL // KST-LAB-2026</p>
                <p className="mt-1">TIMEZONE // {profile.timezone}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Reality Return Bar */}
        <footer className="mt-10 flex flex-col items-center justify-between gap-4 border-t-[2.5px] border-[#0A0A0D] pt-6 sm:flex-row">
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#0A0A0D]/75">
            {profile.name} // EXPERIMENTAL ANTI-MINIMALIST EDITION
          </p>
          <button
            type="button"
            onClick={onExitLab}
            className="lab-btn inline-flex min-h-[44px] items-center gap-2 bg-[#0A0A0D] px-5 py-2.5 font-mono text-xs font-semibold tracking-[0.12em] text-[#D9FF00] uppercase"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>WARP BACK TO MINIMAL SITE</span>
          </button>
        </footer>
      </div>
    </section>
  );
}
