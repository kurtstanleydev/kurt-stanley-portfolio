import { useCallback, useEffect, useRef, useState } from 'react';
import type { PortfolioData, ProjectItem } from '../../../data/portfolio';
import { LabCaseStudy } from '../LabCaseStudy';
import { LabWorldCanvas } from './LabWorldCanvas';
import { LabWorldHud } from './LabWorldHud';
import type {
  WorldCameraMode,
  WorldDistrictId,
  WorldEventNotice,
  WorldHudTelemetry,
  WorldInputState,
  WorldMinimapBlip,
  WorldWaypoint,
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

const CAMERA_ORDER: WorldCameraMode[] = ['isometric', 'chase', 'overview'];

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
  const mobileSpeedLabelRef = useRef<HTMLSpanElement>(null);
  const boostBarRef = useRef<HTMLSpanElement>(null);
  const carDotRef = useRef<HTMLDivElement>(null);
  const discoveryLabelRef = useRef<HTMLSpanElement>(null);
  const noticeTimerRef = useRef<number | null>(null);
  const noticeIdRef = useRef(0);

  const [cameraMode, setCameraMode] = useState<WorldCameraMode>('isometric');
  const [activeZone, setActiveZone] = useState<WorldZone | null>(null);
  const [activeWaypoint, setActiveWaypoint] = useState<WorldWaypoint | null>(null);
  const [eventNotice, setEventNotice] = useState<WorldEventNotice | null>(null);
  const [minimapBlips, setMinimapBlips] = useState<WorldMinimapBlip[]>([]);
  const [inspectedProject, setInspectedProject] = useState<ProjectItem | null>(null);
  const [resetNonce, setResetNonce] = useState(0);
  const [pulseNonce, setPulseNonce] = useState(0);
  const [teleportRequest, setTeleportRequest] = useState<{
    district: WorldDistrictId;
    nonce: number;
  } | null>(null);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const activeZoneRef = useRef<WorldZone | null>(null);
  activeZoneRef.current = activeZone;
  const inspectedProjectRef = useRef<ProjectItem | null>(null);
  inspectedProjectRef.current = inspectedProject;

  const showEventNotice = useCallback((kicker: string, detail: string) => {
    if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
    const id = ++noticeIdRef.current;
    setEventNotice({ id, kicker, detail });
    noticeTimerRef.current = window.setTimeout(() => {
      setEventNotice((cur) => (cur?.id === id ? null : cur));
    }, 2200);
  }, []);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
    };
  }, []);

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

  const handleCycleCamera = useCallback(() => {
    setCameraMode((prev) => {
      const next = CAMERA_ORDER[(CAMERA_ORDER.indexOf(prev) + 1) % CAMERA_ORDER.length];
      showEventNotice('Camera', next.toUpperCase());
      return next;
    });
  }, [showEventNotice]);

  const handleTriggerPulse = useCallback(() => {
    setPulseNonce((n) => n + 1);
  }, []);

  const handleTeleportDistrict = useCallback((district: WorldDistrictId) => {
    setActiveWaypoint(null);
    setTeleportRequest((prev) => ({ district, nonce: (prev?.nonce ?? 0) + 1 }));
  }, []);

  const handleSelectBlipWaypoint = useCallback(
    (blip: WorldMinimapBlip) => {
      setActiveWaypoint({
        id: blip.id,
        label: blip.label,
        x: blip.x,
        z: blip.z,
        colorHex: blip.colorHex ?? '#FF4D1C',
      });
      showEventNotice('Compass Locked', blip.label);
    },
    [showEventNotice]
  );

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
          showEventNotice('Email Copied', data.contact.email);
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
    [data.contact.email, onBackToLab, onCopyChime, showEventNotice, syncKeyboardInput]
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

      if (e.code === 'KeyC') {
        e.preventDefault();
        handleCycleCamera();
        return;
      }

      if (e.code === 'KeyH') {
        e.preventDefault();
        handleTriggerPulse();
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
  }, [handleActivateZone, handleCycleCamera, handleTriggerPulse, onBackToLab, syncKeyboardInput]);

  const handleTelemetryDom = useCallback((t: WorldHudTelemetry) => {
    const speedStr = String(t.speedKmh).padStart(2, '0');
    if (speedLabelRef.current) speedLabelRef.current.textContent = speedStr;
    if (mobileSpeedLabelRef.current) mobileSpeedLabelRef.current.textContent = speedStr;
    if (boostBarRef.current) {
      boostBarRef.current.style.transform = `scaleX(${(t.boostPct / 100).toFixed(3)})`;
    }
    if (discoveryLabelRef.current) {
      discoveryLabelRef.current.textContent = `${t.discoveredProjects}/${t.totalProjects} Works`;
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
      className="lab-world-shell fixed inset-0 z-50 overflow-hidden bg-[#07080d] text-[#F4F2ED]"
      aria-label="KST Proving Ground — Interactive 3D Driving World"
    >
      <LabWorldCanvas
        data={data}
        paused={Boolean(inspectedProject)}
        soundEnabled={soundEnabled}
        cameraMode={cameraMode}
        waypoint={activeWaypoint}
        resetNonce={resetNonce}
        pulseNonce={pulseNonce}
        teleportRequest={teleportRequest}
        inputRef={inputRef}
        onTelemetryDom={handleTelemetryDom}
        onActiveZoneChange={setActiveZone}
        onWorldReady={setMinimapBlips}
        onEventNotice={showEventNotice}
      />

      <LabWorldHud
        initials={data.profile.initials}
        soundEnabled={soundEnabled}
        cameraMode={cameraMode}
        activeZone={inspectedProject ? null : activeZone}
        activeWaypoint={activeWaypoint}
        eventNotice={eventNotice}
        copiedEmail={copiedEmail}
        minimapBlips={minimapBlips}
        speedLabelRef={speedLabelRef}
        mobileSpeedLabelRef={mobileSpeedLabelRef}
        boostBarRef={boostBarRef}
        carDotRef={carDotRef}
        discoveryLabelRef={discoveryLabelRef}
        inputRef={inputRef}
        onToggleSound={onToggleSound}
        onCycleCamera={handleCycleCamera}
        onTriggerPulse={handleTriggerPulse}
        onTeleportDistrict={handleTeleportDistrict}
        onSelectBlipWaypoint={handleSelectBlipWaypoint}
        onClearWaypoint={() => setActiveWaypoint(null)}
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
