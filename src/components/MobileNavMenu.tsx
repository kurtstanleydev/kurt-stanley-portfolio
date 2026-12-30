import { useEffect, useRef } from 'react';
import { ArrowDownToLine, FileText, FlaskConical } from 'lucide-react';
import { isExternalHttpUrl } from '../utils/url';

export interface NavLinkItem {
  label: string;
  href: string;
}

export interface MobileNavMenuProps {
  open: boolean;
  links: NavLinkItem[];
  activeSection: string;
  resumeHref: string;
  resumeFileName?: string;
  onOpenResume?: () => void;
  onOpenLab?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onClose: () => void;
}

export function MobileNavMenu({
  open,
  links,
  activeSection,
  resumeHref,
  resumeFileName,
  onOpenResume,
  onOpenLab,
  onClose,
}: MobileNavMenuProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const isExternalResume = isExternalHttpUrl(resumeHref);

  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.inert = !open;
    }
  }, [open]);

  return (
    <>
      <div
        aria-hidden="true"
        data-open={open ? 'true' : 'false'}
        onClick={onClose}
        className={`mobile-nav-backdrop fixed inset-x-0 top-14 bottom-0 z-0 bg-zinc-950/30 transition-opacity duration-200 motion-reduce:transition-none dark:bg-black/55 sm:top-16 md:hidden ${
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      />
      <div
        ref={containerRef}
        aria-hidden={!open}
        data-open={open ? 'true' : 'false'}
        className={`mobile-nav-sheet absolute inset-x-0 top-full z-20 max-h-[calc(100dvh-3.5rem)] overflow-y-auto overscroll-contain border-b border-zinc-950/[0.08] bg-[#FCFCFB] shadow-[0_16px_32px_-12px_rgba(9,9,11,0.12)] transition-[transform,opacity] duration-[220ms] ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none dark:border-white/[0.09] dark:bg-[#09090B] dark:shadow-[0_16px_32px_-12px_rgba(0,0,0,0.65)] md:hidden ${
          open
            ? 'translate-y-0 opacity-100'
            : 'pointer-events-none -translate-y-2 opacity-0'
        }`}
      >
      <nav
        id="mobile-nav"
        aria-label="Mobile"
        className="bg-[#FCFCFB] px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] dark:bg-[#09090B]"
      >
        <ul className="flex flex-col gap-1">
          {links.map((link) => {
            const isActive = activeSection === link.href;
            return (
              <li key={link.href}>
                <a
                  href={link.href}
                  tabIndex={open ? 0 : -1}
                  aria-current={isActive ? 'location' : undefined}
                  onClick={onClose}
                  className={`flex min-h-[44px] items-center rounded-md px-3 text-sm font-medium transition-colors motion-reduce:transition-none ${
                    isActive
                      ? 'bg-zinc-950/[0.06] text-zinc-950 dark:bg-white/[0.09] dark:text-zinc-50'
                      : 'text-zinc-700 hover:bg-zinc-950/[0.04] hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/[0.06] dark:hover:text-zinc-50'
                  }`}
                >
                  {link.label}
                </a>
              </li>
            );
          })}
          {onOpenLab && (
            <li>
              <button
                type="button"
                tabIndex={open ? 0 : -1}
                onClick={onOpenLab}
                className="inline-flex min-h-[44px] w-full items-center gap-2 rounded-md px-3 text-left text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-950/[0.04] hover:text-zinc-950 motion-reduce:transition-none dark:text-zinc-300 dark:hover:bg-white/[0.06] dark:hover:text-zinc-50"
              >
                <FlaskConical className="h-4 w-4" aria-hidden="true" />
                <span>Lab</span>
              </button>
            </li>
          )}
          {resumeHref && (
            <li className="mt-2 border-t border-zinc-950/[0.08] pt-2 dark:border-white/[0.09]">
              {!isExternalResume && onOpenResume ? (
                <button
                  type="button"
                  aria-label="Preview or download Resume PDF"
                  tabIndex={open ? 0 : -1}
                  onClick={() => {
                    onClose();
                    onOpenResume();
                  }}
                  className="inline-flex min-h-[44px] w-full items-center gap-2 rounded-md px-3 text-left text-sm font-medium text-zinc-950 transition-colors hover:bg-zinc-950/[0.04] motion-reduce:transition-none dark:text-zinc-100 dark:hover:bg-white/[0.06]"
                >
                  <FileText className="h-4 w-4" aria-hidden="true" />
                  <span>Resume PDF</span>
                </button>
              ) : (
                <a
                  href={resumeHref}
                  download={isExternalResume ? undefined : resumeFileName}
                  target={isExternalResume ? '_blank' : undefined}
                  rel={isExternalResume ? 'noopener noreferrer' : undefined}
                  aria-label="Download Resume PDF"
                  tabIndex={open ? 0 : -1}
                  onClick={onClose}
                  className="inline-flex min-h-[44px] w-full items-center gap-2 rounded-md px-3 text-sm font-medium text-zinc-950 transition-colors hover:bg-zinc-950/[0.04] motion-reduce:transition-none dark:text-zinc-100 dark:hover:bg-white/[0.06]"
                >
                  <ArrowDownToLine className="h-4 w-4" aria-hidden="true" />
                  <span>Resume PDF</span>
                </a>
              )}
            </li>
          )}
        </ul>
      </nav>
      </div>
    </>
  );
}
