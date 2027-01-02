import { ArrowUp } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { safeHref } from '../utils/url';
import { FooterWordmark } from './footer/FooterWordmark';
import { SocialPreviewGroup, SocialPreviewLink } from './social/SocialPreviewGroup';
import type { SocialPlatformId } from './social/socialPreviewData';

export interface FooterProps {
  inert?: boolean;
}

export function Footer({ inert = false }: FooterProps) {
  const { data: portfolio } = usePortfolio();
  const year = new Date().getFullYear();
  const links: Array<{ id: SocialPlatformId; label: string; href: string }> = [
    { id: 'github' as const, label: 'GitHub', href: safeHref(portfolio.contact.githubUrl) },
    { id: 'linkedin' as const, label: 'LinkedIn', href: safeHref(portfolio.contact.linkedinUrl) },
    { id: 'facebook' as const, label: 'Facebook', href: safeHref(portfolio.contact.facebookUrl ?? '') },
    { id: 'instagram' as const, label: 'Instagram', href: safeHref(portfolio.contact.instagramUrl ?? '') },
  ].filter((item) => Boolean(item.href));

  return (
    <footer
      inert={inert}
      className="section-deferred [--section-intrinsic-h:220px] relative bg-[#FCFCFB] pt-6 pb-[calc(4.5rem+env(safe-area-inset-bottom))] dark:bg-[#09090B] sm:pt-8 sm:pb-10"
    >
      <span
        aria-hidden="true"
        className="scroll-divider-draw pointer-events-none absolute top-0 right-0 left-0 h-px bg-zinc-950/[0.08] dark:bg-white/[0.09]"
      />
      <div className="mx-auto flex max-w-5xl flex-col gap-2 px-5 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-6 xl:max-w-6xl xl:px-8 2xl:max-w-[1320px] 3xl:max-w-[1400px]">
        {/* Mobile Row 1: Copyright + Back to top cleanly paired; sm+: standard left copyright */}
        <div className="flex items-center justify-between gap-4 sm:contents">
          <p className="font-mono text-xs tabular-nums text-zinc-600 dark:text-zinc-400">
            &copy; {year} {portfolio.profile.name}.
          </p>

          <a
            href="#top"
            className="group inline-flex min-h-[40px] items-center gap-1 text-xs font-medium text-zinc-950 underline-offset-4 transition-transform duration-150 hover:underline active:scale-[0.96] motion-reduce:transition-none motion-reduce:transform-none dark:text-zinc-100 sm:order-3 sm:min-h-[44px]"
          >
            <span>Back to top</span>
            <ArrowUp
              className="h-3.5 w-3.5 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0"
              aria-hidden="true"
            />
          </a>
        </div>

        {/* All 4 social links aligned cleanly on mobile & desktop */}
        {links.length > 0 && (
          <SocialPreviewGroup placement="top">
            <nav
              aria-label="Social links"
              className="flex flex-wrap items-center gap-x-4 gap-y-1 sm:order-2 sm:ml-auto sm:gap-x-5"
            >
              {links.map((item) => (
                <SocialPreviewLink
                  key={item.label}
                  platformId={item.id}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[38px] items-center text-xs text-zinc-500 transition-colors hover:text-zinc-950 motion-reduce:transition-none dark:text-zinc-400 dark:hover:text-zinc-50 sm:min-h-[44px]"
                >
                  {item.label}
                </SocialPreviewLink>
              ))}
            </nav>
          </SocialPreviewGroup>
        )}
      </div>

      <div className="relative mx-auto mt-3 max-w-5xl overflow-x-clip px-5 pt-2 sm:mt-6 sm:px-6 sm:pt-3 xl:max-w-6xl xl:px-8 2xl:max-w-[1320px] 3xl:max-w-[1400px]">
        <span
          aria-hidden="true"
          className="scroll-divider-draw pointer-events-none absolute top-0 right-5 left-5 h-px bg-zinc-950/[0.08] dark:bg-white/[0.09] sm:right-6 sm:left-6 xl:right-8 xl:left-8"
        />
        <FooterWordmark name={portfolio.profile.name} />
      </div>
    </footer>
  );
}
