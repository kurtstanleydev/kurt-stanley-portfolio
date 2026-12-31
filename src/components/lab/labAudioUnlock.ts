let sharedAudioCtx: AudioContext | null = null;
let resumeListenersAttached = false;

function ensureGestureResume() {
  if (resumeListenersAttached || typeof window === 'undefined') return;
  resumeListenersAttached = true;

  const tryResume = () => {
    if (sharedAudioCtx && sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume().catch(() => {});
    }
  };

  window.addEventListener('pointerdown', tryResume, { passive: true, capture: true });
  window.addEventListener('keydown', tryResume, { passive: true, capture: true });
}

/**
 * Synchronously creates and resumes a shared AudioContext inside a direct user gesture
 * (e.g. clicking the Lab button) so lazy-loaded Lab & Museum sound starts cleanly across
 * Brave, Chrome, Safari, and iOS.
 */
export function unlockLabAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtor) return null;
    try {
      sharedAudioCtx = new AudioCtor();
    } catch {
      return null;
    }
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume().catch(() => {});
  }
  ensureGestureResume();
  return sharedAudioCtx;
}

export function getSharedLabAudioContext(): AudioContext | null {
  if (sharedAudioCtx && sharedAudioCtx.state !== 'closed') {
    return sharedAudioCtx;
  }
  return unlockLabAudioContext();
}
