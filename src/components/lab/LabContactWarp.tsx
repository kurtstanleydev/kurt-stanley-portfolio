import { useState } from 'react';
import { ArrowLeft, ArrowUpRight, Check, Copy } from 'lucide-react';
import type { PortfolioData } from '../../data/portfolio';
import { safeHref } from '../../utils/url';

interface LabContactWarpProps {
  profile: PortfolioData['profile'];
  services: PortfolioData['services'];
  contact: PortfolioData['contact'];
  onExitLab: (e: React.MouseEvent<HTMLButtonElement>) => void;
}

export function LabContactWarp({
  profile,
  services,
  contact,
  onExitLab,
}: LabContactWarpProps) {
  const [copied, setCopied] = useState(false);
  const [orbPull, setOrbPull] = useState({ x: 0, y: 0 });

  const socials = [
    { label: 'GitHub', href: contact.githubUrl, color: '#3CFF9E' },
    { label: 'LinkedIn', href: contact.linkedinUrl, color: '#4D7CFF' },
    { label: 'Facebook', href: contact.facebookUrl, color: '#FF5C1A' },
    { label: 'Instagram', href: contact.instagramUrl, color: '#F4F6FB' },
  ].filter((s) => Boolean(safeHref(s.href, { httpsOrRootOnly: true })));

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(contact.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      window.location.href = `mailto:${contact.email}`;
    }
  };

  return (
    <section id="lab-contact" className="relative py-16 sm:py-24">
      <div className="mx-auto max-w-[1380px] px-4 sm:px-8">
        {/* Interactive Kinetic Capabilities Strip */}
        <div className="mb-16 grid grid-cols-1 gap-4 md:grid-cols-3">
          {services.map((srv, idx) => (
            <div
              key={srv.index}
              style={{
                '--bob-dur': `${4.8 + idx * 0.7}s`,
                '--bob-delay': `${idx * 0.35}s`,
              } as React.CSSProperties}
              className="lab-bob lab-glass rounded-3xl p-5 transition-colors hover:border-[#3CFF9E]/55"
            >
              <div className="flex items-center justify-between font-mono text-[11px]">
                <span className="text-[#3CFF9E]">MODULE {srv.index}</span>
                <span className="text-[#D4DEF5]/55 tabular-nums">{srv.timeline}</span>
              </div>
              <h3 className="mt-3 text-lg font-medium text-[#F4F6FB]">{srv.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#D4DEF5]/70 sm:text-sm">
                {srv.description}
              </p>
            </div>
          ))}
        </div>

        {/* Magnetic Gravity Contact Core + Orbiting Social Satellites */}
        <div
          onPointerMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const dx = e.clientX - (rect.left + rect.width * 0.5);
            const dy = e.clientY - (rect.top + rect.height * 0.5);
            setOrbPull({
              x: Math.max(-28, Math.min(28, dx * 0.08)),
              y: Math.max(-22, Math.min(22, dy * 0.08)),
            });
          }}
          onPointerLeave={() => setOrbPull({ x: 0, y: 0 })}
          className="lab-glass relative overflow-hidden rounded-[2rem] px-6 py-14 text-center sm:px-12 sm:py-20"
        >
          {/* Decorative rotating orbital reticle */}
          <div
            aria-hidden="true"
            className="lab-ring-spin pointer-events-none absolute top-1/2 left-1/2 h-[340px] w-[340px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-[#4D7CFF]/25 sm:h-[460px] sm:w-[460px]"
          />

          <div className="relative z-10 mx-auto max-w-2xl">
            <span className="font-mono text-xs uppercase tracking-[0.22em] text-[#3CFF9E]">
              04 // MAGNETIC SIGNAL CORE
            </span>
            <h2 className="mt-3 font-sans text-[clamp(2.25rem,6.5vw,5rem)] font-semibold leading-[0.9] tracking-[-0.055em] text-[#F4F6FB]">
              Send a Signal.
            </h2>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-[#D4DEF5]/75 sm:text-base">
              {contact.subtext}
            </p>

            {/* Magnetic pointer-bending CTA orb */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
              <button
                type="button"
                onClick={handleCopy}
                style={{
                  transform: `translate3d(${orbPull.x}px, ${orbPull.y}px, 0)`,
                  transition: 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
                className="inline-flex min-h-[52px] items-center gap-2.5 rounded-full bg-[#3CFF9E] px-7 py-3 font-mono text-xs font-semibold text-[#060811] shadow-[0_0_40px_rgba(60,255,158,0.35)] hover:scale-[1.03] active:scale-[0.97]"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    <span>COPIED: {contact.email}</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    <span>{contact.email}</span>
                  </>
                )}
              </button>

              <a
                href={`mailto:${contact.email}`}
                className="lab-glass inline-flex min-h-[52px] items-center gap-2 rounded-full px-6 py-3 font-mono text-xs font-medium uppercase tracking-[0.12em] text-[#F4F6FB] hover:border-[#FF5C1A] hover:text-[#FF5C1A]"
              >
                <span>OPEN MAIL</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>

            {/* Social Satellite Chips */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-2.5">
              {socials.map((soc) => (
                <a
                  key={soc.label}
                  href={safeHref(soc.href, { httpsOrRootOnly: true })}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ borderColor: `${soc.color}40` }}
                  className="lab-glass inline-flex items-center gap-1.5 rounded-full px-4 py-2 font-mono text-xs text-[#F4F6FB] transition-transform hover:-translate-y-1 hover:border-[#3CFF9E]"
                >
                  <span>{soc.label}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Return Portal Bar */}
        <footer className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 sm:flex-row">
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#D4DEF5]/55">
            {profile.name} · KST KINETIC LAB · {profile.timezone}
          </p>
          <button
            type="button"
            onClick={onExitLab}
            className="lab-glass inline-flex min-h-[44px] items-center gap-2 rounded-full border-[#FF5C1A]/50 px-5 py-2 font-mono text-xs font-medium uppercase tracking-[0.12em] text-[#FF5C1A] transition-colors hover:bg-[#FF5C1A] hover:text-[#060811]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>WARP TO MINIMAL SITE</span>
          </button>
        </footer>
      </div>
    </section>
  );
}
