import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { useReveal } from '../hooks/useReveal';
import { ServiceBlueprintGraphic } from './services/ServiceBlueprintGraphic';
import './services/servicesBlueprint.css';

interface ServicesSectionProps {
  onInquireService: (serviceTitle: string, customMessage?: string) => void;
}

const SHORT_TAB_LABELS = ['Full-Stack', 'Frontend', 'Debugging'] as const;

function getShortTabLabel(title: string, idx: number): string {
  if (idx < SHORT_TAB_LABELS.length) return SHORT_TAB_LABELS[idx];
  return title.split(/\s+(?:&|and)\s+/i)[0] || title;
}

/** Interactive monochrome Services blueprint with living diagrams and customizable scope. */
export function ServicesSection({ onInquireService }: ServicesSectionProps) {
  const { data: portfolio } = usePortfolio();
  const { ref: revealRef, isVisible } = useReveal<HTMLDivElement>();

  const [activeIndex, setActiveIndex] = useState(0);
  const [deselectedMap, setDeselectedMap] = useState<Record<string, boolean>>({});
  const [hoveredDeliverable, setHoveredDeliverable] = useState<number | null>(null);
  const [scopeLoaded, setScopeLoaded] = useState(false);
  const scopeLoadedTimerRef = useRef<number | undefined>(undefined);

  const tablistRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const activePillRef = useRef<HTMLSpanElement>(null);
  const hasMeasuredPillRef = useRef(false);

  const services = portfolio.services;
  const serviceCount = services.length;
  const safeIndex = serviceCount > 0 ? Math.min(activeIndex, serviceCount - 1) : 0;
  const activeService = services[safeIndex];

  useLayoutEffect(() => {
    tabRefs.current.length = serviceCount;
  }, [serviceCount]);

  const syncActivePill = useCallback(() => {
    const listEl = tablistRef.current;
    const pillEl = activePillRef.current;
    const activeTab = tabRefs.current[safeIndex];
    if (!listEl || !pillEl || !activeTab || activeTab.offsetWidth === 0) return;

    const right = Math.max(0, listEl.clientWidth - activeTab.offsetLeft - activeTab.offsetWidth);
    const bottom = Math.max(0, listEl.clientHeight - activeTab.offsetTop - activeTab.offsetHeight);

    if (!hasMeasuredPillRef.current) {
      pillEl.style.transition = 'none';
      pillEl.style.clipPath = `inset(${activeTab.offsetTop}px ${right}px ${bottom}px ${activeTab.offsetLeft}px round 5px)`;
      pillEl.style.opacity = '1';
      hasMeasuredPillRef.current = true;
      window.requestAnimationFrame(() => {
        if (activePillRef.current) activePillRef.current.style.transition = '';
      });
      return;
    }

    pillEl.style.clipPath = `inset(${activeTab.offsetTop}px ${right}px ${bottom}px ${activeTab.offsetLeft}px round 5px)`;
    pillEl.style.opacity = '1';
  }, [safeIndex]);

  useLayoutEffect(() => {
    syncActivePill();
  }, [syncActivePill]);

  useEffect(() => {
    let rafId = 0;
    const schedule = () => {
      if (rafId !== 0) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        syncActivePill();
      });
    };

    window.addEventListener('resize', schedule, { passive: true });
    let observer: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined' && tablistRef.current) {
      observer = new ResizeObserver(schedule);
      observer.observe(tablistRef.current);
    }

    return () => {
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      if (scopeLoadedTimerRef.current !== undefined) {
        window.clearTimeout(scopeLoadedTimerRef.current);
      }
      window.removeEventListener('resize', schedule);
      observer?.disconnect();
    };
  }, [syncActivePill]);

  const activeDeliverableFlags = useMemo(() => {
    if (!activeService) return [];
    return activeService.deliverables.map(
      (_, idx) => !deselectedMap[`${safeIndex}:${idx}`]
    );
  }, [activeService, deselectedMap, safeIndex]);

  const selectedDeliverables = useMemo(() => {
    if (!activeService) return [];
    return activeService.deliverables.filter((_, idx) => activeDeliverableFlags[idx]);
  }, [activeDeliverableFlags, activeService]);

  const totalDeliverables = activeService?.deliverables.length ?? 0;
  const selectedCount = selectedDeliverables.length;

  const toggleDeliverable = useCallback(
    (dIdx: number) => {
      const key = `${safeIndex}:${dIdx}`;
      setDeselectedMap((prev) => ({ ...prev, [key]: !prev[key] }));
    },
    [safeIndex]
  );

  const selectAllDeliverables = () => {
    if (!activeService) return;
    setDeselectedMap((prev) => {
      const next = { ...prev };
      for (let i = 0; i < activeService.deliverables.length; i += 1) {
        delete next[`${safeIndex}:${i}`];
      }
      return next;
    });
  };

  const handleSelectTab = (idx: number) => {
    setHoveredDeliverable(null);
    setActiveIndex(idx);
  };

  const handleTabKeyDown = (e: ReactKeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (serviceCount <= 1) return;
    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % serviceCount;
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + serviceCount) % serviceCount;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = serviceCount - 1;

    if (nextIdx !== null) {
      e.preventDefault();
      handleSelectTab(nextIdx);
      tabRefs.current[nextIdx]?.focus();
    }
  };

  const handleInquire = () => {
    if (!activeService) return;
    setScopeLoaded(true);
    window.clearTimeout(scopeLoadedTimerRef.current);
    scopeLoadedTimerRef.current = window.setTimeout(() => {
      setScopeLoaded(false);
    }, 1200);

    if (selectedCount > 0 && selectedCount < totalDeliverables) {
      const list = selectedDeliverables.map((item) => `- ${item}`).join('\n');
      onInquireService(
        activeService.title,
        `Hi Kurt, I'd like to discuss "${activeService.title}" focusing on:\n${list}\n\nTimeline & project context:`
      );
      return;
    }
    onInquireService(activeService.title);
  };

  const baseTimeline = activeService
    ? activeService.timeline.replace(/^Scope-based\s*[·-]\s*/i, '')
    : '';
  const displayTimeline =
    selectedCount === 0
      ? 'Custom scope'
      : selectedCount < totalDeliverables
        ? `${baseTimeline} (focused)`
        : baseTimeline;

  const ctaLabel = scopeLoaded
    ? 'Scope loaded in Contact'
    : selectedCount === 0
      ? 'Discuss custom scope'
      : selectedCount < totalDeliverables
        ? `Inquire with ${selectedCount} selected`
        : 'Start with this scope';

  return (
    <section
      id="services"
      className="section-deferred [--section-intrinsic-h:540px] relative overflow-x-clip bg-[#FCFCFB] py-12 dark:bg-[#09090B] sm:py-20"
    >
      <span
        aria-hidden="true"
        className="scroll-divider-draw pointer-events-none absolute top-0 right-0 left-0 h-px bg-zinc-950/[0.08] dark:bg-white/[0.09]"
      />
      <div ref={revealRef} className="mx-auto max-w-5xl px-5 sm:px-6 xl:max-w-6xl xl:px-8 2xl:max-w-[1320px] 3xl:max-w-[1400px]">
        <div
          className={`reveal flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between ${
            isVisible ? 'reveal-visible' : ''
          }`}
        >
          <h2 className="reveal-heading text-2xl font-medium tracking-[-0.025em] text-zinc-950 dark:text-zinc-50 sm:text-3xl">
            Services
          </h2>

          {serviceCount > 1 && (
            <div
              ref={tablistRef}
              role="tablist"
              aria-label="Service capabilities"
              className="relative grid w-full grid-cols-3 rounded-md bg-zinc-950/[0.04] p-1 ring-1 ring-zinc-950/[0.08] dark:bg-white/[0.045] dark:ring-white/[0.1] sm:inline-flex sm:w-auto"
            >
              <span
                ref={activePillRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-zinc-950 opacity-0 transition-[clip-path,opacity] duration-[240ms] ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none dark:bg-zinc-100"
              />
              {services.map((service, idx) => {
                const isSelected = idx === safeIndex;
                return (
                  <button
                    key={`${service.index}-${idx}`}
                    ref={(el) => {
                      tabRefs.current[idx] = el;
                    }}
                    type="button"
                    role="tab"
                    id={`service-tab-${idx}`}
                    aria-selected={isSelected}
                    aria-controls="service-blueprint-panel"
                    tabIndex={isSelected ? 0 : -1}
                    onClick={() => handleSelectTab(idx)}
                    onKeyDown={(e) => handleTabKeyDown(e, idx)}
                    className={`relative z-10 inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-[5px] px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors duration-150 motion-reduce:transition-none sm:px-3.5 ${
                      isSelected
                        ? 'text-white dark:text-zinc-950'
                        : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50'
                    }`}
                  >
                    <span className="font-mono text-[10px] tabular-nums opacity-65">
                      {service.index}
                    </span>
                    <span>{getShortTabLabel(service.title, idx)}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {activeService && (
          <div
            className={`surface-card scroll-build-aperture mt-6 overflow-hidden rounded-lg bg-white ring-1 ring-zinc-950/[0.085] dark:bg-[#111113] dark:ring-white/[0.11] sm:mt-8 ${
              isVisible ? 'reveal-visible' : ''
            }`}
          >
            <div className="grid grid-cols-1 divide-y divide-zinc-950/[0.08] dark:divide-white/[0.09] lg:grid-cols-12 lg:divide-x lg:divide-y-0">
              <div className="lg:col-span-5">
                <ServiceBlueprintGraphic
                  index={safeIndex}
                  timeline={displayTimeline}
                  isRevealed={isVisible}
                  activeDeliverables={activeDeliverableFlags}
                  hoveredDeliverable={hoveredDeliverable}
                  onToggleDeliverable={toggleDeliverable}
                  onHoverDeliverable={setHoveredDeliverable}
                />
              </div>

              <div
                id="service-blueprint-panel"
                key={`spec-${safeIndex}`}
                role="tabpanel"
                aria-labelledby={`service-tab-${safeIndex}`}
                onMouseLeave={() => setHoveredDeliverable(null)}
                className="service-blueprint-enter flex flex-col justify-between p-5 sm:p-7 lg:col-span-7 xl:p-9 2xl:p-10"
              >
                <div>
                  <h3 className="text-xl font-medium tracking-[-0.025em] text-zinc-950 dark:text-zinc-50 sm:text-2xl">
                    {activeService.title}
                  </h3>
                  <p className="mt-2 max-w-[52ch] text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {activeService.description}
                  </p>

                  {totalDeliverables > 0 && (
                    <div className="mt-5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="text-zinc-500 dark:text-zinc-400">
                          Included scope
                        </span>
                        <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums">
                          {selectedCount < totalDeliverables && (
                            <button
                              type="button"
                              onClick={selectAllDeliverables}
                              className="text-zinc-950 underline underline-offset-4 hover:opacity-75 dark:text-zinc-100"
                            >
                              Select all
                            </button>
                          )}
                          <span className="text-zinc-500 dark:text-zinc-400">
                            {selectedCount} / {totalDeliverables}
                          </span>
                        </div>
                      </div>

                      <ul className="reveal-stagger mt-2.5 space-y-2">
                        {activeService.deliverables.map((item, dIdx) => {
                          const checked = activeDeliverableFlags[dIdx];
                          const isHovered = hoveredDeliverable === dIdx;
                          return (
                            <li key={`${item}-${dIdx}`}>
                              <button
                                type="button"
                                role="checkbox"
                                aria-checked={checked}
                                onMouseEnter={() => setHoveredDeliverable(dIdx)}
                                onFocus={() => setHoveredDeliverable(dIdx)}
                                onBlur={() => setHoveredDeliverable(null)}
                                onClick={() => toggleDeliverable(dIdx)}
                                className={`flex min-h-[44px] w-full items-center gap-3 rounded-md px-3.5 py-2 text-left text-[13px] leading-snug ring-1 transition-[color,background-color,box-shadow,transform] duration-150 active:scale-[0.99] motion-reduce:transition-none ${
                                  checked
                                    ? isHovered
                                      ? 'bg-zinc-950/[0.035] text-zinc-950 ring-zinc-950/25 dark:bg-white/[0.05] dark:text-zinc-50 dark:ring-white/25'
                                      : 'bg-[#FCFCFB] text-zinc-800 ring-zinc-950/[0.085] hover:ring-zinc-950/20 dark:bg-[#0D0D10] dark:text-zinc-200 dark:ring-white/[0.11]'
                                    : 'bg-transparent text-zinc-500 line-through ring-zinc-950/[0.06] hover:text-zinc-700 dark:text-zinc-500 dark:ring-white/[0.08] dark:hover:text-zinc-300'
                                }`}
                              >
                                <span
                                  aria-hidden="true"
                                  className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] ring-1 transition-[color,background-color,transform] duration-150 ${
                                    checked
                                      ? 'scale-100 bg-zinc-950 text-white ring-zinc-950 dark:bg-zinc-100 dark:text-zinc-950 dark:ring-zinc-100'
                                      : 'scale-95 bg-transparent text-transparent ring-zinc-300 dark:ring-zinc-700'
                                  }`}
                                >
                                  <Check className="h-3 w-3" strokeWidth={2.5} />
                                </span>
                                <span className="shrink-0 font-mono text-[11px] tabular-nums text-zinc-400 dark:text-zinc-500">
                                  {String(dIdx + 1).padStart(2, '0')}
                                </span>
                                <span>{item}</span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}
                </div>

                <div className="mt-6 flex items-center justify-between gap-4 border-t border-zinc-950/[0.08] pt-5 dark:border-white/[0.09]">
                  <button
                    type="button"
                    onClick={handleInquire}
                    className="group inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md bg-zinc-950 px-5 py-2.5 text-xs font-medium text-white transition-[color,background-color,transform] duration-150 hover:bg-zinc-800 active:scale-[0.98] motion-reduce:transition-none dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white sm:w-auto"
                  >
                    <span>{ctaLabel}</span>
                    {scopeLoaded ? (
                      <Check className="h-3.5 w-3.5 text-emerald-400 dark:text-emerald-600" aria-hidden="true" />
                    ) : (
                      <ArrowRight
                        className="h-3.5 w-3.5 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover/btn:translate-x-0.5 group-hover:translate-x-0.5 motion-reduce:transition-none"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
