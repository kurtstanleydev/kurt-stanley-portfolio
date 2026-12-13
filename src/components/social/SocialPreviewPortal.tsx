import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from 'react';
import { createPortal } from 'react-dom';
import { usePortfolio } from '../../context/PortfolioContext';
import { trackEvent } from '../../utils/analytics';
import {
  fetchGitHubActivity,
  getCachedGitHubActivity,
  type GitHubActivityPayload,
} from '../../utils/githubClient';
import type { ActivePreviewTarget } from './SocialPreviewGroup';
import { SocialPlatformCard } from './SocialPlatformCards';
import {
  buildSocialAccountData,
  computePreviewCoords,
  PREVIEW_GAP,
  PREVIEW_RIGHT_GAP,
  type PreviewSide,
  type SocialPlatformId,
} from './socialPreviewData';
import './socialPreview.css';

interface PanelGeometry {
  x: number;
  y: number;
  width: number;
  height: number;
  side: PreviewSide;
}

export interface SocialPreviewPortalProps {
  target: ActivePreviewTarget | null;
  placement: 'top' | 'right';
  portalWrapRef: RefObject<HTMLDivElement | null>;
  onPointerEnterPortal: () => void;
  onPointerLeavePortal: () => void;
  onCloseImmediately: () => void;
}

const CARD_FADE_MS = 160;

/**
 * Lazily loaded portal viewport that morphs one shared card surface across sibling social links
 * using native CSS transitions (zero rAF loops, zero idle CPU).
 */
export const SocialPreviewPortal = memo(function SocialPreviewPortal({
  target,
  placement,
  portalWrapRef,
  onPointerEnterPortal,
  onPointerLeavePortal,
  onCloseImmediately,
}: SocialPreviewPortalProps) {
  const { data: portfolio } = usePortfolio();
  const [renderedId, setRenderedId] = useState<SocialPlatformId | null>(target?.id ?? null);
  const [exitingId, setExitingId] = useState<SocialPlatformId | null>(null);
  const [box, setBox] = useState<PanelGeometry | null>(null);
  const [animateMorph, setAnimateMorph] = useState(false);
  const [githubActivity, setGithubActivity] = useState<GitHubActivityPayload | null>(() =>
    getCachedGitHubActivity()
  );

  const panelBoxRef = useRef<HTMLDivElement>(null);
  const wasOpenRef = useRef(false);
  const prevIdRef = useRef<SocialPlatformId | null>(null);
  const exitTimerRef = useRef<number | undefined>(undefined);
  const unmountTimerRef = useRef<number | undefined>(undefined);
  const githubRequestedRef = useRef(Boolean(getCachedGitHubActivity()));

  useEffect(() => {
    return () => {
      window.clearTimeout(exitTimerRef.current);
      window.clearTimeout(unmountTimerRef.current);
    };
  }, []);

  // Sync rendered/exiting card IDs cleanly on target change
  useEffect(() => {
    window.clearTimeout(unmountTimerRef.current);
    if (!target) {
      wasOpenRef.current = false;
      prevIdRef.current = null;
      setExitingId(null);
      unmountTimerRef.current = window.setTimeout(() => {
        setRenderedId(null);
        setBox(null);
      }, CARD_FADE_MS + 20);
      return;
    }

    const prev = prevIdRef.current;
    if (prev && prev !== target.id) {
      setExitingId(prev);
      window.clearTimeout(exitTimerRef.current);
      exitTimerRef.current = window.setTimeout(() => setExitingId(null), CARD_FADE_MS);
    }
    prevIdRef.current = target.id;
    setRenderedId(target.id);

    if (target.id === 'github') {
      const cached = getCachedGitHubActivity();
      if (cached) {
        setGithubActivity(cached);
        githubRequestedRef.current = true;
      } else if (!githubRequestedRef.current) {
        githubRequestedRef.current = true;
        void fetchGitHubActivity()
          .then((payload) => setGithubActivity(payload))
          .catch(() => {
            githubRequestedRef.current = false;
          });
      }
    }
  }, [target]);

  const measureAndPlace = useCallback(
    (activeTarget: ActivePreviewTarget, allowMorph: boolean) => {
      const panelEl = panelBoxRef.current;
      const cardEl = panelEl?.querySelector<HTMLElement>(`[data-card="${activeTarget.id}"]`);
      if (!cardEl) return;

      const width = cardEl.offsetWidth;
      const height = cardEl.offsetHeight;
      if (width <= 0 || height <= 0) return;

      const coords = computePreviewCoords(
        activeTarget.el.getBoundingClientRect(),
        width,
        height,
        placement,
        window.innerWidth,
        window.innerHeight
      );
      const x = coords.side === 'right' ? coords.x - PREVIEW_RIGHT_GAP : coords.x;
      const y = coords.side === 'bottom' ? coords.y - PREVIEW_GAP : coords.y;

      setAnimateMorph(allowMorph);
      setBox((prev) =>
        prev &&
        prev.x === x &&
        prev.y === y &&
        prev.width === width &&
        prev.height === height &&
        prev.side === coords.side
          ? prev
          : { x, y, width, height, side: coords.side }
      );
      wasOpenRef.current = true;
    },
    [placement]
  );

  useLayoutEffect(() => {
    if (!target || renderedId !== target.id) return;
    measureAndPlace(target, wasOpenRef.current);
  }, [target, renderedId, githubActivity, measureAndPlace]);

  useEffect(() => {
    if (!target) return;

    const onScroll = () => onCloseImmediately();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseImmediately();
    };
    const onResize = () => measureAndPlace(target, false);

    window.addEventListener('scroll', onScroll, { passive: true, capture: true });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll, { capture: true });
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
    };
  }, [target, onCloseImmediately, measureAndPlace]);

  const handleCtaClick = useCallback((id: SocialPlatformId) => {
    trackEvent('social_preview_click', { channel: id });
  }, []);

  const activeAccount = useMemo(
    () => (renderedId ? buildSocialAccountData(renderedId, portfolio) : null),
    [renderedId, portfolio]
  );
  const exitingAccount = useMemo(
    () =>
      exitingId && exitingId !== renderedId
        ? buildSocialAccountData(exitingId, portfolio)
        : null,
    [exitingId, renderedId, portfolio]
  );

  if (typeof document === 'undefined' || !activeAccount) {
    return null;
  }

  const visible = target !== null && box !== null;
  const side = box?.side ?? placement;
  const bridgeClass = side === 'top' ? 'pb-3' : side === 'bottom' ? 'pt-3' : 'pl-3.5';

  return createPortal(
    <div
      ref={portalWrapRef}
      onPointerEnter={onPointerEnterPortal}
      onPointerLeave={onPointerLeavePortal}
      onBlur={(e) => {
        const next = e.relatedTarget as Node | null;
        if (next && portalWrapRef.current?.contains(next)) return;
        onPointerLeavePortal();
      }}
      data-visible={visible ? 'true' : 'false'}
      data-animate={animateMorph ? 'true' : 'false'}
      style={
        box
          ? { transform: `translate3d(${box.x.toFixed(1)}px, ${box.y.toFixed(1)}px, 0)` }
          : undefined
      }
      className={`social-dock-portal fixed top-0 left-0 z-50 ${bridgeClass}`}
    >
      <div
        ref={panelBoxRef}
        role="region"
        aria-label={`${activeAccount.label} profile preview`}
        aria-hidden={!visible}
        inert={!visible}
        data-visible={visible ? 'true' : 'false'}
        data-animate={animateMorph ? 'true' : 'false'}
        style={box ? { width: `${box.width}px`, height: `${box.height}px` } : undefined}
        className="social-dock-panel relative overflow-hidden rounded-2xl border border-zinc-950/[0.1] bg-white text-zinc-950 dark:border-white/[0.12] dark:bg-[#111113] dark:text-zinc-50"
      >
        {exitingAccount && (
          <div
            key={`exit-${exitingAccount.id}`}
            aria-hidden="true"
            className="social-card-exit pointer-events-none absolute top-0 left-0"
          >
            <SocialPlatformCard
              account={exitingAccount}
              githubActivity={githubActivity}
              onCtaClick={handleCtaClick}
            />
          </div>
        )}

        <div
          key={`enter-${activeAccount.id}`}
          data-card={activeAccount.id}
          className="social-card-enter absolute top-0 left-0"
        >
          <SocialPlatformCard
            account={activeAccount}
            githubActivity={githubActivity}
            onCtaClick={handleCtaClick}
          />
        </div>
      </div>
    </div>,
    document.body
  );
});
