import type { LabOrigin } from './LabExperience';

export const OPEN_LAB_EVENT = 'portfolio:open-lab';

export function dispatchOpenLab(origin?: LabOrigin) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<LabOrigin | undefined>(OPEN_LAB_EVENT, { detail: origin }));
}
