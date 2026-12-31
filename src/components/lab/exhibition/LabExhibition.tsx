import { useCallback, useState } from 'react';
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

export interface LabExhibitionProps {
  data: PortfolioData;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onBackToLab: () => void;
  onExitMinimal: () => void;
}

export function LabExhibition({
  data,
  soundEnabled,
  onToggleSound,
  onBackToLab,
  onExitMinimal,
}: LabExhibitionProps) {
  const projects = data.projects;
  const [focusedIdx, setFocusedIdx] = useState(0);
  const [hoveredIdx, setHoveredIdx] = useState(-1);
  const [inspectedProject, setInspectedProject] = useState<ProjectItem | null>(null);
  const [requestedIndex, setRequestedIndex] = useState<{ index: number; nonce: number } | null>(
    null
  );
  const [requestedStep, setRequestedStep] = useState<{ dir: -1 | 1; nonce: number } | null>(null);

  const activeIdx = hoveredIdx >= 0 ? hoveredIdx : focusedIdx;
  const activeProject = projects[activeIdx] ?? projects[0];

  const handleJumpIndex = useCallback((index: number) => {
    setRequestedIndex((prev) => ({ index, nonce: (prev?.nonce ?? 0) + 1 }));
  }, []);

  const handleStep = useCallback((dir: -1 | 1) => {
    setRequestedStep((prev) => ({ dir, nonce: (prev?.nonce ?? 0) + 1 }));
  }, []);

  const idxDisplay = `${String(activeIdx + 1).padStart(2, '0')} / ${String(projects.length).padStart(2, '0')}`;

  return (
    <div
      className="lab-world-shell fixed inset-0 z-50 overflow-hidden bg-[#040508] text-[#F4F2ED]"
      aria-label="KST Spatial Exhibition — Infinite 3D Gallery"
    >
      <LabExhibitionCanvas
        projects={projects}
        paused={Boolean(inspectedProject)}
        soundEnabled={soundEnabled}
        requestedIndex={requestedIndex}
        requestedStep={requestedStep}
        onFocusIndexChange={setFocusedIdx}
        onHoverIndexChange={setHoveredIdx}
        onInspectProject={setInspectedProject}
        onBackToLab={onBackToLab}
      />

      {/* Whisper-Minimal Gallery Header (matches concept art top center emblem + quiet right actions) */}
      <header
        className="pointer-events-none fixed inset-x-0 top-0 z-20 flex h-16 items-center justify-between px-4 md:px-10"
        style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
      >
        <div className="pointer-events-auto flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-[#8A8882] tabular-nums">
          <span>{idxDisplay}</span>
        </div>

        <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.24em] text-[#B8B4AC] sm:text-[11px]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#FF4D1C]" aria-hidden="true" />
          <span>{data.profile.initials} // Exhibition</span>
        </div>

        <div className="pointer-events-auto flex items-center gap-1 sm:gap-1.5">
          <button
            type="button"
            onClick={onToggleSound}
            aria-pressed={soundEnabled}
            aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}
            title={soundEnabled ? 'Sound On' : 'Sound Off'}
            className="relative inline-flex h-8 w-8 items-center justify-center rounded-md text-[#8A8882] transition-colors hover:bg-white/[0.06] hover:text-[#F4F2ED]"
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
            className="inline-flex h-8 items-center gap-1.5 rounded-md px-2 font-mono text-[10px] uppercase tracking-[0.16em] text-[#B8B4AC] transition-colors hover:bg-white/[0.06] hover:text-[#F4F2ED]"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#FF4D1C]" aria-hidden="true" />
            <span>Lab</span>
          </button>

          <button
            type="button"
            onClick={onExitMinimal}
            className="hidden h-8 items-center rounded-md px-2 font-mono text-[10px] uppercase tracking-[0.16em] text-[#7D7A74] transition-colors hover:bg-white/[0.06] hover:text-[#F4F2ED] sm:inline-flex"
          >
            Minimal
          </button>
        </div>
      </header>

      {/* Whisper-Quiet Floating Footer — zero chunky button chrome blocking the wet basalt floor */}
      {activeProject && !inspectedProject && (
        <footer
          className="pointer-events-none fixed inset-x-0 bottom-0 z-20 px-4 pb-6 md:px-10 md:pb-7"
          style={{ paddingBottom: 'calc(22px + env(safe-area-inset-bottom, 0px))' }}
        >
          <div className="mx-auto flex max-w-[1320px] flex-col items-center gap-2.5 text-center">
            <div className="pointer-events-auto flex items-center gap-3">
              <button
                type="button"
                onClick={() => handleStep(-1)}
                aria-label="Glide left"
                className="inline-flex h-7 w-7 items-center justify-center rounded text-[#8A8882] transition-colors hover:text-[#F4F2ED]"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => setInspectedProject(activeProject)}
                className="group inline-flex max-w-[74vw] items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-[#E6E3DC] transition-colors hover:text-[#FF4D1C] md:max-w-[520px]"
              >
                <span className="truncate">{activeProject.title}</span>
                <ArrowUpRight
                  className="h-3.5 w-3.5 shrink-0 text-[#FF4D1C] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </button>

              <button
                type="button"
                onClick={() => handleStep(1)}
                aria-label="Glide right"
                className="inline-flex h-7 w-7 items-center justify-center rounded text-[#8A8882] transition-colors hover:text-[#F4F2ED]"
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
                    aria-label={`Focus ${p.title}`}
                    onClick={() => handleJumpIndex(idx)}
                    className="group py-1.5"
                  >
                    <span
                      className={`block h-[1.5px] transition-all duration-300 ${
                        active
                          ? 'w-6 bg-[#FF4D1C]'
                          : 'w-2.5 bg-white/[0.2] group-hover:bg-white/[0.5]'
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            <p className="font-mono text-[9px] uppercase tracking-[0.26em] text-[#7D7A74]">
              Drag to glide · Click to inspect
            </p>
          </div>
        </footer>
      )}

      <LabCaseStudy
        project={inspectedProject}
        projects={projects}
        onClose={() => setInspectedProject(null)}
        onSelectProject={setInspectedProject}
      />
    </div>
  );
}
