import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowDownToLine, FileText, FlaskConical, Menu, Moon, Search, Sun, X } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { getShortcutLabel } from '../utils/platform';
import { toggleColorScheme } from '../utils/theme';
import { safeHref, isExternalHttpUrl } from '../utils/url';
import type { NavLinkItem } from './MobileNavMenu';
import type { LabOrigin } from './lab/LabExperience';
import { OPEN_LAB_EVENT } from './lab/labLauncher';
import { useNavbarScrollSpy } from './useNavbarScrollSpy';

const loadMobileNavMenu = () =>
  import('./MobileNavMenu').then((m) => ({ default: m.MobileNavMenu }));
const LazyMobileNavMenu = lazy(loadMobileNavMenu);
const loadLabExperience = () =>
  import('./lab/LabExperience').then((m) => ({ default: m.LabExperience }));
const LazyLabExperience = lazy(loadLabExperience);

export interface NavbarProps {
  onOpenCommandMenu: () => void;
  mobileOpen: boolean;
  onMobileOpenChange: (open: boolean) => void;
  onOpenResume?: () => void;
}

const NAV_LINKS: NavLinkItem[] = [
  { label: 'Work', href: '#work' },
  { label: 'Experience', href: '#experience' },
  { label: 'Services', href: '#services' },
  { label: 'Contact', href: '#contact' },
];

const SECTION_IDS = NAV_LINKS.map((link) => link.href.slice(1));

interface PillInset {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

const PILL_MOVE_CLASSES = [
  'transition-[clip-path,opacity]',
  'duration-[200ms]',
  'ease-[cubic-bezier(0.23,1,0.32,1)]',
] as const;
const ACTIVE_PILL_MOVE_CLASSES = [
  'transition-[clip-path,opacity]',
  'duration-[260ms]',
  'ease-[cubic-bezier(0.23,1,0.32,1)]',
] as const;
const PILL_FADE_CLASSES = [
  'transition-opacity',
  'duration-150',
  'ease-out',
] as const;

function applyClipPill(
  pillEl: HTMLSpanElement | null,
  metrics: PillInset | undefined,
  wasVisibleRef: { current: boolean },
  moveClasses: readonly string[]
) {
  if (!pillEl) return;
  if (!metrics) {
    wasVisibleRef.current = false;
    pillEl.style.opacity = '0';
    return;
  }

  const animateMove = wasVisibleRef.current;
  wasVisibleRef.current = true;
  pillEl.classList.remove(...moveClasses, ...PILL_FADE_CLASSES);
  pillEl.classList.add(...(animateMove ? moveClasses : PILL_FADE_CLASSES));
  pillEl.style.clipPath = `inset(${metrics.top}px ${metrics.right}px ${metrics.bottom}px ${metrics.left}px round 6px)`;
  pillEl.style.opacity = '1';
}

export function Navbar({
  onOpenCommandMenu,
  mobileOpen,
  onMobileOpenChange,
  onOpenResume,
}: NavbarProps) {
  const { data: portfolio } = usePortfolio();
  const { isScrolled, activeSection, progressBarRef, lockActiveSection } =
    useNavbarScrollSpy(SECTION_IDS);
  const [shortcutLabel] = useState<string>(() => getShortcutLabel());
  const [mobileMenuMounted, setMobileMenuMounted] = useState(mobileOpen);
  const [labOpen, setLabOpen] = useState(false);
  const [labMounted, setLabMounted] = useState(false);
  const [labOrigin, setLabOrigin] = useState<LabOrigin>({ x: 0, y: 0 });

  const handleOpenLab = useCallback(
    (e?: React.MouseEvent<HTMLButtonElement>) => {
      if (e) {
        const rect = e.currentTarget.getBoundingClientRect();
        setLabOrigin({
          x: Math.round(rect.left + rect.width * 0.5),
          y: Math.round(rect.top + rect.height * 0.5),
        });
      } else {
        setLabOrigin({ x: Math.round(window.innerWidth * 0.85), y: 28 });
      }
      onMobileOpenChange(false);
      setLabMounted(true);
      setLabOpen(true);
    },
    [onMobileOpenChange]
  );

  useEffect(() => {
    if (mobileOpen) setMobileMenuMounted(true);
  }, [mobileOpen]);

  useEffect(() => {
    const onOpenLabEvent = (ev: Event) => {
      const detail = (ev as CustomEvent<LabOrigin | undefined>).detail;
      setLabOrigin(
        detail ?? { x: Math.round(window.innerWidth * 0.5), y: Math.round(window.innerHeight * 0.5) }
      );
      onMobileOpenChange(false);
      setLabMounted(true);
      setLabOpen(true);
    };
    window.addEventListener(OPEN_LAB_EVENT, onOpenLabEvent);
    return () => window.removeEventListener(OPEN_LAB_EVENT, onOpenLabEvent);
  }, [onMobileOpenChange]);

  const headerRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const navLinkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const hoverPillRef = useRef<HTMLSpanElement>(null);
  const activePillRef = useRef<HTMLSpanElement>(null);
  const pillMetricsRef = useRef<Record<string, PillInset>>({});
  const hoveredHrefRef = useRef('');
  const activeSectionRef = useRef(activeSection);
  const wasActiveVisibleRef = useRef(false);
  const wasHoverVisibleRef = useRef(false);
  const resumeHref = safeHref(portfolio.profile.resumeUrl, {
    httpsOrRootOnly: true,
  });
  const isExternalResume = isExternalHttpUrl(resumeHref);

  const syncPillsFromCache = useCallback(() => {
    const active = activeSectionRef.current;
    const hovered = hoveredHrefRef.current;
    const effectiveHover = hovered && hovered !== active ? hovered : '';

    applyClipPill(
      activePillRef.current,
      active ? pillMetricsRef.current[active] : undefined,
      wasActiveVisibleRef,
      ACTIVE_PILL_MOVE_CLASSES
    );
    applyClipPill(
      hoverPillRef.current,
      effectiveHover ? pillMetricsRef.current[effectiveHover] : undefined,
      wasHoverVisibleRef,
      PILL_MOVE_CLASSES
    );
  }, []);

  const measureAndSyncPills = useCallback(() => {
    const navEl = navRef.current;
    if (!navEl) {
      pillMetricsRef.current = {};
      syncPillsFromCache();
      return;
    }

    const navWidth = navEl.clientWidth;
    const navHeight = navEl.clientHeight;
    const nextMetrics: Record<string, PillInset> = {};

    for (const link of NAV_LINKS) {
      const targetLink = navLinkRefs.current[link.href];
      if (!targetLink || targetLink.offsetWidth === 0) continue;
      nextMetrics[link.href] = {
        top: targetLink.offsetTop,
        left: targetLink.offsetLeft,
        right: Math.max(0, navWidth - targetLink.offsetLeft - targetLink.offsetWidth),
        bottom: Math.max(0, navHeight - targetLink.offsetTop - targetLink.offsetHeight),
      };
    }

    pillMetricsRef.current = nextMetrics;
    syncPillsFromCache();
  }, [syncPillsFromCache]);

  const setHoveredHref = useCallback(
    (href: string) => {
      if (hoveredHrefRef.current === href) return;
      hoveredHrefRef.current = href;
      syncPillsFromCache();
    },
    [syncPillsFromCache]
  );

  useLayoutEffect(() => {
    activeSectionRef.current = activeSection;
    syncPillsFromCache();
  }, [activeSection, syncPillsFromCache]);

  const measureRef = useRef(measureAndSyncPills);
  useLayoutEffect(() => {
    measureRef.current = measureAndSyncPills;
  }, [measureAndSyncPills]);

  useEffect(() => {
    measureRef.current();

    let pillRaf = 0;
    const schedulePillUpdate = () => {
      if (pillRaf !== 0) return;
      pillRaf = window.requestAnimationFrame(() => {
        pillRaf = 0;
        measureRef.current();
      });
    };

    window.addEventListener('resize', schedulePillUpdate, { passive: true });

    let observer: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined' && navRef.current) {
      observer = new ResizeObserver(schedulePillUpdate);
      observer.observe(navRef.current);
    }

    let cancelled = false;
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) schedulePillUpdate();
      });
    }
    document.fonts?.addEventListener?.('loadingdone', schedulePillUpdate);

    return () => {
      cancelled = true;
      if (pillRaf !== 0) window.cancelAnimationFrame(pillRaf);
      window.removeEventListener('resize', schedulePillUpdate);
      document.fonts?.removeEventListener?.('loadingdone', schedulePillUpdate);
      observer?.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onMobileOpenChange(false);
        menuButtonRef.current?.focus();
      }
    };
    const onResize = () => {
      if (window.innerWidth >= 768) onMobileOpenChange(false);
    };
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (target && !headerRef.current?.contains(target)) {
        onMobileOpenChange(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [mobileOpen, onMobileOpenChange]);

  const handleOpenCommandMenu = () => {
    onMobileOpenChange(false);
    onOpenCommandMenu();
  };

  return (
    <header
      ref={headerRef}
      className={`sticky top-0 z-30 border-b transition-[border-color,box-shadow] duration-200 motion-reduce:transition-none ${
        isScrolled
          ? 'border-zinc-950/[0.09] shadow-[0_1px_0_rgba(9,9,11,0.03)] dark:border-white/[0.1] dark:shadow-[0_1px_0_rgba(0,0,0,0.45)]'
          : 'border-zinc-950/[0.05] dark:border-white/[0.06]'
      }`}
    >
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 z-10 transition-colors duration-200 motion-reduce:transition-none ${
          isScrolled
            ? 'bg-[#FCFCFB]/[0.95] md:bg-[#FCFCFB]/[0.82] md:backdrop-blur-md md:backdrop-saturate-150 dark:bg-[#09090B]/[0.95] dark:md:bg-[#09090B]/[0.78]'
            : 'bg-[#FCFCFB]/[0.98] dark:bg-[#09090B]/[0.98]'
        }`}
      />
      <div className="hero-nav-enter relative z-20 mx-auto flex h-14 max-w-5xl items-center justify-between px-5 sm:h-16 sm:px-6 xl:max-w-6xl xl:px-8 2xl:max-w-[1320px]">
        <a
          href="#top"
          className="inline-flex min-h-[44px] items-center gap-2.5 text-sm font-medium tracking-[-0.015em] text-zinc-950 transition-opacity hover:opacity-75 motion-reduce:transition-none dark:text-zinc-50"
        >
          <span className="inline-flex h-7 min-w-7 items-center justify-center rounded-md bg-zinc-950 px-1.5 font-mono text-[11px] font-medium tracking-[-0.02em] text-white ring-1 ring-inset ring-white/20 dark:bg-zinc-100 dark:text-zinc-950 dark:ring-zinc-950/20">
            {portfolio.profile.initials}
          </span>
          <span>{portfolio.profile.name}</span>
        </a>

        <nav
          ref={navRef}
          aria-label="Primary"
          onMouseLeave={() => setHoveredHref('')}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
              setHoveredHref('');
            }
          }}
          className="relative hidden h-8 items-center gap-1 md:flex"
        >
          <span
            ref={hoverPillRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-zinc-950/[0.05] opacity-0 transition-opacity duration-150 ease-out motion-reduce:transition-none dark:bg-white/[0.07]"
          />

          <span
            ref={activePillRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-zinc-950 opacity-0 transition-opacity duration-150 ease-out motion-reduce:transition-none dark:bg-zinc-100"
          />

          {NAV_LINKS.map((link) => {
            const isActive = activeSection === link.href;
            return (
              <a
                key={link.href}
                ref={(el) => {
                  navLinkRefs.current[link.href] = el;
                }}
                href={link.href}
                aria-current={isActive ? 'location' : undefined}
                onMouseEnter={() => setHoveredHref(link.href)}
                onFocus={() => setHoveredHref(link.href)}
                onClick={() => lockActiveSection(link.href)}
                className={`relative z-10 inline-flex h-8 items-center rounded-md text-[13px] font-medium tracking-[-0.01em] transition-[color,transform] duration-150 ease-out active:scale-[0.97] motion-reduce:transition-none motion-reduce:transform-none md:px-3 lg:px-3.5 ${
                  isActive
                    ? 'text-white dark:text-zinc-950'
                    : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50'
                }`}
              >
                {link.label}
              </a>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleColorScheme}
            data-theme-toggle="true"
            title="Toggle color theme"
            className="group surface-card inline-flex h-11 w-11 items-center justify-center rounded-md bg-white text-zinc-600 ring-1 ring-zinc-950/[0.11] transition-[color,background-color,box-shadow,transform] duration-150 ease-out hover:bg-zinc-50 hover:text-zinc-950 hover:ring-zinc-950/25 active:scale-[0.94] motion-reduce:transition-none motion-reduce:transform-none dark:bg-[#141417] dark:text-zinc-400 dark:ring-white/[0.12] dark:hover:bg-[#1C1C21] dark:hover:text-zinc-50 dark:hover:ring-white/25 sm:h-10 sm:w-10"
          >
            <span data-theme-icon="true" className="relative h-4 w-4" aria-hidden="true">
              <Moon className="absolute inset-0 h-4 w-4 rotate-0 scale-100 opacity-100 transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-rotate-12 motion-reduce:transition-none motion-reduce:transform-none dark:rotate-90 dark:scale-50 dark:opacity-0" />
              <Sun className="absolute inset-0 h-4 w-4 -rotate-90 scale-50 opacity-0 transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none motion-reduce:transform-none dark:rotate-0 dark:scale-100 dark:opacity-100 dark:group-hover:rotate-12" />
            </span>
            <span className="sr-only dark:hidden">Switch to dark theme</span>
            <span className="sr-only hidden dark:inline">Switch to light theme</span>
          </button>

          <button
            type="button"
            onClick={handleOpenCommandMenu}
            aria-label="Open command menu"
            className="surface-card inline-flex h-11 w-11 items-center justify-center gap-2 rounded-md bg-white p-0 text-xs font-medium text-zinc-600 ring-1 ring-zinc-950/[0.11] transition-[color,background-color,box-shadow,transform] duration-150 ease-out hover:bg-zinc-50 hover:text-zinc-950 hover:ring-zinc-950/25 active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none dark:bg-[#141417] dark:text-zinc-400 dark:ring-white/[0.12] dark:hover:bg-[#1C1C21] dark:hover:text-zinc-50 dark:hover:ring-white/25 sm:h-10 sm:w-10 lg:h-auto lg:min-h-[40px] lg:w-auto lg:px-3"
          >
            <Search className="h-4 w-4 text-zinc-600 dark:text-zinc-400 lg:h-3.5 lg:w-3.5 lg:text-zinc-500 dark:lg:text-zinc-400" aria-hidden="true" />
            <kbd className="hidden font-mono text-[11px] font-normal text-zinc-600 dark:text-zinc-400 lg:inline-flex">
              {shortcutLabel}
            </kbd>
          </button>

          <button
            type="button"
            onPointerEnter={() => void loadLabExperience()}
            onFocus={() => void loadLabExperience()}
            onClick={handleOpenLab}
            aria-label="Enter experimental Lab redesign"
            className="surface-card hidden min-h-[40px] items-center gap-1.5 rounded-md bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 ring-1 ring-zinc-950/[0.11] transition-[color,background-color,box-shadow,transform] duration-150 ease-out hover:bg-zinc-50 hover:text-zinc-950 hover:ring-zinc-950/25 active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none dark:bg-[#141417] dark:text-zinc-300 dark:ring-white/[0.12] dark:hover:bg-[#1C1C21] dark:hover:text-zinc-50 dark:hover:ring-white/25 sm:inline-flex"
          >
            <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Lab</span>
          </button>

          {resumeHref &&
            (!isExternalResume && onOpenResume ? (
              <button
                type="button"
                onClick={onOpenResume}
                aria-label="Preview or download Resume PDF"
                className="surface-card hidden min-h-[40px] items-center gap-1.5 rounded-md bg-white px-3 py-1.5 text-xs font-medium text-zinc-950 ring-1 ring-zinc-950/[0.11] transition-[color,background-color,box-shadow,transform] duration-150 ease-out hover:bg-zinc-50 hover:ring-zinc-950/25 active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none dark:bg-[#141417] dark:text-zinc-100 dark:ring-white/[0.12] dark:hover:bg-[#1C1C21] dark:hover:ring-white/25 sm:inline-flex lg:px-3.5"
              >
                <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  Resume<span className="hidden lg:inline"> PDF</span>
                </span>
              </button>
            ) : (
              <a
                href={resumeHref}
                download={isExternalResume ? undefined : portfolio.profile.resumeFileName}
                target={isExternalResume ? '_blank' : undefined}
                rel={isExternalResume ? 'noopener noreferrer' : undefined}
                aria-label="Download Resume PDF"
                className="surface-card hidden min-h-[40px] items-center gap-1.5 rounded-md bg-white px-3 py-1.5 text-xs font-medium text-zinc-950 ring-1 ring-zinc-950/[0.11] transition-[color,background-color,box-shadow,transform] duration-150 ease-out hover:bg-zinc-50 hover:ring-zinc-950/25 active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none dark:bg-[#141417] dark:text-zinc-100 dark:ring-white/[0.12] dark:hover:bg-[#1C1C21] dark:hover:ring-white/25 sm:inline-flex lg:px-3.5"
              >
                <ArrowDownToLine className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  Resume<span className="hidden lg:inline"> PDF</span>
                </span>
              </a>
            ))}

          <button
            ref={menuButtonRef}
            type="button"
            onPointerEnter={() => void loadMobileNavMenu()}
            onFocus={() => void loadMobileNavMenu()}
            onClick={() => onMobileOpenChange(!mobileOpen)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav"
            aria-label={
              mobileOpen ? 'Close navigation menu' : 'Open navigation menu'
            }
            className="inline-flex h-11 w-11 items-center justify-center rounded-md bg-white text-zinc-950 ring-1 ring-zinc-950/[0.1] transition-[color,background-color,box-shadow,transform] duration-150 ease-out hover:ring-zinc-950/25 active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none dark:bg-[#111113] dark:text-zinc-100 dark:ring-white/[0.12] dark:hover:bg-zinc-900 dark:hover:ring-white/25 md:hidden"
          >
            <span className="relative h-4 w-4" aria-hidden="true">
              <Menu
                className={`absolute inset-0 h-4 w-4 transition-[transform,opacity] duration-150 ease-out motion-reduce:transition-none motion-reduce:transform-none ${
                  mobileOpen
                    ? 'scale-75 rotate-12 opacity-0'
                    : 'scale-100 rotate-0 opacity-100'
                }`}
              />
              <X
                className={`absolute inset-0 h-4 w-4 transition-[transform,opacity] duration-150 ease-out motion-reduce:transition-none motion-reduce:transform-none ${
                  mobileOpen
                    ? 'scale-100 rotate-0 opacity-100'
                    : 'scale-75 -rotate-12 opacity-0'
                }`}
              />
            </span>
          </button>
        </div>
      </div>

      {mobileMenuMounted && (
        <Suspense fallback={null}>
          <LazyMobileNavMenu
            open={mobileOpen}
            links={NAV_LINKS}
            activeSection={activeSection}
            resumeHref={resumeHref}
            resumeFileName={portfolio.profile.resumeFileName}
            onOpenResume={onOpenResume}
            onOpenLab={handleOpenLab}
            onClose={() => onMobileOpenChange(false)}
          />
        </Suspense>
      )}

      {labMounted && (
        <Suspense fallback={null}>
          <LazyLabExperience open={labOpen} origin={labOrigin} onClose={() => setLabOpen(false)} />
        </Suspense>
      )}

      <div
        aria-hidden="true"
        className="hero-nav-rule pointer-events-none absolute right-0 bottom-0 left-0 z-20 h-px bg-zinc-950/[0.08] dark:bg-white/[0.09]"
      />
      <div
        ref={progressBarRef}
        aria-hidden="true"
        className="scroll-progress-x-native pointer-events-none absolute right-0 bottom-0 left-0 z-30 h-[1.5px] origin-left bg-[#09090B] will-change-transform motion-reduce:transition-none dark:bg-zinc-100"
      />
    </header>
  );
}
