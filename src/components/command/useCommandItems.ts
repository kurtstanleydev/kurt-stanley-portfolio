import { useMemo, type ComponentType } from 'react';
import {
  ArrowDownToLine,
  BarChart3,
  Copy,
  FolderKanban,
  Github,
  Hash,
  Linkedin,
  MessageSquare,
  Monitor,
  Moon,
  Sun,
} from 'lucide-react';
import type { PortfolioData, ProjectItem } from '../../data/portfolio';
import { copyTextToClipboard } from '../../utils/clipboard';
import { useColorScheme } from '../../utils/theme';
import { toast } from '../../utils/toast';
import { isExternalHttpUrl, safeHref } from '../../utils/url';

export type CommandGroup = 'Sections' | 'Case Studies' | 'Quick Actions';
export type CopyState = 'idle' | 'copied' | 'error';

export interface CommandItem {
  id: string;
  group: CommandGroup;
  label: string;
  subtitle?: string;
  keywords: string;
  icon: ComponentType<{ className?: string }>;
  imageUrl?: string;
  projectIndex?: string;
  isExternal?: boolean;
  isCopyEmail?: boolean;
  run: () => void;
}

export const GROUP_ORDER: CommandGroup[] = [
  'Sections',
  'Case Studies',
  'Quick Actions',
];

const SECTION_COMMANDS: Array<{
  id: string;
  label: string;
  subtitle: string;
  keywords: string;
}> = [
  {
    id: 'work',
    label: 'Work',
    subtitle: '#work',
    keywords: 'work projects portfolio case studies selected',
  },
  {
    id: 'experience',
    label: 'Experience',
    subtitle: '#experience',
    keywords: 'experience resume career education skills stack github contributions activity',
  },
  {
    id: 'services',
    label: 'Services',
    subtitle: '#services',
    keywords: 'services capabilities freelance full-time junior',
  },
  {
    id: 'contact',
    label: 'Contact',
    subtitle: '#contact',
    keywords: 'contact email hire message inquiry',
  },
];

interface UseCommandItemsOptions {
  portfolio: PortfolioData;
  closeDialog: (skipFocusRestore?: boolean) => void;
  restoreTriggerFocus: () => void;
  onSelectProject: (project: ProjectItem) => void;
  onOpenChat?: () => void;
  onOpenResume?: () => void;
  onOpenWrapped?: () => void;
  openGenRef: { current: number };
  copyTimerRef: { current: number | undefined };
  clearCopyTimer: () => void;
  setCopyState: (state: CopyState) => void;
}

export function useCommandItems({
  portfolio,
  closeDialog,
  restoreTriggerFocus,
  onSelectProject,
  onOpenChat,
  onOpenResume,
  onOpenWrapped,
  openGenRef,
  copyTimerRef,
  clearCopyTimer,
  setCopyState,
}: UseCommandItemsOptions): CommandItem[] {
  const { override, system, resolved, toggle, setPreference } = useColorScheme();

  return useMemo<CommandItem[]>(() => {
    const items: CommandItem[] = [];
    const allSkillsKeywords = portfolio.skills
      .flatMap((group) => [group.category, ...group.items])
      .join(' ');

    for (const section of SECTION_COMMANDS) {
      items.push({
        id: `section-${section.id}`,
        group: 'Sections',
        label: section.label,
        subtitle: section.subtitle,
        keywords:
          section.id === 'experience'
            ? `${section.keywords} ${allSkillsKeywords}`
            : section.keywords,
        icon: Hash,
        run: () => {
          closeDialog(true);
          const reducedMotion = window.matchMedia(
            '(prefers-reduced-motion: reduce)'
          ).matches;
          const target = document.getElementById(section.id);
          if (target) {
            target.scrollIntoView({
              behavior: reducedMotion ? 'auto' : 'smooth',
            });
            window.requestAnimationFrame(() => {
              if (!target.hasAttribute('tabindex')) {
                target.setAttribute('tabindex', '-1');
              }
              target.focus({ preventScroll: true });
            });
          }
        },
      });
    }

    for (const project of portfolio.projects) {
      const shortTitle =
        project.title.split(/\s+[—–]\s+/)[0]?.trim() || project.title;

      items.push({
        id: `project-${project.id}`,
        group: 'Case Studies',
        label: shortTitle,
        subtitle: `${project.category} · ${project.year}`,
        keywords: `${project.title} ${project.category} ${project.year} ${project.summary} ${project.stack.join(' ')}`,
        icon: FolderKanban,
        imageUrl: project.imageUrl,
        projectIndex: project.index,
        run: () => {
          closeDialog(true);
          restoreTriggerFocus();
          onSelectProject(project);
        },
      });
    }

    if (onOpenWrapped) {
      items.push({
        id: 'action-open-wrapped-2026',
        group: 'Quick Actions',
        label: '2026 Wrapped',
        subtitle: '/2026 · Year in review',
        keywords: '2026 wrapped year review recap stats summary story spotify github',
        icon: BarChart3,
        run: () => {
          closeDialog(true);
          onOpenWrapped();
        },
      });
    }

    if (onOpenChat) {
      items.push({
        id: 'action-open-chat',
        group: 'Quick Actions',
        label: 'Ask Portfolio Assistant',
        subtitle: 'AI assistant',
        keywords: 'chat assistant ask bot question help',
        icon: MessageSquare,
        run: () => {
          closeDialog(true);
          onOpenChat();
        },
      });
    }

    items.push({
      id: 'action-toggle-theme',
      group: 'Quick Actions',
      label: resolved === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode',
      subtitle:
        override === 'system'
          ? `Following system (${system})`
          : resolved === 'dark'
            ? 'Dark (default)'
            : 'Light',
      keywords: 'theme dark mode light appearance color scheme toggle',
      icon: resolved === 'dark' ? Sun : Moon,
      run: () => {
        closeDialog(false);
        toggle();
      },
    });

    if (override !== 'system') {
      items.push({
        id: 'action-system-theme',
        group: 'Quick Actions',
        label: 'Use System Theme',
        subtitle: `Currently ${system}`,
        keywords: 'system default auto theme color scheme reset',
        icon: Monitor,
        run: () => {
          closeDialog(false);
          setPreference('system');
        },
      });
    }

    items.push({
      id: 'action-copy-email',
      group: 'Quick Actions',
      label: 'Copy Email',
      subtitle: portfolio.contact.email,
      keywords: `copy email address mail ${portfolio.contact.email}`,
      icon: Copy,
      isCopyEmail: true,
      run: () => {
        const gen = openGenRef.current;
        void (async () => {
          const ok = await copyTextToClipboard(portfolio.contact.email);
          if (gen !== openGenRef.current) return;
          clearCopyTimer();
          if (ok) {
            setCopyState('copied');
            toast.success('Email copied to clipboard', {
              id: 'copy-email',
              description: portfolio.contact.email,
            });
            copyTimerRef.current = window.setTimeout(() => {
              if (gen === openGenRef.current) {
                closeDialog(false);
              }
            }, 650);
          } else {
            setCopyState('error');
            toast.error('Unable to copy email', { id: 'copy-email' });
            copyTimerRef.current = window.setTimeout(() => {
              if (gen === openGenRef.current) {
                setCopyState('idle');
              }
            }, 2200);
          }
        })();
      },
    });

    const resumeHref = safeHref(portfolio.profile.resumeUrl, {
      httpsOrRootOnly: true,
    });
    if (resumeHref) {
      const isExternalResume = isExternalHttpUrl(resumeHref);
      const canPreviewResume = !isExternalResume && Boolean(onOpenResume);
      items.push({
        id: 'action-download-resume',
        group: 'Quick Actions',
        label: canPreviewResume ? 'Preview Resume PDF' : 'Download Resume PDF',
        subtitle: portfolio.profile.resumeFileName || 'resume.pdf',
        keywords: 'download preview resume cv pdf profile',
        icon: ArrowDownToLine,
        isExternal: isExternalResume,
        run: () => {
          if (canPreviewResume && onOpenResume) {
            closeDialog(true);
            restoreTriggerFocus();
            onOpenResume();
            return;
          }
          const anchor = document.createElement('a');
          anchor.href = resumeHref;
          if (isExternalResume) {
            anchor.target = '_blank';
          } else {
            anchor.download = portfolio.profile.resumeFileName || 'resume.pdf';
          }
          anchor.rel = 'noopener noreferrer';
          anchor.style.display = 'none';
          document.body.appendChild(anchor);
          anchor.click();
          window.setTimeout(() => anchor.remove(), 150);
          closeDialog(false);
        },
      });
    }

    const githubHref = safeHref(portfolio.contact.githubUrl);
    if (githubHref) {
      const cleanGithub = githubHref
        .replace(/^https?:\/\/(www\.)?/i, '')
        .replace(/\/+$/, '');
      items.push({
        id: 'action-open-github',
        group: 'Quick Actions',
        label: 'Open GitHub',
        subtitle: cleanGithub,
        keywords: 'github code repository open source profile',
        icon: Github,
        isExternal: true,
        run: () => {
          window.open(githubHref, '_blank', 'noopener,noreferrer');
          closeDialog(false);
        },
      });
    }

    const linkedinHref = safeHref(portfolio.contact.linkedinUrl);
    if (linkedinHref) {
      items.push({
        id: 'action-open-linkedin',
        group: 'Quick Actions',
        label: 'Open LinkedIn',
        subtitle: 'linkedin.com',
        keywords: 'linkedin social profile network',
        icon: Linkedin,
        isExternal: true,
        run: () => {
          window.open(linkedinHref, '_blank', 'noopener,noreferrer');
          closeDialog(false);
        },
      });
    }

    return items;
  }, [
    portfolio,
    closeDialog,
    restoreTriggerFocus,
    onSelectProject,
    onOpenChat,
    onOpenResume,
    onOpenWrapped,
    openGenRef,
    copyTimerRef,
    clearCopyTimer,
    setCopyState,
    override,
    system,
    resolved,
    toggle,
    setPreference,
  ]);
}
