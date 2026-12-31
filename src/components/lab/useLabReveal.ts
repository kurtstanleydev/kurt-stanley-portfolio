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
        rootMargin: '0px 0px -4% 0px',
        threshold: 0,
      }
    );

    nodes.forEach((n) => observer.observe(n));
    return () => observer.disconnect();
  }, [scrollRef, enabled]);
}

/**
 * Tracks the currently visible [data-lab-chapter] section inside the Lab scroll
 * container to drive the architectural top rail and mobile dock indicators.
 */
export function useLabChapterSpy<T extends string>(
  scrollRef: RefObject<HTMLDivElement | null>,
  enabled: boolean,
  onChange: (chapter: T) => void
) {
  useEffect(() => {
    const root = scrollRef.current;
    if (!enabled || !root || typeof IntersectionObserver === 'undefined') return;

    const chapters = Array.from(root.querySelectorAll<HTMLElement>('[data-lab-chapter]'));
    if (chapters.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        let bestId: T | null = null;
        let bestRatio = 0;
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= bestRatio) {
            bestRatio = entry.intersectionRatio;
            const id = entry.target.getAttribute('data-lab-chapter') as T | null;
            if (id) bestId = id;
          }
        }
        if (bestId) onChange(bestId);
      },
      {
        root,
        rootMargin: '-28% 0px -48% 0px',
        threshold: [0.05, 0.2, 0.5],
      }
    );

    chapters.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [scrollRef, enabled, onChange]);
}
