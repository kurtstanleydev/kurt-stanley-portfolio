import {
  Suspense, lazy, memo, useCallback, useEffect,
  useLayoutEffect, useMemo, useRef, useState,
  type SyntheticEvent,
} from 'react';
import { usePortfolio } from './context/PortfolioContext';
import type { ProjectItem } from './data/portfolio';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { ProjectsSection } from './components/ProjectsSection';
import { BelowFoldSections, LazySiteFooter } from './components/BelowFoldSections';
import type { PrefillInquiry } from './components/ContactSection';
import { ChatLauncherButton } from './components/chat/ChatLauncherButton';
import { ToastViewport } from './components/ToastViewport';
import { CinematicIntro } from './components/intro/CinematicIntro';
import { shouldPlayCinematicIntro } from './components/intro/introSession';
import {
  clearProjectQueryParam, getInitialProjectId, isKurtAccessPath, mapServiceToInquiryType,
} from './utils/appRouting';
import { scrollToContactMessage } from './utils/scrollToSection';
import { useColorSchemeSync } from './utils/theme';
import { toast } from './utils/toast';
import { trackEvent } from './utils/analytics';

const loadProjectDrawer = () => import('./components/ProjectDrawer').then((m) => ({ default: m.ProjectDrawer }));
const loadCommandPalette = () => import('./components/CommandPalette').then((m) => ({ default: m.CommandPalette }));
const loadPortfolioChatbot = () => import('./components/PortfolioChatbot').then((m) => ({ default: m.PortfolioChatbot }));
const loadResumeModal = () => import('./components/ResumeModal').then((m) => ({ default: m.ResumeModal }));

const LazyProjectDrawer = lazy(loadProjectDrawer);
const LazyCommandPalette = lazy(loadCommandPalette);
const LazyPortfolioChatbot = lazy(loadPortfolioChatbot);
const LazyResumeModal = lazy(loadResumeModal);

const MemoNavbar = memo(Navbar);
const MemoHero = memo(Hero);
const MemoProjectsSection = memo(ProjectsSection);

const AdminGate = import.meta.env.DEV
  ? lazy(() => import('./components/admin/AdminGate').then((m) => ({ default: m.AdminGate })))
  : null;
const AdminEditor = import.meta.env.DEV
  ? lazy(() => import('./components/admin/AdminEditor').then((m) => ({ default: m.AdminEditor })))
  : null;
const DevUnlockBar = import.meta.env.DEV
  ? lazy(() => import('./components/DevUnlockBar').then((m) => ({ default: m.DevUnlockBar })))
  : null;
const ProdInquiriesPortal = !import.meta.env.DEV
  ? lazy(() => import('./components/admin/ProdInquiriesPortal').then((m) => ({ default: m.ProdInquiriesPortal })))
  : null;

export default function App() {
  useColorSchemeSync();
  const { data } = usePortfolio();
  const [pathname, setPathname] = useState(() => window.location.pathname);
  const [showIntro, setShowIntro] = useState(shouldPlayCinematicIntro);
  const [unlocked, setUnlocked] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(getInitialProjectId);
  const [selectedProjectTab, setSelectedProjectTab] = useState<'preview' | 'architecture' | 'walkthrough' | undefined>(undefined);
  const [selectedProjectTabNonce, setSelectedProjectTabNonce] = useState(0);
  const [activeProjectList, setActiveProjectList] = useState<ProjectItem[] | null>(null);
  const selectedProjectIdRef = useRef<string | null>(selectedProjectId);
  const pushedDrawerRef = useRef(false);
  const pendingContactScrollRef = useRef(false);
  const skipDrawerFocusRestoreRef = useRef(false);
  const [prefillInquiry, setPrefillInquiry] = useState<PrefillInquiry | null>(null);
  const [commandOpen, setCommandOpen] = useState(false);
  const commandOpenRef = useRef(commandOpen);
  useLayoutEffect(() => {
    commandOpenRef.current = commandOpen;
  }, [commandOpen]);
  const [hasOpenedCommand, setHasOpenedCommand] = useState(false);
  const [hasOpenedDrawer, setHasOpenedDrawer] = useState(() => Boolean(selectedProjectId));
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [resumeOpen, setResumeOpen] = useState(false);
  const [hasOpenedResume, setHasOpenedResume] = useState(false);
  const [chatMounted, setChatMounted] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const chatTriggerRef = useRef<HTMLButtonElement>(null);
  const chatPromptNonceRef = useRef(0);
  const [chatPrompt, setChatPrompt] = useState<{ text: string; nonce: number } | null>(null);

  const firstName = useMemo(
    () => data.profile.name.trim().split(/\s+/)[0] || data.profile.name,
    [data.profile.name]
  );

  const selectedProject = useMemo<ProjectItem | null>(() => {
    if (!selectedProjectId) return null;
    return data.projects.find((p) => p.id === selectedProjectId) ?? null;
  }, [data.projects, selectedProjectId]);

  const activeProjects = useMemo(
    () => activeProjectList ?? data.projects,
    [activeProjectList, data.projects]
  );

  useEffect(() => {
    if (selectedProject) {
      setHasOpenedDrawer(true);
    }
  }, [selectedProject]);

  const prefetchedRef = useRef({ drawer: false, palette: false, resume: false });

  const prefetchProjectDrawer = useCallback(() => {
    if (prefetchedRef.current.drawer) return;
    prefetchedRef.current.drawer = true;
    void loadProjectDrawer();
  }, []);

  const handlePrefetchIntent = useCallback((e: SyntheticEvent<HTMLDivElement>) => {
    const p = prefetchedRef.current;
    if (p.drawer && p.palette && p.resume) return;
    const target = e.target instanceof Element ? e.target : null;
    if (!target) return;
    if (!p.palette && target.closest('[aria-label="Open command menu"]')) {
      p.palette = true;
      void loadCommandPalette();
      return;
    }
    if (!p.resume && target.closest('[aria-label="Preview or download Resume PDF"]')) {
      p.resume = true;
      void loadResumeModal();
      return;
    }
    if (!p.drawer && target.closest('[aria-label$="case study"]')) {
      p.drawer = true;
      void loadProjectDrawer();
    }
  }, []);

  const syncUnlockState = useCallback(() => {
    if (!import.meta.env.DEV) return;
    void import('./utils/auth').then(({ isSessionUnlocked }) => setUnlocked(isSessionUnlocked()));
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    syncUnlockState();
    const onPopState = () => {
      setMobileMenuOpen(false);
      setPathname(window.location.pathname);
      const state = window.history.state as { projectDrawer?: boolean } | null;
      pushedDrawerRef.current = Boolean(state?.projectDrawer);
      const nextProjectId = getInitialProjectId();
      selectedProjectIdRef.current = nextProjectId;
      setSelectedProjectId(nextProjectId);
      if (nextProjectId === null) setActiveProjectList(null);
      if (pendingContactScrollRef.current) {
        pendingContactScrollRef.current = false;
        window.requestAnimationFrame(() => scrollToContactMessage());
      }
      syncUnlockState();
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [syncUnlockState]);

  const navigate = useCallback((to: string) => {
    setMobileMenuOpen(false);
    if (window.location.pathname !== to) {
      window.history.pushState({}, '', to);
      setPathname(to);
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const handleSelectProject = useCallback(
    (
      project: ProjectItem,
      visibleList?: ProjectItem[],
      initialTab?: 'preview' | 'architecture' | 'walkthrough'
    ) => {
      const wasClosed = !data.projects.some(
        (p) => p.id === selectedProjectIdRef.current
      );
      setSelectedProjectTab(initialTab);
      if (initialTab) setSelectedProjectTabNonce((n) => n + 1);
      if (visibleList !== undefined) {
        setActiveProjectList(visibleList);
      } else if (wasClosed) {
        setActiveProjectList(null);
      }
      setHasOpenedDrawer(true);
      trackEvent('project_opened', { project: project.id });
      selectedProjectIdRef.current = project.id;
      setSelectedProjectId(project.id);
      const url = new URL(window.location.href);
      url.searchParams.set('project', project.id);
      const nextUrl = `${url.pathname}${url.search}${url.hash}`;
      if (wasClosed) {
        window.history.pushState({ projectDrawer: true }, '', nextUrl);
        pushedDrawerRef.current = true;
      } else {
        window.history.replaceState(window.history.state, '', nextUrl);
      }
    },
    [data.projects]
  );

  const handleSelectProjectFromChat = useCallback(
    (project: ProjectItem, initialTab?: 'preview' | 'architecture' | 'walkthrough') => {
      handleSelectProject(project, undefined, initialTab ?? 'preview');
    },
    [handleSelectProject]
  );

  const handleCloseProject = useCallback(() => {
    if (selectedProjectIdRef.current === null) return;
    selectedProjectIdRef.current = null;
    setSelectedProjectId(null);
    setActiveProjectList(null);
    if (pushedDrawerRef.current) {
      pushedDrawerRef.current = false;
      window.history.back();
      return;
    }
    clearProjectQueryParam();
  }, []);

  const handleOpenCommandMenu = useCallback(() => {
    setMobileMenuOpen(false);
    setHasOpenedCommand(true);
    commandOpenRef.current = true;
    setCommandOpen(true);
  }, []);

  const handleCloseCommandMenu = useCallback(() => {
    commandOpenRef.current = false;
    setCommandOpen(false);
  }, []);

  const handleSelectProjectFromPalette = useCallback(
    (project: ProjectItem) => {
      commandOpenRef.current = false;
      setCommandOpen(false);
      handleSelectProject(project);
    },
    [handleSelectProject]
  );

  const prefetchChatbot = useCallback(() => {
    void loadPortfolioChatbot();
  }, []);

  const handleToggleChat = useCallback(() => {
    setChatMounted(true);
    setChatOpen((prev) => !prev);
  }, []);

  const handleOpenChat = useCallback(() => {
    setChatMounted(true);
    setChatOpen(true);
  }, []);

  useEffect(() => { if (chatOpen) trackEvent('chatbot_opened'); }, [chatOpen]);

  const handleOpenResume = useCallback(() => {
    setMobileMenuOpen(false);
    setHasOpenedResume(true);
    setResumeOpen(true);
    trackEvent('resume_opened');
  }, []);

  const handleCloseResume = useCallback(() => {
    setResumeOpen(false);
  }, []);

  const handleAskSkill = useCallback(
    (skill: string) => {
      setChatMounted(true);
      setChatOpen(true);
      setChatPrompt({
        text: `Tell me about ${firstName}'s experience with ${skill}`,
        nonce: ++chatPromptNonceRef.current,
      });
    },
    [firstName]
  );

  useEffect(() => {
    if (import.meta.env.DEV && isKurtAccessPath(pathname)) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey || e.key.toLowerCase() !== 'k') {
        return;
      }
      if (!commandOpenRef.current) {
        const target = e.target as HTMLElement | null;
        if (
          target &&
          (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' ||
            target.tagName === 'SELECT' || target.isContentEditable)
        ) {
          return;
        }
      }
      e.preventDefault();
      const nextOpen = !commandOpenRef.current;
      if (nextOpen) {
        setMobileMenuOpen(false);
        setHasOpenedCommand(true);
        if (selectedProjectIdRef.current !== null) handleCloseProject();
      }
      commandOpenRef.current = nextOpen;
      setCommandOpen(nextOpen);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pathname, handleCloseProject]);

  const handleInquireProject = useCallback((project: ProjectItem) => {
    skipDrawerFocusRestoreRef.current = true;
    selectedProjectIdRef.current = null;
    setSelectedProjectId(null);
    setActiveProjectList(null);
    setPrefillInquiry({
      type: 'Role or Project Inquiry',
      serviceTitle: `Project or role similar to ${project.title}`,
      nonce: Date.now(),
    });
    toast.info('Draft prefilled in Contact form', { id: 'inquiry-prefill' });
    if (pushedDrawerRef.current) {
      pushedDrawerRef.current = false;
      pendingContactScrollRef.current = true;
      window.history.back();
      return;
    }
    clearProjectQueryParam();
    scrollToContactMessage();
  }, []);

  const handleInquireService = useCallback((serviceTitle: string, customMessage?: string) => {
    setPrefillInquiry({
      type: mapServiceToInquiryType(serviceTitle),
      serviceTitle,
      customMessage,
      nonce: Date.now(),
    });
    toast.info('Draft prefilled in Contact form', { id: 'inquiry-prefill' });
    scrollToContactMessage();
  }, []);

  const handleLock = useCallback(() => {
    if (!import.meta.env.DEV) return;
    void import('./utils/auth').then(({ clearUnlockedHash }) => {
      clearUnlockedHash();
      setUnlocked(false);
    });
  }, []);

  if (isKurtAccessPath(pathname)) {
    const fallback = (
      <div className="flex min-h-screen items-center justify-center bg-[#FCFCFB] font-mono text-xs text-zinc-600 dark:bg-[#09090B] dark:text-zinc-400">
        {import.meta.env.DEV ? 'Loading editor...' : 'Loading inbox...'}
      </div>
    );
    if (import.meta.env.DEV && AdminGate && AdminEditor) {
      return (
        <Suspense fallback={fallback}>
          {!unlocked ? (
            <AdminGate onUnlock={() => setUnlocked(true)} onBackHome={() => navigate('/')} />
          ) : (
            <AdminEditor onLock={() => setUnlocked(false)} onViewSite={() => navigate('/')} />
          )}
        </Suspense>
      );
    }
    if (!import.meta.env.DEV && ProdInquiriesPortal) {
      return (
        <Suspense fallback={fallback}>
          <ProdInquiriesPortal onBackHome={() => navigate('/')} />
        </Suspense>
      );
    }
  }

  return (
    <div
      onPointerOverCapture={handlePrefetchIntent}
      onFocusCapture={handlePrefetchIntent}
      className="min-h-screen bg-[#FCFCFB] text-zinc-950 antialiased dark:bg-[#09090B] dark:text-zinc-50"
    >
      <a
        href="#main-content"
        tabIndex={mobileMenuOpen ? -1 : undefined}
        aria-hidden={mobileMenuOpen || undefined}
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:border focus:border-zinc-950 focus:bg-white focus:px-4 focus:py-2 focus:text-xs focus:font-medium focus:text-zinc-950 dark:focus:border-zinc-100 dark:focus:bg-[#111113] dark:focus:text-zinc-50"
      >
        Skip to main content
      </a>

      <MemoNavbar
        onOpenCommandMenu={handleOpenCommandMenu}
        mobileOpen={mobileMenuOpen}
        onMobileOpenChange={setMobileMenuOpen}
        onOpenResume={handleOpenResume}
      />

      <main id="main-content" inert={mobileMenuOpen}>
        <MemoHero onSelectProject={handleSelectProject} />
        <MemoProjectsSection onSelectProject={handleSelectProject} onPrefetchProjectDrawer={prefetchProjectDrawer} />
        <BelowFoldSections
          prefillInquiry={prefillInquiry}
          onAskSkill={handleAskSkill}
          onOpenResume={handleOpenResume}
          onInquireService={handleInquireService}
        />
      </main>

      <LazySiteFooter inert={mobileMenuOpen} />

      {(selectedProject !== null || hasOpenedDrawer) && (
        <Suspense fallback={null}>
          <LazyProjectDrawer
            project={selectedProject}
            projects={activeProjects}
            initialTab={selectedProjectTab}
            initialTabNonce={selectedProjectTabNonce}
            onClose={handleCloseProject}
            onSelectProject={handleSelectProject}
            onInquireProject={handleInquireProject}
            skipFocusRestoreRef={skipDrawerFocusRestoreRef}
          />
        </Suspense>
      )}

      {(commandOpen || hasOpenedCommand) && (
        <Suspense fallback={null}>
          <LazyCommandPalette
            open={commandOpen}
            onClose={handleCloseCommandMenu}
            onSelectProject={handleSelectProjectFromPalette}
            onOpenChat={handleOpenChat}
            onOpenResume={handleOpenResume}
          />
        </Suspense>
      )}

      {(resumeOpen || hasOpenedResume) && (
        <Suspense fallback={null}>
          <LazyResumeModal
            open={resumeOpen}
            resumeUrl={data.profile.resumeUrl}
            resumeFileName={data.profile.resumeFileName}
            name={data.profile.name}
            onClose={handleCloseResume}
          />
        </Suspense>
      )}

      <ChatLauncherButton
        open={chatOpen}
        firstName={firstName}
        onToggle={handleToggleChat}
        onPrefetch={prefetchChatbot}
        offsetBottom={Boolean(import.meta.env.DEV && unlocked)}
        buttonRef={chatTriggerRef}
        inert={mobileMenuOpen}
      />

      {chatMounted && (
        <div inert={mobileMenuOpen}>
          <Suspense fallback={null}>
            <LazyPortfolioChatbot
              open={chatOpen}
              onOpenChange={setChatOpen}
              externalPrompt={chatPrompt}
              onSelectProject={handleSelectProjectFromChat}
              onInquireService={handleInquireService}
              onOpenResume={handleOpenResume}
              offsetBottom={Boolean(import.meta.env.DEV && unlocked)}
              triggerRef={chatTriggerRef}
            />
          </Suspense>
        </div>
      )}

      {import.meta.env.DEV && unlocked && DevUnlockBar && (
        <Suspense fallback={null}>
          <DevUnlockBar onEdit={() => navigate('/kurtaccess')} onLock={handleLock} />
        </Suspense>
      )}
      <ToastViewport />
      {showIntro && (
        <CinematicIntro name={data.profile.name} role={data.profile.role} location={data.profile.location} focusSummary={data.profile.focusSummary} projects={data.projects} onComplete={() => setShowIntro(false)} />
      )}
    </div>
  );
}
