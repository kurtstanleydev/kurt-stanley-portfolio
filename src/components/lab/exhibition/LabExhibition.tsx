import { useCallback, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { PortfolioData, ProjectItem } from '../../../data/portfolio';
import { safeHref } from '../../../utils/url';
import { LabCaseStudy } from '../LabCaseStudy';
import { LabExhibitionCanvas } from './LabExhibitionCanvas';
import { EXHIBITION_MOOD_COLORS } from './exhibitionScene';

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
  const [inspectedProject, setInspectedProject] = useState<ProjectItem | null>(null);
  const [requestedIndex, setRequestedIndex] = useState<{ index: number; nonce: number } | null>(
    null
  );
  const [requestedStep, setRequestedStep] = useState<{ dir: -1 | 1; nonce: number } | null>(null);

  const focusedProject = projects[focusedIdx] ?? projects[0];
  const moodHex = EXHIBITION_MOOD_COLORS[focusedIdx % EXHIBITION_MOOD_COLORS.length];
  const liveHref = focusedProject ? safeHref(focusedProject.liveUrl) : null;

  const handleJumpIndex = useCallback((index: number) => {
    setRequestedIndex((prev) => ({ index, nonce: (prev?.nonce ?? 0) + 1 }));
  }, []);

  const handleStep = useCallback((dir: -1 | 1) => {
    setRequestedStep((prev) => ({ dir, nonce: (prev?.nonce ?? 0) + 1 }));
  }, []);

  const idxDisplay = `${String(focusedIdx + 1).padStart(2, '0')} / ${String(projects.length).padStart(2, '0')}`;

  return (
    <div
      className="lab-world-shell fixed inset-0 z-50 overflow-hidden bg-[#050508] text-[#F4F2ED]"
      aria-label="KST Spatial Exhibition — Infinite 3D Gallery"
    >
      <LabExhibitionCanvas
        projects={projects}
        paused={Boolean(inspectedProject)}
        soundEnabled={soundEnabled}
        requestedIndex={requestedIndex}
        requestedStep={requestedStep}
        onFocusIndexChange={setFocusedIdx}
        onInspectProject={setInspectedProject}
        onBackToLab={onBackToLab}
      />

      {/* Subtle gallery edge vignette keeping top & bottom chrome razor-legible without dimming floor reflections */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-10"
        style={{
          background:
            'linear-gradient(180deg, rgba(5,5,8,0.68) 0%, transparent 16%, transparent 80%, rgba(5,5,8,0.88) 100%)',
        }}
      />

      {/* Minimal Luxury Top Chrome */}
      <header
        className="fixed inset-x-0 top-0 z-20 flex h-14 items-center justify-between px-4 md:h-16 md:px-10"
        style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
      >
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[#F4F2ED] text-[10px] font-bold tracking-tight text-[#070709]">
            {data.profile.initials}
          </span>
          <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#C8C4BC] sm:text-[11px]">
            Exhibition
          </span>
          <span className="h-3 w-px bg-white/[0.14]" aria-hidden="true" />
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#8A8882] tabular-nums">
            {idxDisplay}
          </span>
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5">
          <button
            type="button"
            onClick={onToggleSound}
            aria-pressed={soundEnabled}
            aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}
            title={soundEnabled ? 'Sound On' : 'Sound Off'}
            className="relative inline-flex h-8 w-8 items-center justify-center rounded-md text-[#A8A49C] transition-colors hover:bg-white/[0.06] hover:text-[#F4F2ED]"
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

          <span className="mx-1 h-4 w-px bg-white/[0.12]" aria-hidden="true" />

          <button
            type="button"
            onClick={onBackToLab}
            className="inline-flex h-8 items-center gap-1.5 rounded-md px-2 font-mono text-[10px] uppercase tracking-[0.15em] text-[#C8C4BC] transition-colors hover:bg-white/[0.06] hover:text-[#F4F2ED] sm:text-[11px]"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#FF4D1C]" aria-hidden="true" />
            <span>Lab</span>
          </button>

          <button
            type="button"
            onClick={onExitMinimal}
            className="hidden h-8 items-center rounded-md px-2 font-mono text-[11px] uppercase tracking-[0.15em] text-[#8A8882] transition-colors hover:bg-white/[0.06] hover:text-[#F4F2ED] sm:inline-flex"
          >
            Minimal
          </button>
        </div>
      </header>

      {/* Whisper-Slim Bottom Architectural Gallery Rail (leaves wet-floor reflections 100% open) */}
      {focusedProject && !inspectedProject && (
        <footer
          className="pointer-events-none fixed inset-x-0 bottom-0 z-20 px-4 pb-5 md:px-10 md:pb-7"
          style={{ paddingBottom: 'calc(20px + env(safe-area-inset-bottom, 0px))' }}
        >
          <div className="mx-auto flex max-w-[1360px] flex-col gap-3 md:flex-row md:items-end md:justify-between">
            {/* Left: Focused Work Identity */}
            <div className="min-w-0 text-center md:max-w-[420px] md:text-left">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#8A8882]">
                <span
                  className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full align-middle"
                  style={{ backgroundColor: moodHex }}
                />
                {String(focusedIdx + 1).padStart(2, '0')} · {focusedProject.category} ·{' '}
                <span className="tabular-nums">{focusedProject.year}</span>
              </p>
              <h2 className="mt-1 truncate text-base font-semibold tracking-[-0.02em] text-[#F4F2ED] md:text-lg">
                {focusedProject.title}
              </h2>
            </div>

            {/* Center: Hairline Index Scrubber */}
            <div className="pointer-events-auto flex flex-col items-center">
              <div className="flex items-center gap-1.5">
                {projects.map((p, idx) => {
                  const active = idx === focusedIdx;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      aria-label={`Focus ${p.title}`}
                      onClick={() => handleJumpIndex(idx)}
                      className="group py-2"
                    >
                      <span
                        className={`block h-[2px] transition-all duration-300 ${
                          active
                            ? 'w-7 bg-[#FF4D1C]'
                            : 'w-3 bg-white/[0.22] group-hover:bg-white/[0.55]'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
              <p className="hidden font-mono text-[9px] uppercase tracking-[0.22em] text-[#6E6C66] md:block">
                Drag or scroll to glide · Click plate to inspect
              </p>
            </div>

            {/* Right: Minimal Controls */}
            <div className="pointer-events-auto flex items-center justify-center gap-2 md:justify-end">
              <button
                type="button"
                onClick={() => handleStep(-1)}
                aria-label="Previous work"
                className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-white/[0.1] bg-[#0a0b10]/70 text-[#C8C4BC] backdrop-blur-md transition-colors hover:border-white/30 hover:text-white"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => setInspectedProject(focusedProject)}
                className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#F4F2ED] px-3.5 font-mono text-[10px] font-semibold uppercase tracking-[0.15em] text-[#070709] transition-colors hover:bg-[#FF4D1C]"
              >
                <span>Inspect</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>

              {liveHref && (
                <a
                  href={liveHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 items-center gap-1 rounded-md border border-white/[0.14] bg-[#0a0b10]/70 px-3 font-mono text-[10px] uppercase tracking-[0.14em] text-[#D4D0C8] backdrop-blur-md transition-colors hover:border-[#F4F2ED] hover:text-white"
                >
                  <span>Live</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              )}

              <button
                type="button"
                onClick={() => handleStep(1)}
                aria-label="Next work"
                className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-white/[0.1] bg-[#0a0b10]/70 text-[#C8C4BC] backdrop-blur-md transition-colors hover:border-white/30 hover:text-white"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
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
