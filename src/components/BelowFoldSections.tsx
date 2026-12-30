import { lazy, memo, Suspense, useEffect } from 'react';
import type { PrefillInquiry } from './ContactSection';

const loadExperienceSection = () =>
  import('./ExperienceSection').then((m) => ({ default: m.ExperienceSection }));
const loadServicesSection = () =>
  import('./ServicesSection').then((m) => ({ default: m.ServicesSection }));
const loadContactSection = () =>
  import('./ContactSection').then((m) => ({ default: m.ContactSection }));
const loadLabPortalPrompt = () =>
  import('./LabPortalPrompt').then((m) => ({ default: m.LabPortalPrompt }));
const loadFooter = () =>
  import('./Footer').then((m) => ({ default: m.Footer }));

const LazyExperienceSection = lazy(loadExperienceSection);
const LazyServicesSection = lazy(loadServicesSection);
const LazyContactSection = lazy(loadContactSection);
const LazyLabPortalPrompt = lazy(loadLabPortalPrompt);
const LazyFooter = lazy(loadFooter);

interface BelowFoldSectionsProps {
  prefillInquiry: PrefillInquiry | null;
  onAskSkill: (skill: string) => void;
  onOpenResume: () => void;
  onInquireService: (serviceTitle: string, customMessage?: string) => void;
}

const SectionShell = ({ id, minHeight }: { id: string; minHeight: string }) => (
  <section
    id={id}
    aria-hidden="true"
    className={`section-deferred border-b border-zinc-950/[0.08] bg-[#FCFCFB] dark:border-white/[0.09] dark:bg-[#09090B] ${minHeight}`}
  />
);

/** Lazy-loads below-the-fold sections out of the critical bundle and prefetches them after first paint. */
export const BelowFoldSections = memo(function BelowFoldSections({
  prefillInquiry,
  onAskSkill,
  onOpenResume,
  onInquireService,
}: BelowFoldSectionsProps) {
  useEffect(() => {
    const preloadAll = () => {
      void loadExperienceSection();
      void loadServicesSection();
      void loadContactSection();
      void loadLabPortalPrompt();
      void loadFooter();
    };
    const hash = window.location.hash.toLowerCase();
    if (hash === '#experience' || hash === '#services' || hash === '#contact') {
      preloadAll();
      return;
    }
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof w.requestIdleCallback === 'function') {
      const id = w.requestIdleCallback(preloadAll, { timeout: 400 });
      return () => w.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(preloadAll, 120);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <>
      <Suspense fallback={<SectionShell id="experience" minHeight="min-h-[1080px]" />}>
        <LazyExperienceSection onAskSkill={onAskSkill} onOpenResume={onOpenResume} />
      </Suspense>
      <Suspense fallback={<SectionShell id="services" minHeight="min-h-[520px]" />}>
        <LazyServicesSection onInquireService={onInquireService} />
      </Suspense>
      <Suspense fallback={<SectionShell id="contact" minHeight="min-h-[540px]" />}>
        <LazyContactSection prefillInquiry={prefillInquiry} />
      </Suspense>
      <Suspense fallback={null}>
        <LazyLabPortalPrompt />
      </Suspense>
    </>
  );
});

export const LazySiteFooter = memo(function LazySiteFooter({
  inert = false,
}: {
  inert?: boolean;
}) {
  return (
    <Suspense
      fallback={
        <footer
          aria-hidden="true"
          className="section-deferred min-h-[220px] border-t border-zinc-950/[0.08] bg-[#FCFCFB] dark:border-white/[0.09] dark:bg-[#09090B]"
        />
      }
    >
      <LazyFooter inert={inert} />
    </Suspense>
  );
});
