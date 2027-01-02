import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  Copy,
  Facebook,
  Github,
  Instagram,
  Linkedin,
  Mail,
  type LucideIcon,
} from 'lucide-react';
import { SocialPreviewGroup, SocialPreviewLink } from '../social/SocialPreviewGroup';

export type CopyState = 'idle' | 'copied' | 'failed';

export interface SocialLinkItem {
  id: 'github' | 'linkedin' | 'facebook' | 'instagram';
  label: string;
  handle: string;
  href: string;
  Icon: LucideIcon;
}

export interface ContactDirectInfoProps {
  heading: string;
  subtext: string;
  email: string;
  directMailHref: string;
  socials: SocialLinkItem[];
  emailCopyState: CopyState;
  onCopyEmail: () => void;
  isVisible?: boolean;
}

function formatSocialHandle(url: string, id: SocialLinkItem['id']): string {
  try {
    const parsed = new URL(url);
    const segments = parsed.pathname.split('/').filter(Boolean);
    const last = segments[segments.length - 1] ?? '';
    if (!last) return parsed.hostname.replace(/^www\./, '');
    if (id === 'linkedin') {
      return `in/${last.replace(/-[a-z0-9]{6,}$/i, '')}`;
    }
    return `@${last.replace(/^@/, '')}`;
  } catch {
    return id;
  }
}

export function buildSocialLinks(urls: {
  githubHref: string | null;
  linkedinHref: string | null;
  facebookHref: string | null;
  instagramHref: string | null;
}): SocialLinkItem[] {
  const list: SocialLinkItem[] = [];
  if (urls.githubHref) {
    list.push({
      id: 'github',
      label: 'GitHub',
      handle: formatSocialHandle(urls.githubHref, 'github'),
      href: urls.githubHref,
      Icon: Github,
    });
  }
  if (urls.linkedinHref) {
    list.push({
      id: 'linkedin',
      label: 'LinkedIn',
      handle: formatSocialHandle(urls.linkedinHref, 'linkedin'),
      href: urls.linkedinHref,
      Icon: Linkedin,
    });
  }
  if (urls.facebookHref) {
    list.push({
      id: 'facebook',
      label: 'Facebook',
      handle: formatSocialHandle(urls.facebookHref, 'facebook'),
      href: urls.facebookHref,
      Icon: Facebook,
    });
  }
  if (urls.instagramHref) {
    list.push({
      id: 'instagram',
      label: 'Instagram',
      handle: formatSocialHandle(urls.instagramHref, 'instagram'),
      href: urls.instagramHref,
      Icon: Instagram,
    });
  }
  return list;
}

export function ContactDirectInfo({
  heading,
  subtext,
  email,
  directMailHref,
  socials,
  emailCopyState,
  onCopyEmail,
  isVisible = true,
}: ContactDirectInfoProps) {
  const statusRef = useRef<HTMLDivElement>(null);
  const [pulseActive, setPulseActive] = useState(false);

  useEffect(() => {
    const node = statusRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => setPulseActive(entries.some((e) => e.isIntersecting)),
      { rootMargin: '80px 0px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      className={`scroll-converge-lead flex flex-col justify-between gap-7 lg:col-span-5 ${
        isVisible ? 'reveal-visible' : ''
      }`}
    >
      <div>
        <h2 className="reveal-heading text-2xl font-medium tracking-[-0.03em] text-zinc-950 dark:text-zinc-50 sm:text-3xl lg:text-[2.125rem]">
          {heading}
        </h2>
        <p className="mt-2.5 max-w-md text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
          {subtext}
        </p>
      </div>

      {/* Proper Editorial Channel Directory: Email + GitHub, LinkedIn, Facebook, Instagram */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <p className="font-mono text-[0.625rem] uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">
            Channels
          </p>
          <div
            ref={statusRef}
            className="inline-flex items-center gap-1.5 font-mono text-[0.625rem] tabular-nums text-zinc-500 dark:text-zinc-400"
          >
            <span className="relative flex h-1.5 w-1.5 shrink-0" aria-hidden="true">
              {pulseActive && (
                <span className="status-halo absolute inset-0 rounded-full bg-emerald-500/70 dark:bg-emerald-400/70" />
              )}
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400" />
            </span>
            <span>Replies within 24h</span>
          </div>
        </div>

        <div className="border-y border-zinc-950/[0.08] dark:border-white/[0.08]">
          {/* Row 1: Direct Email with dedicated 1-click Copy */}
          <div className="flex min-h-[52px] items-center justify-between gap-2.5 py-1.5">
            <a
              href={directMailHref}
              className="group flex min-h-[44px] min-w-0 flex-1 items-center gap-2.5 text-left transition-colors"
            >
              <Mail
                className="h-4 w-4 shrink-0 text-zinc-400 transition-colors group-hover:text-zinc-950 dark:text-zinc-500 dark:group-hover:text-zinc-100"
                aria-hidden="true"
              />
              <span className="min-w-0 truncate font-mono text-xs font-medium tracking-[-0.01em] text-zinc-900 underline-offset-4 group-hover:text-zinc-950 group-hover:underline dark:text-zinc-100 dark:group-hover:text-white">
                {email}
              </span>
            </a>

            <button
              type="button"
              onClick={onCopyEmail}
              aria-label={
                emailCopyState === 'copied'
                  ? 'Email copied to clipboard'
                  : 'Copy email address'
              }
              className={`inline-flex min-h-[2.375rem] shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 font-mono text-[0.6875rem] font-medium ring-1 transition-[color,background-color,box-shadow,transform] duration-150 active:scale-[0.97] motion-reduce:transition-none motion-reduce:transform-none sm:min-h-[2.125rem] sm:px-2.5 sm:py-1 ${
                emailCopyState === 'failed'
                  ? 'bg-red-500/[0.06] text-red-700 ring-red-300 dark:text-red-400 dark:ring-red-500/40'
                  : emailCopyState === 'copied'
                    ? 'bg-zinc-950/[0.06] text-zinc-950 ring-zinc-950/20 dark:bg-white/[0.1] dark:text-zinc-50 dark:ring-white/25'
                    : 'bg-white text-zinc-700 ring-zinc-950/[0.1] hover:bg-zinc-50 hover:text-zinc-950 hover:ring-zinc-950/25 dark:bg-[#141417] dark:text-zinc-300 dark:ring-white/[0.11] dark:hover:bg-[#1B1B20] dark:hover:text-zinc-50 dark:hover:ring-white/25'
              }`}
            >
              <span className="relative h-3 w-3 shrink-0" aria-hidden="true">
                <Copy
                  className={`absolute inset-0 h-3 w-3 transition-[transform,opacity] duration-150 motion-reduce:transition-none ${
                    emailCopyState === 'idle' ? 'scale-100 opacity-100' : 'scale-75 opacity-0'
                  }`}
                />
                <Check
                  className={`absolute inset-0 h-3 w-3 text-emerald-600 transition-[transform,opacity] duration-150 motion-reduce:transition-none dark:text-emerald-400 ${
                    emailCopyState === 'copied' ? 'scale-100 opacity-100' : 'scale-75 opacity-0'
                  }`}
                />
                <AlertCircle
                  className={`absolute inset-0 h-3 w-3 text-red-600 transition-[transform,opacity] duration-150 motion-reduce:transition-none dark:text-red-400 ${
                    emailCopyState === 'failed' ? 'scale-100 opacity-100' : 'scale-75 opacity-0'
                  }`}
                />
              </span>
              <span>
                {emailCopyState === 'copied'
                  ? 'Copied'
                  : emailCopyState === 'failed'
                    ? 'Failed'
                    : 'Copy'}
              </span>
            </button>
          </div>

          {/* Mobile (< sm): Compact 2×2 hairline social grid so channels don't push the form off-screen */}
          <div className="grid grid-cols-2 border-t border-zinc-950/[0.08] dark:border-white/[0.08] sm:hidden">
            {socials.map(({ id, label, handle, href, Icon }, idx) => (
              <a
                key={id}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className={`group flex min-h-[58px] flex-col justify-between gap-1 py-2.5 transition-colors active:bg-zinc-950/[0.04] dark:active:bg-white/[0.05] ${
                  idx % 2 === 1
                    ? 'border-l border-zinc-950/[0.08] pr-0.5 pl-3 dark:border-white/[0.08]'
                    : 'pr-3 pl-0.5'
                } ${
                  idx >= 2
                    ? 'border-t border-zinc-950/[0.08] dark:border-white/[0.08]'
                    : ''
                }`}
              >
                <span className="flex items-center justify-between gap-1.5">
                  <span className="inline-flex items-center gap-1.5">
                    <Icon className="h-3.5 w-3.5 shrink-0 text-zinc-400 dark:text-zinc-500" aria-hidden="true" />
                    <span className="text-xs font-medium text-zinc-900 dark:text-zinc-100">{label}</span>
                  </span>
                  <ArrowUpRight className="h-3 w-3 shrink-0 text-zinc-400 dark:text-zinc-500" aria-hidden="true" />
                </span>
                <span className="truncate font-mono text-[10.5px] text-zinc-500 dark:text-zinc-400">
                  {handle}
                </span>
              </a>
            ))}
          </div>

          {/* Tablet/Desktop (sm+): Classic editorial 4-row hairline directory */}
          <SocialPreviewGroup placement="right">
            <div className="hidden divide-y divide-zinc-950/[0.08] border-t border-zinc-950/[0.08] dark:divide-white/[0.08] dark:border-white/[0.08] sm:block">
              {socials.map(({ id, label, handle, href, Icon }) => (
                <SocialPreviewLink
                  key={id}
                  platformId={id}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex min-h-[46px] items-center justify-between gap-3 py-2 transition-colors hover:bg-zinc-950/[0.025] dark:hover:bg-white/[0.03]"
                >
                  <span className="flex items-center gap-2.5 pl-0.5">
                    <Icon
                      className="h-4 w-4 shrink-0 text-zinc-400 transition-colors group-hover:text-zinc-950 dark:text-zinc-500 dark:group-hover:text-zinc-100"
                      aria-hidden="true"
                    />
                    <span className="text-[0.8125rem] font-medium text-zinc-800 transition-colors group-hover:text-zinc-950 dark:text-zinc-200 dark:group-hover:text-white">
                      {label}
                    </span>
                  </span>
                  <span className="flex min-w-0 items-center gap-1.5 pr-0.5 font-mono text-xs text-zinc-500 transition-colors group-hover:text-zinc-900 dark:text-zinc-400 dark:group-hover:text-zinc-200">
                    <span className="truncate">{handle}</span>
                    <ArrowUpRight
                      className="h-3.5 w-3.5 shrink-0 opacity-55 transition-[transform,opacity] duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100 motion-reduce:transform-none"
                      aria-hidden="true"
                    />
                  </span>
                </SocialPreviewLink>
              ))}
            </div>
          </SocialPreviewGroup>
        </div>

        {emailCopyState === 'failed' && (
          <p role="status" className="text-xs text-red-700 dark:text-red-400">
            Clipboard unavailable — select and copy {email}.
          </p>
        )}
      </div>
    </div>
  );
}
