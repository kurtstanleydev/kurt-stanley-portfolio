import { useCallback, useRef, type RefObject } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Copy,
  Flame,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { WorldInputState, WorldMinimapBlip, WorldZone } from './worldTypes';

export interface LabWorldHudProps {
  initials: string;
  soundEnabled: boolean;
  activeZone: WorldZone | null;
  copiedEmail: boolean;
  minimapBlips: WorldMinimapBlip[];
  speedLabelRef: RefObject<HTMLSpanElement | null>;
  boostBarRef: RefObject<HTMLSpanElement | null>;
  carDotRef: RefObject<HTMLDivElement | null>;
  inputRef: RefObject<WorldInputState>;
  onToggleSound: () => void;
  onResetWorld: () => void;
  onActivateZone: (zone: WorldZone) => void;
  onBackToLab: () => void;
  onExitMinimal: () => void;
}

export function LabWorldHud({
  initials,
  soundEnabled,
  activeZone,
  copiedEmail,
  minimapBlips,
  speedLabelRef,
  boostBarRef,
  carDotRef,
  inputRef,
  onToggleSound,
  onResetWorld,
  onActivateZone,
  onBackToLab,
  onExitMinimal,
}: LabWorldHudProps) {
  const stickBaseRef = useRef<HTMLDivElement>(null);
  const stickKnobRef = useRef<HTMLDivElement>(null);
  const activePointerIdRef = useRef<number | null>(null);

  const updateStickFromClient = useCallback(
    (clientX: number, clientY: number) => {
      const base = stickBaseRef.current;
      const knob = stickKnobRef.current;
      if (!base || !knob || !inputRef.current) return;
      const rect = base.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const maxR = rect.width * 0.36;
      const rawX = clientX - cx;
      const rawY = clientY - cy;
      const dist = Math.hypot(rawX, rawY);
      const clamped = dist > maxR ? maxR / dist : 1;
      const dx = rawX * clamped;
      const dy = rawY * clamped;

      knob.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
      inputRef.current.steer = -(dx / maxR);
      inputRef.current.throttle = -(dy / maxR);
    },
    [inputRef]
  );

  const resetStick = useCallback(() => {
    activePointerIdRef.current = null;
    if (stickKnobRef.current) {
      stickKnobRef.current.style.transform = 'translate3d(0, 0, 0)';
    }
    if (inputRef.current) {
      inputRef.current.steer = 0;
      inputRef.current.throttle = 0;
    }
  }, [inputRef]);

  const handleStickDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      e.currentTarget.setPointerCapture(e.pointerId);
      activePointerIdRef.current = e.pointerId;
      updateStickFromClient(e.clientX, e.clientY);
    },
    [updateStickFromClient]
  );

  const handleStickMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (activePointerIdRef.current !== e.pointerId) return;
      updateStickFromClient(e.clientX, e.clientY);
    },
    [updateStickFromClient]
  );

  const handleStickUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (activePointerIdRef.current !== e.pointerId) return;
      resetStick();
    },
    [resetStick]
  );

  const setMobileFlag = useCallback(
    (key: 'boost' | 'drift', value: boolean) => {
      if (inputRef.current) inputRef.current[key] = value;
    },
    [inputRef]
  );

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between select-none">
      {/* Top Minimal Architectural Bar */}
      <header
        className="pointer-events-auto flex h-14 items-center justify-between border-b border-white/[0.08] bg-[#07080c]/75 px-4 backdrop-blur-md md:h-16 md:px-10"
        style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
      >
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[#F4F2ED] text-[10px] font-bold tracking-tight text-[#070709]">
            {initials}
          </span>
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#C8C4BC] sm:text-[11px]">
            Proving Ground
          </span>
          <span className="hidden font-mono text-[10px] uppercase tracking-[0.16em] text-[#FF4D1C] sm:inline">
            // 06
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onResetWorld}
            aria-label="Reset vehicle and blocks"
            title="Reset position & blocks (R)"
            className="inline-flex h-9 w-9 items-center justify-center rounded-md text-[#A8A49C] transition-colors hover:bg-white/[0.06] hover:text-[#F4F2ED]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            aria-pressed={soundEnabled}
            aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}
            title={soundEnabled ? 'Sound On' : 'Sound Off'}
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-md text-[#A8A49C] transition-colors hover:bg-white/[0.06] hover:text-[#F4F2ED]"
          >
            {soundEnabled ? (
              <>
                <Volume2 className="h-4 w-4 text-[#F4F2ED]" aria-hidden="true" />
                <span
                  className="absolute top-2 right-2 h-1.5 w-1.5 rounded-full bg-[#FF4D1C]"
                  aria-hidden="true"
                />
              </>
            ) : (
              <VolumeX className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <span className="mx-1 h-4 w-px bg-white/[0.12]" aria-hidden="true" />

          <button
            type="button"
            onClick={onBackToLab}
            className="inline-flex h-9 items-center gap-1.5 rounded-md px-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#C8C4BC] transition-colors hover:bg-white/[0.06] hover:text-[#F4F2ED] sm:px-2.5 sm:text-[11px]"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#FF4D1C]" aria-hidden="true" />
            <span>Lab</span>
          </button>

          <button
            type="button"
            onClick={onExitMinimal}
            className="hidden h-9 items-center rounded-md px-2.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[#8A8882] transition-colors hover:bg-white/[0.06] hover:text-[#F4F2ED] sm:inline-flex"
          >
            Minimal
          </button>
        </div>
      </header>

      {/* Top-Right Compact Proving Ground Radar Minimap */}
      <div className="pointer-events-none fixed top-[70px] right-4 z-20 hidden h-[118px] w-[118px] overflow-hidden rounded-lg border border-white/[0.1] bg-[#090a0f]/80 backdrop-blur-md sm:block md:top-20 md:right-10">
        <div
          className="absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.08) 1px, transparent 1px)',
            backgroundSize: '20px 20px',
          }}
        />
        {minimapBlips.map((blip) => {
          const leftPct = 50 + (blip.x / 54) * 44;
          const topPct = 50 + (blip.z / 54) * 44;
          const dotColor =
            blip.kind === 'project'
              ? 'bg-[#F4F2ED]'
              : blip.kind === 'ramp'
                ? 'bg-[#FF4D1C]'
                : 'bg-[#60A5FA]';
          return (
            <span
              key={blip.id}
              style={{ left: `${leftPct}%`, top: `${topPct}%` }}
              className={`absolute h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full ${dotColor}`}
            />
          );
        })}
        {/* Live Rover Marker updated directly via ref */}
        <div
          ref={carDotRef}
          className="absolute top-1/2 left-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2"
        >
          <span className="block h-full w-full rounded-full bg-[#FF4D1C] ring-2 ring-[#FF4D1C]/40" />
        </div>
        <span className="absolute bottom-1 left-1.5 font-mono text-[8px] uppercase tracking-[0.16em] text-[#7D7A74]">
          N ↑
        </span>
      </div>

      {/* Interactive Zone Action Card (Appears when Rover Parks on a Billboard or Contact Pad) */}
      {activeZone && (
        <div className="pointer-events-auto fixed inset-x-4 bottom-[168px] z-30 mx-auto max-w-md md:inset-x-auto md:bottom-8 md:left-1/2 md:w-[420px] md:-translate-x-1/2">
          <div className="rounded-lg border border-white/[0.14] bg-[#0b0c12]/92 p-4 shadow-2xl backdrop-blur-md">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#9E9B94]">
                  <span
                    className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full align-middle"
                    style={{ backgroundColor: activeZone.colorHex }}
                  />
                  {activeZone.sublabel}
                </p>
                <h3 className="mt-1 truncate text-base font-semibold tracking-tight text-[#F4F2ED]">
                  {activeZone.label}
                </h3>
                {activeZone.project && (
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#A8A49C]">
                    {activeZone.project.summary}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => onActivateZone(activeZone)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-[#FF4D1C] px-3.5 py-2 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#070709] transition-colors hover:bg-[#F4F2ED]"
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
                    <span>Inspect</span>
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
            <p className="mt-2.5 hidden font-mono text-[10px] uppercase tracking-[0.14em] text-[#7D7A74] md:block">
              Press <span className="text-[#F4F2ED]">E</span> or <span className="text-[#F4F2ED]">Enter</span> to open
            </p>
          </div>
        </div>
      )}

      {/* Bottom Desktop Telemetry + Controls Legend */}
      <footer className="hidden items-end justify-between px-10 pb-7 md:flex">
        <div className="pointer-events-auto flex items-center gap-5 rounded-lg border border-white/[0.08] bg-[#08090e]/75 px-4 py-2.5 backdrop-blur-md">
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
        </div>

        <div className="rounded-lg border border-white/[0.08] bg-[#08090e]/70 px-3.5 py-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#9E9B94] backdrop-blur-md">
          <span className="text-[#F4F2ED]">WASD / Arrows</span> Drive
          <span className="mx-2 text-white/20">·</span>
          <span className="text-[#F4F2ED]">Space</span> Drift
          <span className="mx-2 text-white/20">·</span>
          <span className="text-[#F4F2ED]">Shift</span> Boost
          <span className="mx-2 text-white/20">·</span>
          <span className="text-[#F4F2ED]">R</span> Reset
        </div>
      </footer>

      {/* Mobile Touch Controls (Left Analog Stick + Right Boost/Drift Pads) */}
      <div
        className="pointer-events-none flex items-end justify-between px-5 pb-5 md:hidden"
        style={{ paddingBottom: 'calc(18px + env(safe-area-inset-bottom, 0px))' }}
      >
        <div
          ref={stickBaseRef}
          onPointerDown={handleStickDown}
          onPointerMove={handleStickMove}
          onPointerUp={handleStickUp}
          onPointerCancel={handleStickUp}
          className="pointer-events-auto relative flex h-[116px] w-[116px] touch-none items-center justify-center rounded-full border border-white/[0.14] bg-[#0b0c12]/70 backdrop-blur-md"
          aria-label="Drive joystick"
        >
          <div className="h-10 w-10 rounded-full border border-white/[0.08]" />
          <div
            ref={stickKnobRef}
            className="absolute h-11 w-11 rounded-full border border-white/25 bg-[#F4F2ED]/90 shadow-lg"
          />
        </div>

        <div className="pointer-events-auto flex items-center gap-2.5">
          <button
            type="button"
            onPointerDown={() => setMobileFlag('drift', true)}
            onPointerUp={() => setMobileFlag('drift', false)}
            onPointerCancel={() => setMobileFlag('drift', false)}
            onPointerLeave={() => setMobileFlag('drift', false)}
            className="flex h-14 w-16 touch-none items-center justify-center rounded-lg border border-white/[0.14] bg-[#0b0c12]/80 font-mono text-[10px] uppercase tracking-[0.14em] text-[#D4D0C8] backdrop-blur-md active:border-[#F4F2ED] active:bg-white/[0.12]"
          >
            Drift
          </button>
          <button
            type="button"
            onPointerDown={() => setMobileFlag('boost', true)}
            onPointerUp={() => setMobileFlag('boost', false)}
            onPointerCancel={() => setMobileFlag('boost', false)}
            onPointerLeave={() => setMobileFlag('boost', false)}
            className="flex h-16 w-16 touch-none flex-col items-center justify-center gap-0.5 rounded-lg border border-[#FF4D1C]/70 bg-[#FF4D1C]/90 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#070709] active:scale-95"
          >
            <Flame className="h-4 w-4" aria-hidden="true" />
            <span>Boost</span>
          </button>
        </div>
      </div>
    </div>
  );
}
