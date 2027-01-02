import { useEffect, useRef, type RefObject } from 'react';

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/+-_';

function allowsMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export interface KineticRollTextProps {
  text: string;
  className?: string;
}

/**
 * Dual-line stacked rolling label (Lusion / Basement hover signature).
 * Pure CSS GPU transform triggered by parent `.group:hover` or `.kinetic-roll:hover`.
 */
export function KineticRollText({ text, className = '' }: KineticRollTextProps) {
  return (
    <span className={`kinetic-roll-wrap ${className}`}>
      <span className="kinetic-roll-a">{text}</span>
      <span className="kinetic-roll-b" aria-hidden="true">
        {text}
      </span>
    </span>
  );
}

export interface DecodeMonoTextProps {
  text?: string;
  className?: string;
  active?: boolean;
}

/**
 * Subtle 180ms mono glyph-decode on hover or active toggle (0 React re-renders).
 */
export function DecodeMonoText({ text = '', className = '', active }: DecodeMonoTextProps) {
  const spanRef = useRef<HTMLSpanElement>(null);
  const rafRef = useRef(0);
  const prevActiveRef = useRef(active);

  const runDecode = () => {
    const el = spanRef.current;
    if (!el || !allowsMotion()) return;
    if (rafRef.current) window.cancelAnimationFrame(rafRef.current);

    const start = performance.now();
    const duration = 220;
    const len = text.length;

    const step = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      if (p >= 1) {
        el.textContent = text;
        rafRef.current = 0;
        return;
      }
      const locked = Math.floor(p * len);
      let out = '';
      for (let i = 0; i < len; i += 1) {
        const ch = text[i];
        if (i < locked || ch === ' ' || ch === '·' || ch === '/' || ch === '-') {
          out += ch;
        } else {
          out += GLYPHS[(i * 7 + Math.floor(now * 0.06)) % GLYPHS.length];
        }
      }
      el.textContent = out;
      rafRef.current = window.requestAnimationFrame(step);
    };

    rafRef.current = window.requestAnimationFrame(step);
  };

  useEffect(() => {
    if (active && !prevActiveRef.current) {
      runDecode();
    }
    prevActiveRef.current = active;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, text]);

  useEffect(() => {
    return () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <span ref={spanRef} onMouseEnter={runDecode} className={className}>
      {text}
    </span>
  );
}

/**
 * Dennis Snellenberg direction-aware top/bottom hover curtain helper.
 * Detects entry/exit edge and sets data attributes directly on the row element.
 */
export function setCurtainEdge(
  el: HTMLElement,
  clientY: number,
  open: boolean
): void {
  const rect = el.getBoundingClientRect();
  const edge = clientY - rect.top < rect.height * 0.5 ? 'top' : 'bottom';
  if (open) {
    el.dataset.curtainFrom = edge;
    el.dataset.curtainOpen = 'true';
  } else {
    el.dataset.curtainTo = edge;
    el.dataset.curtainOpen = 'false';
  }
}

/**
 * Imperative 3D spring micro-tilt + specular glare updater for desktop showcase cards.
 */
export function updateCardTilt(
  el: HTMLElement,
  clientX: number,
  clientY: number,
  maxDeg = 3.4
): void {
  if (!allowsMotion()) return;
  const rect = el.getBoundingClientRect();
  if (rect.width < 1 || rect.height < 1) return;
  const x = clientX - rect.left;
  const y = clientY - rect.top;
  const nx = (x / rect.width) * 2 - 1;
  const ny = (y / rect.height) * 2 - 1;
  el.style.setProperty('--mx', `${x.toFixed(1)}px`);
  el.style.setProperty('--my', `${y.toFixed(1)}px`);
  el.style.setProperty('--rx', `${(-ny * maxDeg).toFixed(2)}deg`);
  el.style.setProperty('--ry', `${(nx * maxDeg).toFixed(2)}deg`);
}

export function resetCardTilt(el: HTMLElement): void {
  el.style.setProperty('--rx', '0deg');
  el.style.setProperty('--ry', '0deg');
}

/**
 * Once-only choreographed scroll reveal observer for Edition v3's custom scroll container.
 */
export function useV3ScrollReveal(
  scrollRootRef: RefObject<HTMLElement | null>,
  depsKey = ''
): void {
  useEffect(() => {
    const root = scrollRootRef.current;
    if (!root) return;
    const targets = Array.from(
      root.querySelectorAll<HTMLElement>('[data-v3-reveal], [data-v3-hairline]')
    );
    if (targets.length === 0) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || typeof IntersectionObserver === 'undefined') {
      targets.forEach((el) => el.classList.add('is-revealed'));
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
      { root, rootMargin: '0px 0px -8% 0px', threshold: 0.04 }
    );

    const observeAll = () => {
      const nodes = root.querySelectorAll<HTMLElement>('[data-v3-reveal], [data-v3-hairline]');
      nodes.forEach((el) => {
        if (!el.classList.contains('is-revealed')) observer.observe(el);
      });
    };

    observeAll();
    const mo =
      typeof MutationObserver !== 'undefined' ? new MutationObserver(observeAll) : null;
    mo?.observe(root, { childList: true, subtree: true });

    return () => {
      mo?.disconnect();
      observer.disconnect();
    };
  }, [scrollRootRef, depsKey]);
}
