let sharedAudioCtx: AudioContext | null = null;

/**
 * Synchronously creates and resumes a shared AudioContext inside a direct user gesture
 * (e.g. clicking the Lab button) so lazy-loaded Lab sound starts cleanly across Safari/Chrome/iOS.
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
  return sharedAudioCtx;
}

export function getSharedLabAudioContext(): AudioContext | null {
  if (sharedAudioCtx && sharedAudioCtx.state !== 'closed') {
    return sharedAudioCtx;
  }
  return unlockLabAudioContext();
}
