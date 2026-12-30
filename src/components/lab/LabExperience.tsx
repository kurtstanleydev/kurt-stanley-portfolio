import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import type { ProjectItem } from '../../data/portfolio';
import { useLabInertiaScroll } from './useLabInertiaScroll';
import { LabScene3D, type LabHoverMediaState } from './LabScene3D';
import { LabMagnetic } from './LabMagnetic';
import { LabEditorialHero } from './LabEditorialHero';
import { LabWorkIndex } from './LabWorkIndex';
import { LabPracticeSection } from './LabPracticeSection';
import { LabClosingStage } from './LabClosingStage';
import { LabCaseStudy } from './LabCaseStudy';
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
  const progressBarRef = useRef<HTMLSpanElement>(null);
  const progressLabelRef = useRef<HTMLSpanElement>(null);

  const [rendered, setRendered] = useState(open);
  const [phase, setPhase] = useState<'entering' | 'open' | 'closing'>('entering');
  const [activeOrigin, setActiveOrigin] = useState<LabOrigin>(origin);
  const [highlightedSkill, setHighlightedSkill] = useState<string | null>(null);
  const [inspectedProject, setInspectedProject] = useState<ProjectItem | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  const hoverMediaRef = useRef<LabHoverMediaState>({
    imageUrl: null,
    moodHex: '#FF4D1C',
    active: false,
  });

  const handleProgressDom = useCallback((progress: number) => {
    if (progressBarRef.current) {
      progressBarRef.current.style.transform = `scaleX(${progress.toFixed(4)})`;
    }
    if (progressLabelRef.current) {
      progressLabelRef.current.textContent = `${String(Math.round(progress * 100)).padStart(2, '0')}%`;
    }
  }, []);

  const { metricsRef, scrollToTop, scrollToElement } = useLabInertiaScroll(
    scrollRef,
    rendered && phase !== 'closing',
    handleProgressDom
  );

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
          scrollToTop(true);
          closeBtnRef.current?.focus({ preventScroll: true });
        });
      });
      return () => {
        window.cancelAnimationFrame(raf1);
        if (raf2) window.cancelAnimationFrame(raf2);
      };
    }

    if (rendered) {
      hoverMediaRef.current.active = false;
      setPhase('closing');
      closeTimerRef.current = window.setTimeout(() => {
        setRendered(false);
        setInspectedProject(null);
      }, CLOSE_ANIMATION_MS);
    }
  }, [open, origin, rendered, scrollToTop]);

  const triggerClose = useCallback(
    (e?: React.MouseEvent<HTMLButtonElement>) => {
      if (e) {
        const rect = e.currentTarget.getBoundingClientRect();
        setActiveOrigin({
          x: Math.round(rect.left + rect.width * 0.5),
          y: Math.round(rect.top + rect.height * 0.5),
        });
      }
      hoverMediaRef.current.active = false;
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

  const handleHoverProject = useCallback(
    (project: ProjectItem | null, moodHex?: string) => {
      if (!project || !project.imageUrl) {
        hoverMediaRef.current.active = false;
        hoverMediaRef.current.moodHex = '#FF4D1C';
        return;
      }
      hoverMediaRef.current.imageUrl = project.imageUrl;
      hoverMediaRef.current.moodHex = moodHex ?? '#FF4D1C';
      hoverMediaRef.current.active = true;
    },
    []
  );

  const handleInspectProject = useCallback((project: ProjectItem) => {
    hoverMediaRef.current.active = false;
    setInspectedProject(project);
  }, []);

  const handleSelectSkill = useCallback(
    (skill: string) => {
      setHighlightedSkill((prev) => (prev === skill ? null : skill));
      scrollToElement('lab-work');
    },
    [scrollToElement]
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
      aria-label="KST Spatial Studio — Experimental Portfolio Edition"
      className={portalClass}
      style={
        {
          '--lab-origin-x': `${activeOrigin.x}px`,
          '--lab-origin-y': `${activeOrigin.y}px`,
        } as React.CSSProperties
      }
    >
      <div className="lab-stage">
        {/* Persistent Three.js WebGL Stage: Liquid-Obsidian Sculpture + 3D Velocity Hover Plane */}
        <LabScene3D
          active={rendered}
          scrollMetricsRef={metricsRef}
          hoverMediaRef={hoverMediaRef}
        />

        {/* Subtle editorial atmosphere veil for crisp legibility over 3D lighting */}
        <div className="lab-vignette" aria-hidden="true" />

        {/* Architectural Top Navigation Rail */}
        <header className="lab-topbar">
          <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-5 sm:px-10 lg:px-14">
            <button
              type="button"
              onClick={() => scrollToTop(false)}
              className="group inline-flex min-h-[40px] items-center gap-2.5 text-left"
            >
              <span className="inline-flex h-6 items-center rounded-sm bg-[#F4F2ED] px-1.5 font-mono text-[10px] font-semibold tracking-[-0.02em] text-[#070709]">
                {data.profile.initials}
              </span>
              <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#F4F2ED]/85 transition-colors group-hover:text-white">
                Studio Lab
              </span>
            </button>

            <nav
              aria-label="Lab chapters"
              className="hidden items-center gap-7 md:flex"
            >
              <button
                type="button"
                onClick={() => scrollToElement('lab-work')}
                className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#A09C94] transition-colors hover:text-[#F4F2ED]"
              >
                Work
              </button>
              <button
                type="button"
                onClick={() => scrollToElement('lab-practice')}
                className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#A09C94] transition-colors hover:text-[#F4F2ED]"
              >
                Practice
              </button>
              <button
                type="button"
                onClick={() => scrollToElement('lab-contact')}
                className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#A09C94] transition-colors hover:text-[#F4F2ED]"
              >
                Contact
              </button>
              <span className="h-3 w-px bg-white/15" aria-hidden="true" />
              <span
                ref={progressLabelRef}
                className="w-8 text-right font-mono text-[11px] text-[#78756E] tabular-nums"
              >
                00%
              </span>
            </nav>

            <LabMagnetic strength={0.22}>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={triggerClose}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-white/[0.15] bg-[#0B0B0E]/80 px-4 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[#F4F2ED] backdrop-blur-md transition-[background-color,border-color,color,transform] duration-200 hover:border-[#FF4D1C] hover:bg-[#FF4D1C] hover:text-[#070709] active:scale-[0.97]"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Exit Lab</span>
              </button>
            </LabMagnetic>
          </div>

          <div className="h-px w-full bg-white/[0.08]">
            <span
              ref={progressBarRef}
              className="block h-full w-full origin-left bg-[#FF4D1C] will-change-transform"
              style={{ transform: 'scaleX(0)' }}
            />
          </div>
        </header>

        {/* Scrollable Editorial Canvas over the Persistent 3D Stage */}
        <div ref={scrollRef} className="lab-scroll">
          <LabEditorialHero
            profile={data.profile}
            projects={data.projects}
            scrollMetricsRef={metricsRef}
            onJumpSection={scrollToElement}
            onInspectProject={handleInspectProject}
          />

          <LabWorkIndex
            projects={data.projects}
            highlightedSkill={highlightedSkill}
            onClearSkill={() => setHighlightedSkill(null)}
            onHoverProject={handleHoverProject}
            onInspectProject={handleInspectProject}
          />

          <LabPracticeSection
            services={data.services}
            experience={data.experience}
            skills={data.skills}
            highlightedSkill={highlightedSkill}
            onSelectSkill={handleSelectSkill}
          />

          <LabClosingStage
            profile={data.profile}
            contact={data.contact}
            onExitLab={triggerClose}
          />
        </div>

        <LabCaseStudy
          project={inspectedProject}
          projects={data.projects}
          onClose={() => setInspectedProject(null)}
          onSelectProject={handleInspectProject}
        />
      </div>
    </div>,
    document.body
  );
}
