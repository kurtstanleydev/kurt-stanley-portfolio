import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, FlaskConical } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import type { ProjectItem } from '../../data/portfolio';
import { LabFieldCanvas, type FieldMode } from './LabFieldCanvas';
import { LabKineticHero } from './LabKineticHero';
import { LabOrbitalWork } from './LabOrbitalWork';
import { LabPhysicsSkills } from './LabPhysicsSkills';
import { LabContactWarp } from './LabContactWarp';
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

const FIELD_MODES: readonly { id: FieldMode; label: string }[] = [
  { id: 'magnet', label: 'MAGNET' },
  { id: 'repel', label: 'REPEL' },
  { id: 'vortex', label: 'VORTEX' },
  { id: 'zerog', label: 'ZERO-G' },
];

export function LabExperience({ open, origin, onClose }: LabExperienceProps) {
  const { data } = usePortfolio();
  const scrollRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  const [rendered, setRendered] = useState(open);
  const [phase, setPhase] = useState<'entering' | 'open' | 'closing'>('entering');
  const [activeOrigin, setActiveOrigin] = useState<LabOrigin>(origin);
  const [fieldMode, setFieldMode] = useState<FieldMode>('magnet');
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
      aria-label="KST Kinetic Lab — Interactive Spatial Portfolio"
      className={portalClass}
      style={
        {
          '--lab-origin-x': `${activeOrigin.x}px`,
          '--lab-origin-y': `${activeOrigin.y}px`,
        } as React.CSSProperties
      }
    >
      <div className="lab-stage">
        {/* Live 60fps pointer-reactive magnetic needle & shockwave background field */}
        <LabFieldCanvas mode={fieldMode} />

        <div ref={scrollRef} className="lab-scroll">
          {/* Floating Translucent Instrument HUD */}
          <header className="sticky top-0 z-40 px-4 pt-3 sm:px-8 sm:pt-4">
            <div className="lab-glass mx-auto flex max-w-[1380px] items-center justify-between gap-2 rounded-full px-3 py-2 sm:px-4">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#3CFF9E] text-[#060811]">
                  <FlaskConical className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="font-mono text-xs font-semibold tracking-[0.14em] text-[#F4F6FB] uppercase">
                  KST // KINETIC
                </span>
              </div>

              {/* Live Physics Field Mode Switcher */}
              <div
                role="group"
                aria-label="Magnetic field mode"
                className="hidden items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] p-1 md:flex"
              >
                {FIELD_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setFieldMode(m.id)}
                    className={`rounded-full px-3 py-1 font-mono text-[11px] font-medium transition-colors ${
                      fieldMode === m.id
                        ? 'bg-[#4D7CFF] text-white'
                        : 'text-[#D4DEF5]/65 hover:text-white'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <button
                ref={closeBtnRef}
                type="button"
                onClick={triggerClose}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-3.5 py-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[#F4F6FB] transition-colors hover:border-[#FF5C1A] hover:bg-[#FF5C1A] hover:text-[#060811]"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>EXIT LAB</span>
              </button>
            </div>
          </header>

          <LabKineticHero
            profile={data.profile}
            projects={data.projects}
            onInspectProject={setInspectedProject}
            onJumpSection={jumpToSection}
          />

          <LabOrbitalWork
            projects={data.projects}
            highlightedSkill={highlightedSkill}
            onClearSkill={() => setHighlightedSkill(null)}
            inspectedProject={inspectedProject}
            onInspectProject={setInspectedProject}
          />

          <LabPhysicsSkills
            skills={data.skills}
            experience={data.experience}
            highlightedSkill={highlightedSkill}
            onSelectSkill={handleSelectSkill}
          />

          <LabContactWarp
            profile={data.profile}
            services={data.services}
            contact={data.contact}
            onExitLab={triggerClose}
          />
        </div>
      </div>
    </div>,
    document.body
  );
}
