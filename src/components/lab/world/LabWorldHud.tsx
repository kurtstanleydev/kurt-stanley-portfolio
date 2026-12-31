import type { RefObject } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Camera,
  Check,
  Copy,
  ExternalLink,
  Radio,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { safeHref } from '../../../utils/url';
import type {
  WorldCameraMode,
  WorldDistrictId,
  WorldEventNotice,
  WorldInputState,
  WorldMinimapBlip,
  WorldWaypoint,
  WorldZone,
} from './worldTypes';
import { WorldMinimap, WorldMobileControls } from './LabWorldHudPanels';

export interface LabWorldHudProps {
  initials: string;
  soundEnabled: boolean;
  cameraMode: WorldCameraMode;
  activeZone: WorldZone | null;
  activeWaypoint: WorldWaypoint | null;
  eventNotice: WorldEventNotice | null;
  copiedEmail: boolean;
  minimapBlips: WorldMinimapBlip[];
  speedLabelRef: RefObject<HTMLSpanElement | null>;
  mobileSpeedLabelRef: RefObject<HTMLSpanElement | null>;
  boostBarRef: RefObject<HTMLSpanElement | null>;
  carDotRef: RefObject<HTMLDivElement | null>;
  discoveryLabelRef: RefObject<HTMLSpanElement | null>;
  inputRef: RefObject<WorldInputState>;
  onToggleSound: () => void;
  onCycleCamera: () => void;
  onTriggerPulse: () => void;
  onTeleportDistrict: (district: WorldDistrictId) => void;
  onSelectBlipWaypoint: (blip: WorldMinimapBlip) => void;
  onClearWaypoint: () => void;
  onResetWorld: () => void;
  onActivateZone: (zone: WorldZone) => void;
  onBackToLab: () => void;
  onExitMinimal: () => void;
}

const CAMERA_LABELS: Record<WorldCameraMode, string> = {
  isometric: 'ISO',
  chase: 'CHASE',
  overview: 'TOP',
};

const DISTRICTS: Array<{ id: WorldDistrictId; label: string }> = [
  { id: 'projects', label: 'Works' },
  { id: 'stunt', label: 'Stunt' },
  { id: 'contact', label: 'Contact' },
];

export function LabWorldHud({
  initials,
  soundEnabled,
  cameraMode,
  activeZone,
  activeWaypoint,
  eventNotice,
  copiedEmail,
  minimapBlips,
  speedLabelRef,
  mobileSpeedLabelRef,
  boostBarRef,
  carDotRef,
  discoveryLabelRef,
  inputRef,
  onToggleSound,
  onCycleCamera,
  onTriggerPulse,
  onTeleportDistrict,
  onSelectBlipWaypoint,
  onClearWaypoint,
  onResetWorld,
  onActivateZone,
  onBackToLab,
  onExitMinimal,
}: LabWorldHudProps) {
  const liveDemoHref = activeZone?.project ? safeHref(activeZone.project.liveUrl) : null;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between select-none">
      {/* Top Minimal Architectural Bar */}
      <header
        className="pointer-events-auto flex h-14 items-center justify-between border-b border-white/[0.08] bg-[#07080d]/78 px-4 backdrop-blur-md md:h-16 md:px-10"
        style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
      >
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[#F4F2ED] text-[10px] font-bold tracking-tight text-[#070709]">
            {initials}
          </span>
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#C8C4BC] sm:text-[11px]">
            Proving Ground
          </span>
          <span
            ref={discoveryLabelRef}
            className="hidden font-mono text-[10px] uppercase tracking-[0.16em] text-[#7D7A74] tabular-nums lg:inline"
          >
            0/7 Works
          </span>
        </div>

        {/* Center District Quick-Jump Strip (Desktop) */}
        <nav aria-label="Proving Ground Sectors" className="hidden items-center gap-1 md:flex">
          {DISTRICTS.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => onTeleportDistrict(d.id)}
              className="rounded-md px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-[#9E9B94] transition-colors hover:bg-white/[0.06] hover:text-[#F4F2ED]"
            >
              {d.label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-1 sm:gap-1.5">
          <button
            type="button"
            onClick={onCycleCamera}
            title="Switch Camera View (C)"
            className="inline-flex h-8 items-center gap-1.5 rounded-md px-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#B5B1A9] transition-colors hover:bg-white/[0.06] hover:text-[#F4F2ED]"
          >
            <Camera className="h-3.5 w-3.5 text-[#FF4D1C]" aria-hidden="true" />
            <span>{CAMERA_LABELS[cameraMode]}</span>
          </button>

          <button
            type="button"
            onClick={onResetWorld}
            aria-label="Reset vehicle and blocks"
            title="Reset position & blocks (R)"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#A8A49C] transition-colors hover:bg-white/[0.06] hover:text-[#F4F2ED]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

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
            className="inline-flex h-8 items-center gap-1 rounded-md px-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#C8C4BC] transition-colors hover:bg-white/[0.06] hover:text-[#F4F2ED] sm:text-[11px]"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#FF4D1C]" aria-hidden="true" />
            <span>Lab</span>
          </button>

          <button
            type="button"
            onClick={onExitMinimal}
            className="hidden h-8 items-center rounded-md px-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[#8A8882] transition-colors hover:bg-white/[0.06] hover:text-[#F4F2ED] sm:inline-flex"
          >
            Minimal
          </button>
        </div>
      </header>

      {/* Mobile Compact Speed & Sector Bar pinned cleanly below Top Bar */}
      <div
        className="pointer-events-auto fixed inset-x-4 top-[64px] z-20 flex items-center justify-between md:hidden"
        style={{ marginTop: 'env(safe-area-inset-top, 0px)' }}
      >
        <div className="inline-flex items-baseline gap-1.5 rounded-md border border-white/[0.1] bg-[#08090f]/75 px-2.5 py-1 backdrop-blur-md">
          <span
            ref={mobileSpeedLabelRef}
            className="font-mono text-sm font-semibold text-[#F4F2ED] tabular-nums"
          >
            00
          </span>
          <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#8A8882]">
            KM/H
          </span>
        </div>

        <div className="flex items-center gap-1 rounded-md border border-white/[0.1] bg-[#08090f]/75 p-0.5 backdrop-blur-md">
          {DISTRICTS.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => onTeleportDistrict(d.id)}
              className="rounded px-2 py-1 font-mono text-[9px] uppercase tracking-[0.12em] text-[#C8C4BC] active:bg-white/[0.12]"
            >
              {d.label}
            </button>
          ))}
        </div>
      </div>

      {/* Subtle Editorial Event Micro-Banner */}
      {eventNotice && (
        <div
          key={eventNotice.id}
          className="pointer-events-none fixed top-[68px] left-1/2 z-30 -translate-x-1/2 md:top-[76px]"
        >
          <div className="inline-flex items-center gap-2 rounded-md border border-white/[0.12] bg-[#0b0c12]/88 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em] backdrop-blur-md">
            <span className="h-1.5 w-1.5 rounded-full bg-[#FF4D1C]" />
            <span className="text-[#FF4D1C]">{eventNotice.kicker}</span>
            <span className="text-white/25">·</span>
            <span className="text-[#F4F2ED]">{eventNotice.detail}</span>
          </div>
        </div>
      )}

      <WorldMinimap
        minimapBlips={minimapBlips}
        activeWaypoint={activeWaypoint}
        carDotRef={carDotRef}
        onSelectBlipWaypoint={onSelectBlipWaypoint}
        onClearWaypoint={onClearWaypoint}
      />

      {/* Interactive Zone Action Card */}
      {activeZone && (
        <div className="pointer-events-auto fixed inset-x-4 bottom-[154px] z-30 mx-auto max-w-md md:inset-x-auto md:bottom-8 md:left-1/2 md:w-[460px] md:-translate-x-1/2">
          <div className="rounded-lg border border-white/[0.14] bg-[#0b0c12]/94 p-3.5 shadow-2xl backdrop-blur-md">
            <div className="flex items-start gap-3">
              {activeZone.project?.imageUrl && (
                <img
                  src={activeZone.project.imageUrl}
                  alt={activeZone.label}
                  className="hidden h-16 w-24 shrink-0 rounded-md border border-white/[0.1] object-cover sm:block"
                />
              )}
              <div className="min-w-0 flex-1">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#9E9B94]">
                  <span
                    className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full align-middle"
                    style={{ backgroundColor: activeZone.colorHex }}
                  />
                  {activeZone.sublabel}
                </p>
                <h3 className="mt-0.5 truncate text-base font-semibold tracking-tight text-[#F4F2ED]">
                  {activeZone.label}
                </h3>
                {activeZone.project && (
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#A8A49C]">
                    {activeZone.project.summary}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] pt-2.5">
              <span className="hidden font-mono text-[10px] uppercase tracking-[0.14em] text-[#7D7A74] md:inline">
                Press <span className="text-[#F4F2ED]">E</span> to open
              </span>

              <div className="flex flex-1 items-center justify-end gap-2 md:flex-initial">
                {liveDemoHref && (
                  <a
                    href={liveDemoHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-md border border-white/[0.14] px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#D4D0C8] transition-colors hover:border-[#F4F2ED] hover:text-white"
                  >
                    <span>Live</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                )}

                <button
                  type="button"
                  onClick={() => onActivateZone(activeZone)}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#FF4D1C] px-3 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#070709] transition-colors hover:bg-[#F4F2ED]"
                >
                  {activeZone.kind === 'email' ? (
                    copiedEmail ? (
                      <>
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Copy</span>
                      </>
                    )
                  ) : activeZone.kind === 'project' ? (
                    <>
                      <span>Inspect Case</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </>
                  ) : (
                    <>
                      <span>Open</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Desktop Telemetry + Controls Legend */}
      <footer className="hidden items-end justify-between px-10 pb-7 md:flex">
        <div className="pointer-events-auto flex items-center gap-4 rounded-lg border border-white/[0.08] bg-[#08090e]/78 px-4 py-2.5 backdrop-blur-md">
          <div>
            <span
              ref={speedLabelRef}
              className="block font-mono text-2xl leading-none font-semibold text-[#F4F2ED] tabular-nums"
            >
              00
            </span>
            <span className="mt-1 block font-mono text-[9px] uppercase tracking-[0.18em] text-[#7D7A74]">
              KM / H
            </span>
          </div>
          <span className="h-7 w-px bg-white/[0.1]" aria-hidden="true" />
          <div className="w-24">
            <div className="mb-1.5 flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.16em] text-[#8A8882]">
              <span>Boost</span>
              <span className="text-[#FF4D1C]">Shift</span>
            </div>
            <div className="h-1 w-full overflow-hidden rounded-full bg-white/[0.1]">
              <span
                ref={boostBarRef}
                className="block h-full origin-left bg-[#FF4D1C]"
                style={{ transform: 'scaleX(1)' }}
              />
            </div>
          </div>
          <span className="h-7 w-px bg-white/[0.1]" aria-hidden="true" />
          <button
            type="button"
            onClick={onTriggerPulse}
            title="Emit Shockwave Pulse (H)"
            className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.1] px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#D4D0C8] transition-colors hover:border-[#FF4D1C] hover:text-white"
          >
            <Radio className="h-3.5 w-3.5 text-[#FF4D1C]" aria-hidden="true" />
            <span>Pulse</span>
          </button>
        </div>

        <div className="rounded-lg border border-white/[0.08] bg-[#08090e]/74 px-3.5 py-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#9E9B94] backdrop-blur-md">
          <span className="text-[#F4F2ED]">WASD</span> Drive
          <span className="mx-2 text-white/20">·</span>
          <span className="text-[#F4F2ED]">Space</span> Drift
          <span className="mx-2 text-white/20">·</span>
          <span className="text-[#F4F2ED]">Shift</span> Boost
          <span className="mx-2 text-white/20">·</span>
          <span className="text-[#F4F2ED]">H</span> Pulse
          <span className="mx-2 text-white/20">·</span>
          <span className="text-[#F4F2ED]">C</span> Cam
          <span className="mx-2 text-white/20">·</span>
          <span className="text-[#F4F2ED]">R</span> Reset
        </div>
      </footer>

      <WorldMobileControls inputRef={inputRef} onTriggerPulse={onTriggerPulse} />
    </div>
  );
}
