import {
  createContext,
  lazy,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type AnchorHTMLAttributes,
  type FocusEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import type { SocialPlatformId } from './socialPreviewData';

const loadSocialPreviewPortal = () =>
  import('./SocialPreviewPortal').then((m) => ({ default: m.SocialPreviewPortal }));
const LazySocialPreviewPortal = lazy(loadSocialPreviewPortal);

interface SocialPreviewContextValue {
  onTriggerEnter: (id: SocialPlatformId, el: HTMLElement, isPointer: boolean) => void;
  onTriggerLeave: () => void;
  onTriggerFocus: (id: SocialPlatformId, el: HTMLElement) => void;
  onTriggerBlur: (e: FocusEvent<HTMLElement>) => void;
}

const SocialPreviewContext = createContext<SocialPreviewContextValue | null>(null);

const OPEN_INTENT_MS = 75;
const CLOSE_GRACE_MS = 140;

export interface SocialPreviewGroupProps {
  placement?: 'top' | 'right';
  children: ReactNode;
}

export interface ActivePreviewTarget {
  id: SocialPlatformId;
  el: HTMLElement;
}

/**
 * Lightweight hover/focus provider for existing social links.
 * Lazily loads the preview portal chunk only on fine-pointer desktop interaction (0 bytes on mobile).
 */
export function SocialPreviewGroup({
  placement = 'top',
  children,
}: SocialPreviewGroupProps) {
  const [target, setTarget] = useState<ActivePreviewTarget | null>(null);
  const [portalMounted, setPortalMounted] = useState(false);

  const finePointerRef = useRef(false);
  const targetRef = useRef<ActivePreviewTarget | null>(null);
  const portalWrapRef = useRef<HTMLDivElement>(null);
  const openTimerRef = useRef<number | undefined>(undefined);
  const closeTimerRef = useRef<number | undefined>(undefined);

  const clearTimers = useCallback(() => {
    window.clearTimeout(openTimerRef.current);
    window.clearTimeout(closeTimerRef.current);
    openTimerRef.current = undefined;
    closeTimerRef.current = undefined;
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const sync = () => {
      finePointerRef.current = mq.matches;
    };
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const setActiveTarget = useCallback((next: ActivePreviewTarget | null) => {
    targetRef.current = next;
    setTarget(next);
  }, []);

  const closeImmediately = useCallback(() => {
    clearTimers();
    setActiveTarget(null);
  }, [clearTimers, setActiveTarget]);

  const scheduleClose = useCallback(() => {
    clearTimers();
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = undefined;
      setActiveTarget(null);
    }, CLOSE_GRACE_MS);
  }, [clearTimers, setActiveTarget]);

  const onTriggerEnter = useCallback(
    (id: SocialPlatformId, el: HTMLElement, isPointer: boolean) => {
      if (isPointer && !finePointerRef.current) return;
      clearTimers();
      setPortalMounted(true);
      if (targetRef.current !== null) {
        setActiveTarget({ id, el });
        return;
      }
      void loadSocialPreviewPortal();
      openTimerRef.current = window.setTimeout(() => {
        openTimerRef.current = undefined;
        setActiveTarget({ id, el });
      }, OPEN_INTENT_MS);
    },
    [clearTimers, setActiveTarget]
  );

  const onTriggerFocus = useCallback(
    (id: SocialPlatformId, el: HTMLElement) => {
      if (!finePointerRef.current) return;
      clearTimers();
      setPortalMounted(true);
      setActiveTarget({ id, el });
    },
    [clearTimers, setActiveTarget]
  );

  const onTriggerBlur = useCallback(
    (e: FocusEvent<HTMLElement>) => {
      const next = e.relatedTarget as Node | null;
      if (next && portalWrapRef.current?.contains(next)) return;
      scheduleClose();
    },
    [scheduleClose]
  );

  // Stable context object: hovering one icon never re-renders sibling links
  const contextValue = useMemo<SocialPreviewContextValue>(
    () => ({
      onTriggerEnter,
      onTriggerLeave: scheduleClose,
      onTriggerFocus,
      onTriggerBlur,
    }),
    [onTriggerEnter, scheduleClose, onTriggerFocus, onTriggerBlur]
  );

  return (
    <SocialPreviewContext.Provider value={contextValue}>
      {children}

      {portalMounted && (
        <Suspense fallback={null}>
          <LazySocialPreviewPortal
            target={target}
            placement={placement}
            portalWrapRef={portalWrapRef}
            onPointerEnterPortal={clearTimers}
            onPointerLeavePortal={scheduleClose}
            onCloseImmediately={closeImmediately}
          />
        </Suspense>
      )}
    </SocialPreviewContext.Provider>
  );
}

export interface SocialPreviewLinkProps
  extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'id'> {
  platformId: SocialPlatformId;
}

export function SocialPreviewLink({
  platformId,
  onPointerEnter,
  onPointerLeave,
  onFocus,
  onBlur,
  ...rest
}: SocialPreviewLinkProps) {
  const ctx = useContext(SocialPreviewContext);

  return (
    <a
      {...rest}
      onPointerEnter={(e: PointerEvent<HTMLAnchorElement>) => {
        if (e.pointerType === 'mouse') {
          ctx?.onTriggerEnter(platformId, e.currentTarget, true);
        }
        onPointerEnter?.(e);
      }}
      onPointerLeave={(e: PointerEvent<HTMLAnchorElement>) => {
        if (e.pointerType === 'mouse') {
          ctx?.onTriggerLeave();
        }
        onPointerLeave?.(e);
      }}
      onFocus={(e: FocusEvent<HTMLAnchorElement>) => {
        ctx?.onTriggerFocus(platformId, e.currentTarget);
        onFocus?.(e);
      }}
      onBlur={(e: FocusEvent<HTMLAnchorElement>) => {
        ctx?.onTriggerBlur(e);
        onBlur?.(e);
      }}
    />
  );
}
