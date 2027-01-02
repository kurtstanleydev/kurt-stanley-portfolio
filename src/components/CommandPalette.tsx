import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { Search, X } from 'lucide-react';
import './commandPalette.css';
import { usePortfolio } from '../context/PortfolioContext';
import type { ProjectItem } from '../data/portfolio';
import { useDialogBackdropClose } from '../hooks/useDialogBackdropClose';
import {
  CommandResultsList,
  type GroupedCommands,
} from './command/CommandResultsList';
import {
  GROUP_ORDER,
  useCommandItems,
  type CommandItem,
  type CopyState,
} from './command/useCommandItems';

export interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onSelectProject: (project: ProjectItem) => void;
  onOpenChat?: () => void;
  onOpenResume?: () => void;
  onOpenWrapped?: () => void;
}

export function CommandPalette({
  open,
  onClose,
  onSelectProject,
  onOpenChat,
  onOpenResume,
  onOpenWrapped,
}: CommandPaletteProps) {
  const { data: portfolio } = usePortfolio();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const skipFocusRestoreRef = useRef(false);
  const openGenRef = useRef(0);
  const copyTimerRef = useRef<number | undefined>(undefined);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const lastPointerRef = useRef<{ x: number; y: number } | null>(null);

  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [copyState, setCopyState] = useState<CopyState>('idle');

  const clearCopyTimer = useCallback(() => {
    window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = undefined;
  }, []);

  useEffect(() => {
    return () => {
      openGenRef.current += 1;
      clearCopyTimer();
    };
  }, [clearCopyTimer]);

  const closeDialog = useCallback((skipFocusRestore = false) => {
    skipFocusRestoreRef.current = skipFocusRestore;
    const dialog = dialogRef.current;
    if (dialog?.open) {
      dialog.close();
    }
  }, []);

  const restoreTriggerFocus = useCallback(() => {
    const prev = previousFocusRef.current;
    if (prev && prev.isConnected && !prev.closest('dialog:not([open])')) {
      prev.focus({ preventScroll: true });
    }
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        openGenRef.current += 1;
        const active =
          document.activeElement instanceof HTMLElement
            ? document.activeElement
            : null;
        previousFocusRef.current =
          active && !active.closest('dialog') ? active : null;
        skipFocusRestoreRef.current = false;
        lastPointerRef.current = null;
        clearCopyTimer();
        setQuery('');
        setActiveIndex(0);
        setCopyState('idle');
        try {
          dialog.showModal();
        } catch {
          // Ignore if dialog is already open or detached.
        }
        window.requestAnimationFrame(() => {
          if (listRef.current) {
            listRef.current.scrollTop = 0;
          }
          inputRef.current?.focus();
        });
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open, clearCopyTimer]);

  useDialogBackdropClose(dialogRef);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      openGenRef.current += 1;
      clearCopyTimer();
      onClose();
      if (
        !skipFocusRestoreRef.current &&
        !document.querySelector('dialog[open]')
      ) {
        const prev = previousFocusRef.current;
        if (prev && prev.isConnected && !prev.closest('dialog:not([open])')) {
          window.requestAnimationFrame(() => {
            if (prev.isConnected && !document.querySelector('dialog[open]')) {
              prev.focus();
            }
          });
        }
      }
      skipFocusRestoreRef.current = false;
    };

    dialog.addEventListener('close', handleClose);
    return () => {
      dialog.removeEventListener('close', handleClose);
    };
  }, [onClose, clearCopyTimer]);

  const allCommands = useCommandItems({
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
  });

  const filteredItems = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return allCommands;
    const tokens = normalized.split(/\s+/);
    return allCommands.filter((item) => {
      const haystack =
        `${item.label} ${item.subtitle ?? ''} ${item.group} ${item.keywords}`.toLowerCase();
      return tokens.every((token) => haystack.includes(token));
    });
  }, [allCommands, query]);

  const groupedItems = useMemo<GroupedCommands[]>(() => {
    const groups: GroupedCommands[] = [];

    let flatIndex = 0;
    for (const groupName of GROUP_ORDER) {
      const entries: Array<{ item: CommandItem; flatIndex: number }> = [];
      for (const item of filteredItems) {
        if (item.group === groupName) {
          entries.push({ item, flatIndex });
          flatIndex += 1;
        }
      }
      if (entries.length > 0) {
        groups.push({ name: groupName, entries });
      }
    }
    return groups;
  }, [filteredItems]);

  const safeActiveIndex =
    filteredItems.length === 0
      ? -1
      : Math.min(activeIndex, filteredItems.length - 1);

  useEffect(() => {
    if (!open || safeActiveIndex < 0) return;
    itemRefs.current[safeActiveIndex]?.scrollIntoView({ block: 'nearest' });
  }, [open, safeActiveIndex]);

  useEffect(() => {
    if (!open || !listRef.current) return;
    listRef.current.scrollTop = 0;
  }, [open, query]);

  const handleKeyDown = (
    e: ReactKeyboardEvent<HTMLDialogElement | HTMLInputElement>
  ) => {
    if (!open || e.nativeEvent.isComposing || filteredItems.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      e.stopPropagation();
      lastPointerRef.current = null;
      setActiveIndex((prev) => (prev + 1) % filteredItems.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      e.stopPropagation();
      lastPointerRef.current = null;
      setActiveIndex(
        (prev) => (prev - 1 + filteredItems.length) % filteredItems.length
      );
    } else if (e.key === 'Enter') {
      if (e.repeat) return;
      e.preventDefault();
      e.stopPropagation();
      const target =
        safeActiveIndex >= 0 ? filteredItems[safeActiveIndex] : undefined;
      target?.run();
    }
  };

  const handleItemPointerMove = useCallback(
    (e: ReactPointerEvent<HTMLButtonElement>, flatIndex: number) => {
      const last = lastPointerRef.current;
      if (last && last.x === e.clientX && last.y === e.clientY) return;
      lastPointerRef.current = { x: e.clientX, y: e.clientY };
      setActiveIndex((prev) => (prev === flatIndex ? prev : flatIndex));
    },
    []
  );

  const activeItem =
    safeActiveIndex >= 0 ? filteredItems[safeActiveIndex] : undefined;
  const countLabel = `${filteredItems.length} ${
    query.trim()
      ? filteredItems.length === 1
        ? 'result'
        : 'results'
      : 'commands'
  }`;

  const liveAnnouncement = useMemo(() => {
    if (!open) return '';
    if (copyState === 'copied') {
      return `Copied ${portfolio.contact.email} to clipboard.`;
    }
    if (copyState === 'error') {
      return 'Could not access clipboard. Copy the email from the Contact section.';
    }
    if (query.trim()) {
      if (filteredItems.length === 0) {
        return `No matching commands for ${query.trim()}.`;
      }
      return `${filteredItems.length} matching ${
        filteredItems.length === 1 ? 'command' : 'commands'
      }.`;
    }
    return '';
  }, [open, copyState, portfolio.contact.email, query, filteredItems.length]);

  return (
    <dialog
      ref={dialogRef}
      aria-label="Command palette"
      onKeyDown={handleKeyDown}
      className="command-palette"
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-white text-zinc-950 dark:bg-[#111113] dark:text-zinc-50">
        <div className="flex shrink-0 items-center gap-2 border-b border-zinc-950/[0.08] px-4 py-2.5 transition-colors focus-within:border-zinc-950/30 dark:border-white/[0.09] dark:focus-within:border-white/30 sm:gap-3 sm:py-3">
          <Search
            className="h-4 w-4 shrink-0 text-zinc-500 dark:text-zinc-400"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded={open}
            aria-controls="command-palette-list"
            aria-activedescendant={
              activeItem ? `cmd-item-${activeItem.id}` : undefined
            }
            aria-autocomplete="list"
            aria-label="Search commands"
            autoComplete="off"
            spellCheck={false}
            value={query}
            onKeyDown={handleKeyDown}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            placeholder="Search work, skills, or actions..."
            className="w-full bg-transparent text-base text-zinc-950 placeholder:text-zinc-500 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-transparent dark:text-zinc-50 dark:placeholder:text-zinc-400 sm:text-sm"
          />
          {query.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setActiveIndex(0);
                inputRef.current?.focus();
              }}
              aria-label="Clear search"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-950 motion-reduce:transition-none dark:text-zinc-400 dark:hover:bg-white/[0.08] dark:hover:text-zinc-50 sm:h-6 sm:w-6"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={() => closeDialog(false)}
            aria-label="Close command menu"
            className="hidden shrink-0 rounded-md border border-zinc-950/[0.1] bg-[#FCFCFB] px-1.5 py-0.5 font-mono text-[10px] font-medium text-zinc-500 transition-colors hover:border-zinc-950/25 hover:text-zinc-950 dark:border-white/[0.12] dark:bg-[#09090B] dark:text-zinc-400 dark:hover:border-white/30 dark:hover:text-zinc-50 sm:inline-block"
          >
            ESC
          </button>
          <button
            type="button"
            onClick={() => closeDialog(false)}
            aria-label="Close command menu"
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-950 motion-reduce:transition-none dark:text-zinc-400 dark:hover:bg-white/[0.08] dark:hover:text-zinc-50 sm:hidden"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <CommandResultsList
          listRef={listRef}
          itemRefs={itemRefs}
          groupedItems={groupedItems}
          safeActiveIndex={safeActiveIndex}
          copyState={copyState}
          query={query}
          onItemPointerMove={handleItemPointerMove}
        />

        <div className="hidden shrink-0 flex-wrap items-center justify-between gap-3 border-t border-zinc-950/[0.08] bg-[#FCFCFB] px-4 py-2.5 text-[11px] text-zinc-500 dark:border-white/[0.09] dark:bg-[#09090B] dark:text-zinc-400 sm:flex">
          <div className="flex items-center gap-3.5">
            <span className="inline-flex items-center gap-1.5">
              <kbd className="rounded border border-zinc-950/[0.08] bg-white px-1.5 py-0.5 font-mono text-[10px] font-medium text-zinc-600 dark:border-white/[0.12] dark:bg-[#111113] dark:text-zinc-300">
                ↑↓
              </kbd>
              <span>Navigate</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <kbd className="rounded border border-zinc-950/[0.08] bg-white px-1.5 py-0.5 font-mono text-[10px] font-medium text-zinc-600 dark:border-white/[0.12] dark:bg-[#111113] dark:text-zinc-300">
                ↵
              </kbd>
              <span>Open</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <kbd className="rounded border border-zinc-950/[0.08] bg-white px-1.5 py-0.5 font-mono text-[10px] font-medium text-zinc-600 dark:border-white/[0.12] dark:bg-[#111113] dark:text-zinc-300">
                ESC
              </kbd>
              <span>Close</span>
            </span>
          </div>
          <span className="font-mono text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400">
            {countLabel}
          </span>
        </div>
        <span aria-live="polite" aria-atomic="true" className="sr-only">
          {liveAnnouncement}
        </span>
      </div>
    </dialog>
  );
}
