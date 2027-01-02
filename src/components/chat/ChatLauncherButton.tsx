import { type RefObject } from 'react';
import { MessageSquare, X } from 'lucide-react';

export interface ChatLauncherButtonProps {
  open: boolean;
  firstName: string;
  onToggle: () => void;
  onPrefetch?: () => void;
  offsetBottom?: boolean;
  buttonRef?: RefObject<HTMLButtonElement | null>;
  inert?: boolean;
}

export function ChatLauncherButton({
  open,
  firstName,
  onToggle,
  onPrefetch,
  offsetBottom = false,
  buttonRef,
  inert = false,
}: ChatLauncherButtonProps) {
  const mobileVisibilityClass = !open ? 'inline-flex' : 'hidden sm:inline-flex';

  return (
    <button
      ref={buttonRef}
      type="button"
      data-chat-trigger="true"
      aria-expanded={open}
      aria-controls="portfolio-chatbot-panel"
      aria-label={open ? 'Close assistant' : `Ask about ${firstName}`}
      aria-hidden={inert || undefined}
      tabIndex={inert ? -1 : undefined}
      onClick={onToggle}
      onMouseEnter={onPrefetch}
      onFocus={onPrefetch}
      className={`hero-stagger-meta fixed right-[max(1rem,env(safe-area-inset-right))] z-40 h-12 w-12 items-center justify-center gap-2 rounded-lg bg-zinc-950 p-0 text-xs font-medium text-white shadow-[0_12px_32px_-8px_rgba(9,9,11,0.28)] ring-1 ring-zinc-950/10 transition-[background-color,transform,box-shadow] duration-150 hover:bg-zinc-800 active:scale-[0.97] motion-reduce:transition-none motion-reduce:transform-none dark:bg-zinc-100 dark:text-zinc-950 dark:ring-white/15 dark:shadow-[0_12px_32px_-8px_rgba(0,0,0,0.65)] dark:hover:bg-white sm:right-6 sm:h-auto sm:min-h-[2.75rem] sm:w-auto sm:px-4 sm:py-2.5 ${mobileVisibilityClass} ${
        offsetBottom
          ? 'bottom-16'
          : 'bottom-[max(1rem,env(safe-area-inset-bottom))] sm:bottom-6'
      }`}
    >
      <span className="relative h-4 w-4 shrink-0" aria-hidden="true">
        <MessageSquare
          className={`absolute inset-0 h-4 w-4 transition-[transform,opacity] duration-150 ease-out motion-reduce:transition-none motion-reduce:transform-none ${
            open
              ? 'scale-75 rotate-12 opacity-0'
              : 'scale-100 rotate-0 opacity-100'
          }`}
        />
        <X
          className={`absolute inset-0 h-4 w-4 transition-[transform,opacity] duration-150 ease-out motion-reduce:transition-none motion-reduce:transform-none ${
            open
              ? 'scale-100 rotate-0 opacity-100'
              : 'scale-75 -rotate-12 opacity-0'
          }`}
        />
      </span>
      <span className="hidden sm:inline">Ask about {firstName}</span>
    </button>
  );
}
