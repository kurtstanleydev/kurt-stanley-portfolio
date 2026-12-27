import { useEffect, useMemo, useRef, useState } from 'react';
import type { ProjectItem } from '../../data/portfolio';
import { buildIntroFrames } from './introReel';
import { startIntroAudio } from './introAudio';
import { MARVEL_TOTAL_MS, startMarvel3DScene } from './introWebGL3D';
import './cinematicIntro.css';

interface CinematicIntroProps {
  name: string;
  role: string;
  location: string;
  focusSummary: string;
  projects: ProjectItem[];
  onComplete: () => void;
}

type IntroAct = 'flipbook' | 'flythrough' | 'lockup' | 'exit';

export function CinematicIntro({
  name,
  role,
  location,
  focusSummary,
  projects,
  onComplete,
}: CinematicIntroProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const frames = useMemo(() => buildIntroFrames(projects), [projects]);
  const [act, setAct] = useState<IntroAct>('flipbook');
  const [audioBlocked, setAudioBlocked] = useState(false);

  const shortLocation = useMemo(
    () => (location.split('/')[0]?.trim() || 'CAVITE, PH').toUpperCase(),
    [location]
  );

  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const prevHtmlOverflow = html.style.overflow;
    const prevBodyOverflow = body.style.overflow;
    html.style.overflow = 'hidden';
    body.style.overflow = 'hidden';

    const blockKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === ' ' || e.key === 'PageDown' || e.key === 'ArrowDown') {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener('keydown', blockKey, { capture: true });

    const isLight = html.classList.contains('light');
    const audio = startIntroAudio(setAudioBlocked);
    const handleUnlockGesture = () => {
      void audio.unlock();
    };
    window.addEventListener('pointerdown', handleUnlockGesture, { passive: true });
    window.addEventListener('keydown', handleUnlockGesture, { passive: true });

    const controller = canvasRef.current
      ? startMarvel3DScene(canvasRef.current, name, frames, isLight, setAct)
      : { stop: () => {} };

    const doneTimer = window.setTimeout(() => {
      onCompleteRef.current();
    }, MARVEL_TOTAL_MS);

    return () => {
      audio.stop();
      controller.stop();
      window.clearTimeout(doneTimer);
      window.removeEventListener('pointerdown', handleUnlockGesture);
      window.removeEventListener('keydown', handleUnlockGesture);
      window.removeEventListener('keydown', blockKey, { capture: true });
      html.style.overflow = prevHtmlOverflow;
      body.style.overflow = prevBodyOverflow;
    };
  }, [frames, name]);

  return (
    <div
      className={`marvel3d marvel3d--${act}`}
      role="presentation"
      aria-label={`Opening ${name} portfolio`}
    >
      {/* Top & bottom cinema shutters for final exit into Hero */}
      <div className="marvel3d-shutter marvel3d-shutter--top" aria-hidden="true" />
      <div className="marvel3d-shutter marvel3d-shutter--bottom" aria-hidden="true" />

      {/* Full-viewport real 3D WebGL canvas */}
      <canvas ref={canvasRef} className="marvel3d-canvas" aria-hidden="true" />

      {/* Subtle cinema perimeter HUD */}
      <div className="marvel3d-hud marvel3d-hud--top" aria-hidden="true">
        <span>KST // STUDIOS</span>
        <span>{shortLocation}</span>
      </div>

      <div className="marvel3d-hud marvel3d-hud--bottom" aria-hidden="true">
        <span className="marvel3d-hud-stack">{focusSummary.toUpperCase()}</span>
        {audioBlocked && act !== 'exit' && (
          <span className="marvel3d-audio-cue">TAP FOR SOUND</span>
        )}
        <span>2026 EDITION</span>
      </div>

      {/* Iconic "STUDIOS"-style architectural bar locking underneath the 3D metallic frame */}
      <div className="marvel3d-studios-wrap" aria-hidden="true">
        <div className="marvel3d-studios-bar">
          <span className="marvel3d-studios-rule" />
          <span className="marvel3d-studios-label">{role.toUpperCase()}</span>
          <span className="marvel3d-studios-rule" />
        </div>
      </div>
    </div>
  );
}
