import { lazy, Suspense } from 'react';
import { ToastViewport } from './ToastViewport';

const LazyWrappedExperience = lazy(() =>
  import('./wrapped/WrappedExperience').then((m) => ({ default: m.WrappedExperience }))
);

const AdminGate = import.meta.env.DEV
  ? lazy(() => import('./admin/AdminGate').then((m) => ({ default: m.AdminGate })))
  : null;
const AdminEditor = import.meta.env.DEV
  ? lazy(() => import('./admin/AdminEditor').then((m) => ({ default: m.AdminEditor })))
  : null;
const ProdInquiriesPortal = !import.meta.env.DEV
  ? lazy(() =>
      import('./admin/ProdInquiriesPortal').then((m) => ({ default: m.ProdInquiriesPortal }))
    )
  : null;

export function Wrapped2026RouteView({ onClose }: { onClose: () => void }) {
  return (
    <>
      <Suspense
        fallback={
          <div className="flex min-h-screen items-center justify-center bg-[#070709] font-mono text-[11px] uppercase tracking-[0.18em] text-[#F5F2EB]/60">
            2026
          </div>
        }
      >
        <LazyWrappedExperience onClose={onClose} />
      </Suspense>
      <ToastViewport />
    </>
  );
}

export function KurtAccessRouteView({
  unlocked,
  onUnlock,
  onLock,
  onBackHome,
}: {
  unlocked: boolean;
  onUnlock: () => void;
  onLock: () => void;
  onBackHome: () => void;
}) {
  const fallback = (
    <div className="flex min-h-screen items-center justify-center bg-[#FCFCFB] font-mono text-xs text-zinc-600 dark:bg-[#09090B] dark:text-zinc-400">
      {import.meta.env.DEV ? 'Loading editor...' : 'Loading inbox...'}
    </div>
  );

  if (import.meta.env.DEV && AdminGate && AdminEditor) {
    return (
      <Suspense fallback={fallback}>
        {!unlocked ? (
          <AdminGate onUnlock={onUnlock} onBackHome={onBackHome} />
        ) : (
          <AdminEditor onLock={onLock} onViewSite={onBackHome} />
        )}
      </Suspense>
    );
  }

  if (!import.meta.env.DEV && ProdInquiriesPortal) {
    return (
      <Suspense fallback={fallback}>
        <ProdInquiriesPortal onBackHome={onBackHome} />
      </Suspense>
    );
  }

  return null;
}
