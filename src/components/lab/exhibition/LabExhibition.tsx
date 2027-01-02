import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { PortfolioData, ProjectItem } from '../../../data/portfolio';
import { LabCaseStudy } from '../LabCaseStudy';
import { LabExhibitionCanvas } from './LabExhibitionCanvas';
import { BrandBadge } from '../../BrandMark';
import type { WalkInputState } from './exhibitionScene';

export interface LabExhibitionProps {
  data: PortfolioData;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onBackToLab: () => void;
  onExitMinimal: () => void;
  onTickSound?: () => void;
  onOpenSound?: () => void;
  onCloseSound?: () => void;
}

export function LabExhibition({
  data,
  soundEnabled,
  onToggleSound,
  onBackToLab,
  onExitMinimal,
  onTickSound,
  onOpenSound,
  onCloseSound,
}: LabExhibitionProps) {
  const projects = data.projects;
  const [focusedIdx, setFocusedIdx] = useState(0);
  const [hoveredIdx, setHoveredIdx] = useState(-1);
  const [inspectedProject, setInspectedProject] = useState<ProjectItem | null>(null);
  const [requestedIndex, setRequestedIndex] = useState<{ index: number; nonce: number } | null>(
    null
  );
  const [requestedStep, setRequestedStep] = useState<{ dir: -1 | 1; nonce: number } | null>(null);

  const mobileWalkRef = useRef<WalkInputState>({ forward: 0, strafe: 0, sprint: false });
  const stickBaseRef = useRef<HTMLDivElement>(null);
  const stickKnobRef = useRef<HTMLDivElement>(null);
  const stickPointerIdRef = useRef<number | null>(null);

  const activeIdx = hoveredIdx >= 0 ? hoveredIdx : focusedIdx;
  const activeProject = projects[activeIdx] ?? projects[0];

  const handleCloseCaseStudy = useCallback(() => {
    onCloseSound?.();
    setInspectedProject(null);
  }, [onCloseSound]);

  // Ensure Escape closes an open Case Study inside Exhibition cleanly
  useEffect(() => {
    if (!inspectedProject) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        handleCloseCaseStudy();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [inspectedProject, handleCloseCaseStudy]);

  const handleJumpIndex = useCallback(
    (index: number) => {
      onTickSound?.();
      setRequestedIndex((prev) => ({ index, nonce: (prev?.nonce ?? 0) + 1 }));
    },
    [onTickSound]
  );

  const handleStep = useCallback(
    (dir: -1 | 1) => {
      onTickSound?.();
      setRequestedStep((prev) => ({ dir, nonce: (prev?.nonce ?? 0) + 1 }));
    },
    [onTickSound]
  );

  const updateStick = useCallback((clientX: number, clientY: number) => {
    const base = stickBaseRef.current;
    const knob = stickKnobRef.current;
    if (!base || !knob) return;
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    const rx = clientX - cx;
    const ry = clientY - cy;
    const dist = Math.hypot(rx, ry);
    const scale = dist > maxR ? maxR / dist : 1;
    const dx = rx * scale;
    const dy = ry * scale;
    knob.style.transition = 'none';
    knob.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
    mobileWalkRef.current.strafe = dx / maxR;
    mobileWalkRef.current.forward = -(dy / maxR);
  }, []);

  const resetStick = useCallback(() => {
    stickPointerIdRef.current = null;
    if (stickKnobRef.current) {
      stickKnobRef.current.style.transition = 'transform 160ms cubic-bezier(0.23, 1, 0.32, 1)';
      stickKnobRef.current.style.transform = 'translate3d(0, 0, 0)';
    }
    mobileWalkRef.current.forward = 0;
    mobileWalkRef.current.strafe = 0;
  }, []);

  const idxDisplay = `${String(activeIdx + 1).padStart(2, '0')} / ${String(projects.length).padStart(2, '0')}`;

  return (
    <div
      className="lab-world-shell fixed inset-0 z-50 overflow-hidden bg-[#040508] text-[#F4F2ED]"
      aria-label="KST Spatial Exhibition — Walkable 3D Gallery"
    >
      <LabExhibitionCanvas
        projects={projects}
        paused={Boolean(inspectedProject)}
        soundEnabled={soundEnabled}
        mobileWalkRef={mobileWalkRef}
        requestedIndex={requestedIndex}
        requestedStep={requestedStep}
        onFocusIndexChange={setFocusedIdx}
        onHoverIndexChange={setHoveredIdx}
        onInspectProject={setInspectedProject}
        onBackToLab={onBackToLab}
      />

      {/* Whisper-Minimal Gallery Header */}
      <header
        className="pointer-events-none fixed inset-x-0 top-0 z-20 px-4 md:px-10"
        style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
      >
        <div className="mx-auto flex h-16 w-full max-w-[1600px] items-center justify-between">
        <div className="pointer-events-auto flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-[#8A8882] tabular-nums">
          <span>{idxDisplay}</span>
        </div>

        <div className="flex items-center gap-2 font-mono text-[9.5px] uppercase tracking-[0.15em] text-[#B8B4AC] sm:gap-2.5 sm:text-[11px] sm:tracking-[0.24em]">
          <BrandBadge variant="exhibition" className="h-5 w-5 shrink-0 sm:h-6 sm:w-6" title={data.profile.initials} />
          <span>Exhibition</span>
        </div>

        <div className="pointer-events-auto flex items-center gap-1 sm:gap-1.5">
          <button
            type="button"
            onClick={onToggleSound}
            aria-pressed={soundEnabled}
            aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}
            title={soundEnabled ? 'Sound On' : 'Sound Off'}
            className="relative inline-flex h-8 w-8 items-center justify-center rounded-md text-[#8A8882] transition-[color,background-color,transform] duration-150 hover:bg-white/[0.06] hover:text-[#F4F2ED] active:scale-[0.94]"
          >
            {soundEnabled ? (
              <>
                <Volume2 className="h-3.5 w-3.5 text-[#F4F2ED]" aria-hidden="true" />
                <span
                  className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-[#FF4D1C]"
                  aria-hidden="true"
                />
              </>
            ) : (
              <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>

          <span className="mx-1 h-3.5 w-px bg-white/[0.12]" aria-hidden="true" />

          <button
            type="button"
            onClick={onBackToLab}
            className="group inline-flex h-8 items-center gap-1.5 rounded-md px-2 font-mono text-[10px] uppercase tracking-[0.16em] text-[#B8B4AC] transition-[color,background-color,transform] duration-150 hover:bg-white/[0.06] hover:text-[#F4F2ED] active:scale-[0.95]"
          >
            <ArrowLeft
              className="h-3.5 w-3.5 text-[#FF4D1C] transition-transform duration-200 group-hover:-translate-x-0.5"
              aria-hidden="true"
            />
            <span>Lab</span>
          </button>

          <button
            type="button"
            onClick={onExitMinimal}
            className="hidden h-8 items-center rounded-md px-2 font-mono text-[10px] uppercase tracking-[0.16em] text-[#7D7A74] transition-[color,background-color,transform] duration-150 hover:bg-white/[0.06] hover:text-[#F4F2ED] active:scale-[0.95] sm:inline-flex"
          >
            Minimal
          </button>
        </div>
        </div>
      </header>

      {/* Mobile & Tablet Left-Thumb Walk Pad (drag anywhere else to look 360°) */}
      {!inspectedProject && (
        <div
          className="pointer-events-auto fixed bottom-24 left-5 z-20 lg:hidden"
          style={{ marginBottom: 'env(safe-area-inset-bottom, 0px)' }}
        >
          <div
            ref={stickBaseRef}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              stickPointerIdRef.current = e.pointerId;
              updateStick(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (stickPointerIdRef.current !== e.pointerId) return;
              updateStick(e.clientX, e.clientY);
            }}
            onPointerUp={(e) => {
              if (stickPointerIdRef.current !== e.pointerId) return;
              resetStick();
            }}
            onPointerCancel={resetStick}
            aria-label="Walk movement pad"
            className="relative flex h-[92px] w-[92px] touch-none items-center justify-center rounded-full border border-white/[0.14] bg-[#090a0f]/55 backdrop-blur-md"
          >
            <div className="h-7 w-7 rounded-full border border-white/[0.1]" />
            <div
              ref={stickKnobRef}
              className="absolute h-9 w-9 rounded-full border border-white/25 bg-[#F4F2ED]/85 shadow-lg"
            />
          </div>
        </div>
      )}

      {/* Whisper-Quiet Floating Footer */}
      {activeProject && !inspectedProject && (
        <footer
          className="pointer-events-none fixed inset-x-0 bottom-0 z-20 px-4 pb-5 md:px-10 md:pb-7"
          style={{ paddingBottom: 'calc(20px + env(safe-area-inset-bottom, 0px))' }}
        >
          <div className="mx-auto flex max-w-[1320px] flex-col items-center gap-2 text-center">
            <div className="pointer-events-auto flex items-center gap-3">
              <button
                type="button"
                onClick={() => handleStep(-1)}
                aria-label="Walk to previous exhibit"
                className="inline-flex h-7 w-7 items-center justify-center rounded text-[#8A8882] transition-[color,transform] duration-150 hover:text-[#F4F2ED] active:scale-90"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => {
                  onOpenSound?.();
                  setInspectedProject(activeProject);
                }}
                className="group inline-flex max-w-[70vw] items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-[#E6E3DC] transition-[color,transform] duration-150 hover:text-[#FF4D1C] active:scale-[0.97] md:max-w-[520px]"
              >
                <span className="truncate">{activeProject.title}</span>
                <ArrowUpRight
                  className="h-3.5 w-3.5 shrink-0 text-[#FF4D1C] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </button>

              <button
                type="button"
                onClick={() => handleStep(1)}
                aria-label="Walk to next exhibit"
                className="inline-flex h-7 w-7 items-center justify-center rounded text-[#8A8882] transition-[color,transform] duration-150 hover:text-[#F4F2ED] active:scale-90"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="pointer-events-auto flex items-center gap-1.5">
              {projects.map((p, idx) => {
                const active = idx === activeIdx;
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-current={active ? 'true' : undefined}
                    aria-label={`Walk to ${p.title}`}
                    onClick={() => handleJumpIndex(idx)}
                    className="group py-1.5 transition-transform duration-150 active:scale-95"
                  >
                    <span
                      className={`block h-[1.5px] transition-[width,background-color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                        active
                          ? 'w-6 bg-[#FF4D1C]'
                          : 'w-2.5 bg-white/[0.2] group-hover:bg-white/[0.5]'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </footer>
      )}

      <LabCaseStudy
        project={inspectedProject}
        projects={projects}
        onClose={handleCloseCaseStudy}
        onSelectProject={setInspectedProject}
        onTickSound={onTickSound}
      />
    </div>
  );
}
