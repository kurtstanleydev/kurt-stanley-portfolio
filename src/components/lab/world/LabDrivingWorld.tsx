import { useCallback, useEffect, useRef, useState } from 'react';
import type { PortfolioData, ProjectItem } from '../../../data/portfolio';
import { LabCaseStudy } from '../LabCaseStudy';
import { LabWorldCanvas } from './LabWorldCanvas';
import { LabWorldHud } from './LabWorldHud';
import type {
  WorldHudTelemetry,
  WorldInputState,
  WorldMinimapBlip,
  WorldZone,
} from './worldTypes';

export interface LabDrivingWorldProps {
  data: PortfolioData;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onBackToLab: () => void;
  onExitMinimal: () => void;
  onCopyChime?: () => void;
}

export function LabDrivingWorld({
  data,
  soundEnabled,
  onToggleSound,
  onBackToLab,
  onExitMinimal,
  onCopyChime,
}: LabDrivingWorldProps) {
  const inputRef = useRef<WorldInputState>({
    throttle: 0,
    steer: 0,
    boost: false,
    drift: false,
  });

  const keysRef = useRef<Set<string>>(new Set());
  const speedLabelRef = useRef<HTMLSpanElement>(null);
  const boostBarRef = useRef<HTMLSpanElement>(null);
  const carDotRef = useRef<HTMLDivElement>(null);

  const [activeZone, setActiveZone] = useState<WorldZone | null>(null);
  const [minimapBlips, setMinimapBlips] = useState<WorldMinimapBlip[]>([]);
  const [inspectedProject, setInspectedProject] = useState<ProjectItem | null>(null);
  const [resetNonce, setResetNonce] = useState(0);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const activeZoneRef = useRef<WorldZone | null>(null);
  activeZoneRef.current = activeZone;
  const inspectedProjectRef = useRef<ProjectItem | null>(null);
  inspectedProjectRef.current = inspectedProject;

  const syncKeyboardInput = useCallback(() => {
    const keys = keysRef.current;
    const up = keys.has('KeyW') || keys.has('ArrowUp');
    const down = keys.has('KeyS') || keys.has('ArrowDown');
    const left = keys.has('KeyA') || keys.has('ArrowLeft');
    const right = keys.has('KeyD') || keys.has('ArrowRight');

    inputRef.current.throttle = (up ? 1 : 0) - (down ? 1 : 0);
    inputRef.current.steer = (left ? 1 : 0) - (right ? 1 : 0);
    inputRef.current.boost = keys.has('ShiftLeft') || keys.has('ShiftRight');
    inputRef.current.drift = keys.has('Space');
  }, []);

  const handleActivateZone = useCallback(
    async (zone: WorldZone) => {
      if (zone.kind === 'project' && zone.project) {
        keysRef.current.clear();
        syncKeyboardInput();
        setInspectedProject(zone.project);
        return;
      }
      if (zone.kind === 'email') {
        try {
          await navigator.clipboard.writeText(data.contact.email);
          setCopiedEmail(true);
          onCopyChime?.();
          window.setTimeout(() => setCopiedEmail(false), 2200);
        } catch {
          window.location.href = `mailto:${data.contact.email}`;
        }
        return;
      }
      if ((zone.kind === 'github' || zone.kind === 'linkedin') && zone.href) {
        window.open(zone.href, '_blank', 'noopener,noreferrer');
        return;
      }
      if (zone.kind === 'lab') {
        onBackToLab();
      }
    },
    [data.contact.email, onBackToLab, onCopyChime, syncKeyboardInput]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (inspectedProjectRef.current) {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          setInspectedProject(null);
        }
        return;
      }

      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onBackToLab();
        return;
      }

      if (e.code === 'KeyR') {
        e.preventDefault();
        setResetNonce((n) => n + 1);
        return;
      }

      if ((e.code === 'KeyE' || e.code === 'Enter') && activeZoneRef.current) {
        e.preventDefault();
        void handleActivateZone(activeZoneRef.current);
        return;
      }

      if (
        e.code === 'KeyW' ||
        e.code === 'KeyA' ||
        e.code === 'KeyS' ||
        e.code === 'KeyD' ||
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight' ||
        e.code === 'Space' ||
        e.code === 'ShiftLeft' ||
        e.code === 'ShiftRight'
      ) {
        e.preventDefault();
        keysRef.current.add(e.code);
        syncKeyboardInput();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (keysRef.current.delete(e.code)) {
        syncKeyboardInput();
      }
    };

    const onBlur = () => {
      keysRef.current.clear();
      syncKeyboardInput();
    };

    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [handleActivateZone, onBackToLab, syncKeyboardInput]);

  const handleTelemetryDom = useCallback((t: WorldHudTelemetry) => {
    if (speedLabelRef.current) {
      speedLabelRef.current.textContent = String(t.speedKmh).padStart(2, '0');
    }
    if (boostBarRef.current) {
      boostBarRef.current.style.transform = `scaleX(${(t.boostPct / 100).toFixed(3)})`;
    }
    if (carDotRef.current) {
      const leftPct = 50 + t.carX * 44;
      const topPct = 50 + t.carZ * 44;
      carDotRef.current.style.left = `${leftPct.toFixed(1)}%`;
      carDotRef.current.style.top = `${topPct.toFixed(1)}%`;
    }
  }, []);

  return (
    <div
      className="lab-world-shell fixed inset-0 z-50 overflow-hidden bg-[#07080c] text-[#F4F2ED]"
      aria-label="KST Proving Ground — Interactive 3D Driving World"
    >
      <LabWorldCanvas
        data={data}
        paused={Boolean(inspectedProject)}
        soundEnabled={soundEnabled}
        resetNonce={resetNonce}
        inputRef={inputRef}
        onTelemetryDom={handleTelemetryDom}
        onActiveZoneChange={setActiveZone}
        onWorldReady={setMinimapBlips}
      />

      <LabWorldHud
        initials={data.profile.initials}
        soundEnabled={soundEnabled}
        activeZone={inspectedProject ? null : activeZone}
        copiedEmail={copiedEmail}
        minimapBlips={minimapBlips}
        speedLabelRef={speedLabelRef}
        boostBarRef={boostBarRef}
        carDotRef={carDotRef}
        inputRef={inputRef}
        onToggleSound={onToggleSound}
        onResetWorld={() => setResetNonce((n) => n + 1)}
        onActivateZone={(z) => void handleActivateZone(z)}
        onBackToLab={onBackToLab}
        onExitMinimal={onExitMinimal}
      />

      <LabCaseStudy
        project={inspectedProject}
        projects={data.projects}
        onClose={() => setInspectedProject(null)}
        onSelectProject={setInspectedProject}
      />
    </div>
  );
}
