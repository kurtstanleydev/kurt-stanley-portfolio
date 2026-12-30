import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, FlaskConical } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import type { ProjectItem } from '../../data/portfolio';
import { LabHero } from './LabHero';
import { LabProjectsCollage } from './LabProjectsCollage';
import { LabStoryArsenal } from './LabStoryArsenal';
import { LabContactTicket } from './LabContactTicket';
import './labExperience.css';

export interface LabOrigin {
  x: number;
  y: number;
}

export interface LabExperienceProps {
  open: boolean;
  origin: LabOrigin;
  onClose: () => void;
}

const CLOSE_ANIMATION_MS = 560;

export function LabExperience({ open, origin, onClose }: LabExperienceProps) {
  const { data } = usePortfolio();
  const scrollRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  // Two-phase state so the radial iris clip-path animates smoothly on both open & close
  const [rendered, setRendered] = useState(open);
  const [phase, setPhase] = useState<'entering' | 'open' | 'closing'>('entering');
  const [activeOrigin, setActiveOrigin] = useState<LabOrigin>(origin);
  const [highlightedSkill, setHighlightedSkill] = useState<string | null>(null);
  const [inspectedProject, setInspectedProject] = useState<ProjectItem | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }

    if (open) {
      setActiveOrigin(origin);
      setRendered(true);
      setPhase('entering');
      let raf2 = 0;
      const raf1 = window.requestAnimationFrame(() => {
        raf2 = window.requestAnimationFrame(() => {
          setPhase('open');
          if (scrollRef.current) scrollRef.current.scrollTop = 0;
          closeBtnRef.current?.focus({ preventScroll: true });
        });
      });
      return () => {
        window.cancelAnimationFrame(raf1);
        if (raf2) window.cancelAnimationFrame(raf2);
      };
    }

    if (rendered) {
      setPhase('closing');
      closeTimerRef.current = window.setTimeout(() => {
        setRendered(false);
        setInspectedProject(null);
      }, CLOSE_ANIMATION_MS);
    }
  }, [open, origin, rendered]);

  const triggerClose = useCallback(
    (e?: React.MouseEvent<HTMLButtonElement>) => {
      if (e) {
        const rect = e.currentTarget.getBoundingClientRect();
        setActiveOrigin({
          x: Math.round(rect.left + rect.width * 0.5),
          y: Math.round(rect.top + rect.height * 0.5),
        });
      }
      setInspectedProject(null);
      onClose();
    },
    [onClose]
  );

  // Lock background portfolio scroll and wire Escape key cleanly
  useEffect(() => {
    if (!rendered) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      if (inspectedProject) {
        setInspectedProject(null);
      } else {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [rendered, inspectedProject, onClose]);

  const jumpToSection = useCallback((sectionId: string) => {
    const container = scrollRef.current;
    if (!container) return;
    const target = container.querySelector<HTMLElement>(`#${sectionId}`);
    if (!target) return;
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const handleSelectSkill = useCallback(
    (skill: string) => {
      setHighlightedSkill((prev) => (prev === skill ? null : skill));
      jumpToSection('lab-work');
    },
    [jumpToSection]
  );

  if (!rendered || typeof document === 'undefined') return null;

  const portalClass = [
    'lab-portal',
    phase === 'open' ? 'lab-portal--open' : '',
    phase === 'closing' ? 'lab-portal--closing' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="KST Lab — Anti-Minimalist Portfolio Redesign"
      className={portalClass}
      style={
        {
          '--lab-origin-x': `${activeOrigin.x}px`,
          '--lab-origin-y': `${activeOrigin.y}px`,
        } as React.CSSProperties
      }
    >
      <div ref={scrollRef} className="lab-scroll">
        {/* Sticky Asymmetric Brutalist Control Bar */}
        <header className="sticky top-0 z-40 border-b-[3px] border-[#0A0A0D] bg-[#F2ECE1]/95 backdrop-blur-xs">
          <div className="mx-auto flex max-w-[1380px] items-center justify-between gap-3 px-4 py-3 sm:px-8">
            <div className="flex items-center gap-2.5">
              <span className="lab-shadow-sm inline-flex h-8 w-8 items-center justify-center bg-[#0A0A0D] text-[#D9FF00]">
                <FlaskConical className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="font-mono text-xs font-semibold tracking-[0.14em] text-[#0A0A0D] uppercase sm:text-sm">
                KST // LAB
              </span>
              <span className="hidden border-2 border-[#0A0A0D] bg-[#FF3B1D] px-2 py-0.5 font-mono text-[10px] font-semibold tracking-[0.14em] text-[#F2ECE1] uppercase sm:inline-block">
                ALT REALITY
              </span>
            </div>

            <nav aria-label="Lab sections" className="hidden items-center gap-2 md:flex">
              {[
                { id: 'lab-work', label: '01 WORK' },
                { id: 'lab-story', label: '02 LOG' },
                { id: 'lab-arsenal', label: '03 STACK' },
                { id: 'lab-contact', label: '04 PING' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => jumpToSection(item.id)}
                  className="border-2 border-transparent px-2.5 py-1 font-mono text-xs font-semibold tracking-[0.1em] text-[#0A0A0D] hover:border-[#0A0A0D] hover:bg-[#D9FF00]"
                >
                  {item.label}
                </button>
              ))}
            </nav>

            <button
              ref={closeBtnRef}
              type="button"
              onClick={triggerClose}
              className="lab-btn inline-flex min-h-[40px] items-center gap-2 bg-[#0A0A0D] px-3.5 py-1.5 font-mono text-xs font-semibold tracking-[0.1em] text-[#D9FF00] uppercase sm:px-4"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>EXIT LAB</span>
            </button>
          </div>
        </header>

        <LabHero
          profile={data.profile}
          projects={data.projects}
          onInspectProject={setInspectedProject}
          onJumpSection={jumpToSection}
        />

        <LabProjectsCollage
          projects={data.projects}
          highlightedSkill={highlightedSkill}
          onClearSkill={() => setHighlightedSkill(null)}
          inspectedProject={inspectedProject}
          onInspectProject={setInspectedProject}
        />

        <LabStoryArsenal
          experience={data.experience}
          skills={data.skills}
          services={data.services}
          highlightedSkill={highlightedSkill}
          onSelectSkill={handleSelectSkill}
        />

        <LabContactTicket
          profile={data.profile}
          contact={data.contact}
          onExitLab={triggerClose}
        />
      </div>
    </div>,
    document.body
  );
}
