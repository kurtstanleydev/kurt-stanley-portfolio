import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight, Github, Linkedin } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import type { ProjectItem } from '../data/portfolio';
import { prefetchGitHubActivity } from '../utils/githubClient';
import { safeHref } from '../utils/url';
import { HeroFieldCanvas } from './hero/HeroFieldCanvas';
import { HeroMobileFeaturedRow } from './hero/HeroMobileFeaturedRow';
import { HeroShowcase } from './hero/HeroShowcase';
import { SocialPreviewGroup, SocialPreviewLink } from './social/SocialPreviewGroup';

export interface HeroProps {
  onSelectProject?: (project: ProjectItem) => void;
  onOpenWrapped?: () => void;
}

const UTC_OFFSET_REGEX = /^(?:UTC|GMT)\s*([+-])\s*(\d{1,2})(?::?(\d{2}))?$/i;

function formatTimeForTimezone(timezone: string): string {
  const trimmed = timezone.trim();
  if (!trimmed) return '';

  const offsetMatch = UTC_OFFSET_REGEX.exec(trimmed);
  if (offsetMatch) {
    const sign = offsetMatch[1] === '-' ? -1 : 1;
    const hours = Number(offsetMatch[2]);
    const minutes = offsetMatch[3] ? Number(offsetMatch[3]) : 0;
    if (hours <= 14 && minutes < 60) {
      const shifted = new Date(Date.now() + sign * (hours * 60 + minutes) * 60_000);
      return new Intl.DateTimeFormat('en-US', {
        timeZone: 'UTC',
        hour: 'numeric',
        minute: '2-digit',
      }).format(shifted);
    }
    return '';
  }

  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: trimmed,
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date());
  } catch {
    return '';
  }
}

function formatTimezoneLabel(timezone: string): string {
  const trimmed = timezone.trim();
  if (/^asia\/manila$/i.test(trimmed)) return 'PHT';
  return trimmed;
}

export function Hero({ onSelectProject, onOpenWrapped }: HeroProps) {
  const {
    data: { profile, contact, projects },
  } = usePortfolio();

  const [localTime, setLocalTime] = useState<string>(() =>
    formatTimeForTimezone(profile.timezone)
  );
  const [isDesktopShowcase, setIsDesktopShowcase] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return true;
    return window.matchMedia('(min-width: 768px)').matches;
  });
  const ctaRef = useRef<HTMLAnchorElement>(null);
  const ctaRectRef = useRef<{
    left: number;
    top: number;
    width: number;
    height: number;
  } | null>(null);
  const ctaRafRef = useRef<number>(0);
  const pointerCapableRef = useRef(false);
  const isHoveringCtaRef = useRef(false);

  const syncClock = useCallback(() => {
    setLocalTime(formatTimeForTimezone(profile.timezone));
  }, [profile.timezone]);

  const measureCtaRect = useCallback(() => {
    const el = ctaRef.current;
    if (!el) {
      ctaRectRef.current = null;
      return;
    }
    const prevTransform = el.style.transform;
    if (prevTransform) {
      el.style.transform = '';
    }
    const rect = el.getBoundingClientRect();
    ctaRectRef.current = {
      left: rect.left,
      top: rect.top,
      width: rect.width,
      height: rect.height,
    };
    if (prevTransform && isHoveringCtaRef.current) {
      el.style.transform = prevTransform;
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const finePointerMq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reducedMotionMq = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    );

    const syncCapabilities = () => {
      const enabled = finePointerMq.matches && !reducedMotionMq.matches;
      pointerCapableRef.current = enabled;
      if (!enabled && ctaRef.current) {
        ctaRef.current.style.transitionProperty = '';
        ctaRef.current.style.transform = '';
        ctaRectRef.current = null;
      }
    };

    const onViewportChange = () => {
      if (isHoveringCtaRef.current && pointerCapableRef.current) {
        measureCtaRect();
      } else {
        ctaRectRef.current = null;
      }
    };

    const onScroll = () => {
      ctaRectRef.current = null;
    };

    syncCapabilities();
    finePointerMq.addEventListener('change', syncCapabilities);
    reducedMotionMq.addEventListener('change', syncCapabilities);
    window.addEventListener('resize', onViewportChange, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      finePointerMq.removeEventListener('change', syncCapabilities);
      reducedMotionMq.removeEventListener('change', syncCapabilities);
      window.removeEventListener('resize', onViewportChange);
      window.removeEventListener('scroll', onScroll);
      if (ctaRafRef.current !== 0) {
        window.cancelAnimationFrame(ctaRafRef.current);
      }
    };
  }, [measureCtaRect]);

  const handleCtaPointerEnter = (e: React.PointerEvent<HTMLAnchorElement>) => {
    const el = ctaRef.current;
    if (!el || e.pointerType === 'touch' || !pointerCapableRef.current) return;
    isHoveringCtaRef.current = true;
    el.style.transitionProperty = 'color, background-color, box-shadow';
    if (el.style.transform) {
      el.style.transform = '';
    }
    measureCtaRect();
  };

  const handleCtaPointerMove = (e: React.PointerEvent<HTMLAnchorElement>) => {
    const el = ctaRef.current;
    if (!el || e.pointerType === 'touch' || !pointerCapableRef.current) return;
    if (!isHoveringCtaRef.current) {
      isHoveringCtaRef.current = true;
      el.style.transitionProperty = 'color, background-color, box-shadow';
    }
    if (!ctaRectRef.current) {
      measureCtaRect();
    }

    const { clientX, clientY } = e;
    if (ctaRafRef.current !== 0) {
      window.cancelAnimationFrame(ctaRafRef.current);
    }
    ctaRafRef.current = window.requestAnimationFrame(() => {
      ctaRafRef.current = 0;
      const rect = ctaRectRef.current;
      if (!rect || rect.width === 0 || rect.height === 0) return;
      const relX =
        (clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
      const relY =
        (clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
      const maxPull = 4;
      const x = Math.max(-maxPull, Math.min(maxPull, relX * maxPull));
      const y = Math.max(-maxPull, Math.min(maxPull, relY * maxPull));
      el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
    });
  };

  const handleCtaPointerDown = () => {
    if (ctaRafRef.current !== 0) {
      window.cancelAnimationFrame(ctaRafRef.current);
      ctaRafRef.current = 0;
    }
    const el = ctaRef.current;
    if (el) {
      el.style.transitionProperty = '';
      if (el.style.transform) {
        el.style.transform = '';
      }
    }
  };

  const handleCtaPointerLeave = () => {
    isHoveringCtaRef.current = false;
    ctaRectRef.current = null;
    if (ctaRafRef.current !== 0) {
      window.cancelAnimationFrame(ctaRafRef.current);
      ctaRafRef.current = 0;
    }
    const el = ctaRef.current;
    if (el) {
      el.style.transitionProperty = '';
      if (el.style.transform) {
        el.style.transform = 'translate3d(0px, 0px, 0)';
      }
    }
  };

  const handleCtaTransitionEnd = (
    e: React.TransitionEvent<HTMLAnchorElement>
  ) => {
    if (
      e.propertyName === 'transform' &&
      !isHoveringCtaRef.current &&
      ctaRef.current &&
      ctaRef.current.style.transform
    ) {
      ctaRef.current.style.transform = '';
    }
  };

  useEffect(() => {
    let timer: number | undefined;

    const start = () => {
      if (timer !== undefined) window.clearInterval(timer);
      timer = window.setInterval(syncClock, 30_000);
    };

    const stop = () => {
      if (timer !== undefined) {
        window.clearInterval(timer);
        timer = undefined;
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        stop();
      } else {
        syncClock();
        start();
      }
    };

    if (!document.hidden) {
      start();
    }

    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      stop();
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [syncClock]);

  useEffect(() => {
    setLocalTime(formatTimeForTimezone(profile.timezone));
  }, [profile.timezone]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(min-width: 768px)');
    const sync = () => setIsDesktopShowcase(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const githubHref = safeHref(contact.githubUrl);
  const linkedinHref = safeHref(contact.linkedinUrl);
  const featuredProjects = projects.filter((p) => p.featured !== false).slice(0, 5);
  const heroProjects = featuredProjects.length > 0 ? featuredProjects : projects.slice(0, 5);
  const hasProjects = heroProjects.length > 0;

  return (
    <section
      id="top"
      className="hero-atmosphere overflow-x-clip bg-[#FCFCFB] pt-8 pb-10 dark:bg-[#09090B] sm:pt-14 sm:pb-16 lg:flex lg:min-h-[min(calc(100svh-4rem),56rem)] lg:flex-col lg:pt-14 lg:pb-8"
    >
      <HeroFieldCanvas />
      <div className="portfolio-shell relative z-10 lg:flex lg:flex-1 lg:flex-col lg:justify-between">
        <div
          className={
            hasProjects
              ? 'grid gap-5 sm:gap-6 lg:my-auto lg:grid-cols-12 lg:items-center lg:gap-10 xl:gap-14'
              : 'lg:my-auto'
          }
        >
          <div className={hasProjects ? 'min-w-0 lg:col-span-6' : ''}>
            <div className="hero-scroll-copy">
            <div className="overflow-hidden">
              <div className="hero-stagger-1 inline-flex items-center gap-2">
                <span className="relative mt-[0.3125rem] flex h-1.5 w-1.5 shrink-0 self-start" aria-hidden="true">
                  <span className="status-halo absolute inset-0 rounded-full bg-emerald-500/70 dark:bg-emerald-400/70" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400" />
                </span>
                <span className="font-mono text-xs text-zinc-700 dark:text-zinc-300">
                  {profile.availabilityLabel}
                </span>
              </div>
            </div>

            <h1 className="mt-3 max-w-[16ch] text-balance text-[1.7rem] leading-[1.08] font-medium tracking-[-0.042em] text-zinc-950 dark:text-zinc-50 min-[375px]:text-[1.95rem] sm:mt-4 sm:text-[2.85rem] sm:leading-[1.03] lg:text-[3.35rem] lg:leading-[1.01] xl:text-[3.85rem] 2xl:text-[4.25rem]">
              {profile.headline.trim().split(/\s+/).map((word, idx, arr) => (
                <span key={`${word}-${idx}`}>
                  <span className="inline-block overflow-hidden align-bottom pb-[0.1em] -mb-[0.1em]">
                    <span
                      className="hero-word-rise inline-block"
                      style={{ animationDelay: `${110 + idx * 42}ms` }}
                    >
                      {word}
                    </span>
                  </span>
                  {idx < arr.length - 1 ? ' ' : null}
                </span>
              ))}
            </h1>

            <p className="hero-stagger-3 mt-3 max-w-[46ch] text-[0.9375rem] leading-relaxed text-zinc-600 dark:text-zinc-400 sm:mt-5 sm:text-[1.0625rem] sm:leading-relaxed">
              {profile.intro}
            </p>

            <div className="hero-stagger-cta mt-5 grid grid-cols-2 gap-2.5 sm:mt-8 sm:flex sm:flex-wrap sm:items-center sm:gap-3">
              <a
                ref={ctaRef}
                href="#work"
                onPointerEnter={handleCtaPointerEnter}
                onPointerMove={handleCtaPointerMove}
                onPointerDown={handleCtaPointerDown}
                onPointerLeave={handleCtaPointerLeave}
                onTransitionEnd={handleCtaTransitionEnd}
                className="group inline-flex min-h-[2.75rem] items-center justify-center gap-2 rounded-md bg-zinc-950 px-4 py-2.5 text-sm font-medium text-white transition-[color,background-color,box-shadow,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-zinc-800 active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white sm:px-5"
              >
                <span className="sm:hidden">View Work</span>
                <span className="hidden sm:inline">View Selected Work</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
                  aria-hidden="true"
                />
              </a>

              <a
                href="#contact"
                className="surface-card inline-flex min-h-[2.75rem] items-center justify-center gap-2 rounded-md bg-white px-4 py-2.5 text-sm font-medium text-zinc-950 ring-1 ring-zinc-950/[0.12] transition-[color,background-color,box-shadow,transform] duration-150 ease-out hover:bg-zinc-50 hover:ring-zinc-950/25 active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none dark:bg-[#141417] dark:text-zinc-100 dark:ring-white/[0.12] dark:hover:bg-[#1C1C21] dark:hover:ring-white/25 sm:px-5"
              >
                <span>Get in Touch</span>
              </a>

              <SocialPreviewGroup placement="top">
                <div className="hidden items-center gap-2 sm:ml-1 sm:flex">
                  {githubHref && (
                    <SocialPreviewLink
                      platformId="github"
                      href={githubHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="GitHub profile"
                      className="surface-card inline-flex h-11 w-11 items-center justify-center rounded-md bg-white text-zinc-700 ring-1 ring-zinc-950/[0.11] transition-[color,background-color,box-shadow,transform] duration-150 ease-out hover:bg-zinc-50 hover:text-zinc-950 hover:ring-zinc-950/25 active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none dark:bg-[#141417] dark:text-zinc-400 dark:ring-white/[0.12] dark:hover:bg-[#1C1C21] dark:hover:text-zinc-50 dark:hover:ring-white/25"
                    >
                      <Github className="h-4 w-4" aria-hidden="true" />
                    </SocialPreviewLink>
                  )}
                  {linkedinHref && (
                    <SocialPreviewLink
                      platformId="linkedin"
                      href={linkedinHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="LinkedIn profile"
                      className="surface-card inline-flex h-11 w-11 items-center justify-center rounded-md bg-white text-zinc-700 ring-1 ring-zinc-950/[0.11] transition-[color,background-color,box-shadow,transform] duration-150 ease-out hover:bg-zinc-50 hover:text-zinc-950 hover:ring-zinc-950/25 active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none dark:bg-[#141417] dark:text-zinc-400 dark:ring-white/[0.12] dark:hover:bg-[#1C1C21] dark:hover:text-zinc-50 dark:hover:ring-white/25"
                    >
                      <Linkedin className="h-4 w-4" aria-hidden="true" />
                    </SocialPreviewLink>
                  )}
                </div>
              </SocialPreviewGroup>
            </div>
            </div>
          </div>

          {hasProjects && (
            <div className="hero-stagger-4 min-w-0 lg:col-span-6">
              <div className="hero-scroll-depth">
                {isDesktopShowcase ? (
                  <HeroShowcase projects={heroProjects} onSelectProject={onSelectProject} />
                ) : (
                  <HeroMobileFeaturedRow
                    project={heroProjects[0]}
                    onSelectProject={onSelectProject}
                  />
                )}
              </div>
            </div>
          )}
        </div>

        <div className="relative mt-6 pt-3.5 sm:mt-8 lg:mt-10 lg:pt-4">
          <span
            aria-hidden="true"
            className="hero-meta-rule pointer-events-none absolute top-0 right-0 left-0 h-px bg-zinc-950/[0.08] dark:bg-white/[0.09]"
          />
          <div className="hero-stagger-meta flex flex-col gap-1.5 font-mono text-xs tabular-nums text-zinc-500 dark:text-zinc-400 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-4 sm:gap-y-2">
          <span className="truncate">
            {localTime
              ? `${profile.location} · ${localTime} ${formatTimezoneLabel(profile.timezone)}`
              : `${profile.location} · ${formatTimezoneLabel(profile.timezone)}`}
          </span>
          {profile.focusSummary && (
            <span className="hidden text-zinc-400 dark:text-zinc-600 sm:inline" aria-hidden="true">
              /
            </span>
          )}
          {profile.focusSummary && (
            <span className="hidden sm:inline">{profile.focusSummary}</span>
          )}
          {onOpenWrapped && (
            <button
              type="button"
              onMouseEnter={() => {
                prefetchGitHubActivity(2026);
                void import('./wrapped/WrappedExperience');
              }}
              onFocus={() => {
                prefetchGitHubActivity(2026);
                void import('./wrapped/WrappedExperience');
              }}
              onClick={onOpenWrapped}
              className="group hidden items-center gap-1 font-mono text-xs text-zinc-700 underline-offset-4 transition-colors hover:text-zinc-950 hover:underline dark:text-zinc-300 dark:hover:text-zinc-50 sm:ml-auto sm:inline-flex"
            >
              <span>2026 Wrapped</span>
              <ArrowUpRight
                className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </button>
          )}
          {(githubHref || linkedinHref || onOpenWrapped) && (
            <div className="flex items-center gap-4 sm:hidden">
              {githubHref && (
                <a
                  href={githubHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[36px] items-center text-zinc-700 underline decoration-zinc-300 underline-offset-4 hover:text-zinc-950 dark:text-zinc-300 dark:decoration-zinc-700 dark:hover:text-zinc-50"
                >
                  GitHub
                </a>
              )}
              {linkedinHref && (
                <a
                  href={linkedinHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[36px] items-center text-zinc-700 underline decoration-zinc-300 underline-offset-4 hover:text-zinc-950 dark:text-zinc-300 dark:decoration-zinc-700 dark:hover:text-zinc-50"
                >
                  LinkedIn
                </a>
              )}
              {onOpenWrapped && (
                <button
                  type="button"
                  onTouchStart={() => {
                    prefetchGitHubActivity(2026);
                    void import('./wrapped/WrappedExperience');
                  }}
                  onClick={onOpenWrapped}
                  className="ml-auto inline-flex min-h-[36px] items-center gap-1 text-zinc-900 underline decoration-zinc-400 underline-offset-4 dark:text-zinc-100 dark:decoration-zinc-600"
                >
                  <span>2026 Wrapped</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          )}
          </div>
        </div>
      </div>
    </section>
  );
}
