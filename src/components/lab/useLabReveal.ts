import { useEffect, type RefObject } from 'react';

/**
 * Observes [data-lab-reveal] and [data-lab-hairline] elements inside the Lab scroll
 * container, marking them revealed once they enter the viewport.
 */
export function useLabReveal(
  scrollRef: RefObject<HTMLDivElement | null>,
  enabled: boolean
) {
  useEffect(() => {
    const root = scrollRef.current;
    if (!enabled || !root) return;

    const nodes = Array.from(
      root.querySelectorAll<HTMLElement>('[data-lab-reveal], [data-lab-hairline]')
    );
    if (nodes.length === 0) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
      nodes.forEach((n) => n.classList.add('is-revealed'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            observer.unobserve(entry.target);
          }
        }
      },
      {
        root,
        rootMargin: '0px 0px -8% 0px',
        threshold: 0.08,
      }
    );

    nodes.forEach((n) => observer.observe(n));
    return () => observer.disconnect();
  }, [scrollRef, enabled]);
}
