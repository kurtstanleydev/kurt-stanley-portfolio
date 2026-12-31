import { useCallback, useRef, type RefObject } from 'react';
import { Flame, Radio } from 'lucide-react';
import type { WorldInputState, WorldMinimapBlip, WorldWaypoint } from './worldTypes';

export interface WorldMinimapProps {
  minimapBlips: WorldMinimapBlip[];
  activeWaypoint: WorldWaypoint | null;
  carDotRef: RefObject<HTMLDivElement | null>;
  onSelectBlipWaypoint: (blip: WorldMinimapBlip) => void;
  onClearWaypoint: () => void;
}

export function WorldMinimap({
  minimapBlips,
  activeWaypoint,
  carDotRef,
  onSelectBlipWaypoint,
  onClearWaypoint,
}: WorldMinimapProps) {
  return (
    <div className="pointer-events-auto fixed top-[74px] right-4 z-20 hidden w-[132px] overflow-hidden rounded-lg border border-white/[0.1] bg-[#090a0f]/82 backdrop-blur-md sm:block md:top-20 md:right-10">
      <div className="relative h-[132px] w-[132px]">
        <div
          className="absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.08) 1px, transparent 1px)',
            backgroundSize: '22px 22px',
          }}
        />
        {minimapBlips.map((blip) => {
          const leftPct = 50 + (blip.x / 54) * 44;
          const topPct = 50 + (blip.z / 54) * 44;
          const isSelected = activeWaypoint?.id === blip.id;
          const dotColor =
            blip.kind === 'project'
              ? 'bg-[#F4F2ED]'
              : blip.kind === 'ramp'
                ? 'bg-[#FF4D1C]'
                : blip.kind === 'totem'
                  ? 'bg-[#10B981]'
                  : 'bg-[#60A5FA]';
          return (
            <button
              key={blip.id}
              type="button"
              title={`Guide to ${blip.label}`}
              onClick={() => onSelectBlipWaypoint(blip)}
              style={{ left: `${leftPct}%`, top: `${topPct}%` }}
              className={`absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full transition-transform hover:scale-150 ${
                isSelected ? 'ring-2 ring-[#FF4D1C]' : ''
              }`}
            >
              <span className={`mx-auto block h-1.5 w-1.5 rounded-full ${dotColor}`} />
            </button>
          );
        })}

        <div
          ref={carDotRef}
          className="pointer-events-none absolute top-1/2 left-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2"
        >
          <span className="block h-full w-full rounded-full bg-[#FF4D1C] ring-2 ring-[#FF4D1C]/40" />
        </div>

        <span className="pointer-events-none absolute bottom-1.5 left-2 font-mono text-[8px] uppercase tracking-[0.16em] text-[#7D7A74]">
          N ↑
        </span>
      </div>

      {activeWaypoint ? (
        <button
          type="button"
          onClick={onClearWaypoint}
          className="flex w-full items-center justify-between border-t border-white/[0.08] px-2 py-1 font-mono text-[8px] uppercase tracking-[0.14em] text-[#FF4D1C] hover:bg-white/[0.05]"
        >
          <span className="truncate">{activeWaypoint.label}</span>
          <span className="ml-1 text-[#8A8882]">×</span>
        </button>
      ) : (
        <div className="border-t border-white/[0.08] px-2 py-1 text-center font-mono text-[8px] uppercase tracking-[0.14em] text-[#7D7A74]">
          Click dot to guide
        </div>
      )}
    </div>
  );
}

export interface WorldMobileControlsProps {
  inputRef: RefObject<WorldInputState>;
  onTriggerPulse: () => void;
}

export function WorldMobileControls({
  inputRef,
  onTriggerPulse,
}: WorldMobileControlsProps) {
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
        className="pointer-events-auto relative flex h-[114px] w-[114px] touch-none items-center justify-center rounded-full border border-white/[0.14] bg-[#0b0c12]/72 backdrop-blur-md"
        aria-label="Drive joystick"
      >
        <div className="h-10 w-10 rounded-full border border-white/[0.08]" />
        <div
          ref={stickKnobRef}
          className="absolute h-11 w-11 rounded-full border border-white/25 bg-[#F4F2ED]/92 shadow-lg"
        />
      </div>

      <div className="pointer-events-auto flex items-end gap-2">
        <button
          type="button"
          onClick={onTriggerPulse}
          aria-label="Emit shockwave pulse"
          className="flex h-12 w-12 touch-none items-center justify-center rounded-lg border border-white/[0.14] bg-[#0b0c12]/80 text-[#FF4D1C] backdrop-blur-md active:scale-95 active:border-[#FF4D1C]"
        >
          <Radio className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onPointerDown={() => setMobileFlag('drift', true)}
          onPointerUp={() => setMobileFlag('drift', false)}
          onPointerCancel={() => setMobileFlag('drift', false)}
          onPointerLeave={() => setMobileFlag('drift', false)}
          className="flex h-14 w-14 touch-none items-center justify-center rounded-lg border border-white/[0.14] bg-[#0b0c12]/80 font-mono text-[10px] uppercase tracking-[0.12em] text-[#D4D0C8] backdrop-blur-md active:border-[#F4F2ED] active:bg-white/[0.12]"
        >
          Drift
        </button>
        <button
          type="button"
          onPointerDown={() => setMobileFlag('boost', true)}
          onPointerUp={() => setMobileFlag('boost', false)}
          onPointerCancel={() => setMobileFlag('boost', false)}
          onPointerLeave={() => setMobileFlag('boost', false)}
          className="flex h-16 w-16 touch-none flex-col items-center justify-center gap-0.5 rounded-lg border border-[#FF4D1C]/70 bg-[#FF4D1C]/92 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#070709] active:scale-95"
        >
          <Flame className="h-4 w-4" aria-hidden="true" />
          <span>Boost</span>
        </button>
      </div>
    </div>
  );
}
