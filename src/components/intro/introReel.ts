import type { ProjectItem } from '../../data/portfolio';

export interface IntroFrame {
  id: string;
  code: string;
  title: string;
  category: string;
  src: string;
  videoSrc?: string;
}

/**
 * Builds a curated reel of real project screenshots + walkthrough videos for
 * the 3D flipbook, floating canyon panels, and live-footage 3D letters.
 */
export function buildIntroFrames(projects: ProjectItem[]): IntroFrame[] {
  const frames: IntroFrame[] = [];
  const seen = new Set<string>();

  const pushFrame = (
    src: string | undefined,
    title: string,
    category: string,
    videoSrc?: string
  ) => {
    if (!src || seen.has(src)) return;
    seen.add(src);
    const num = String(frames.length + 1).padStart(2, '0');
    frames.push({
      id: `frame-${num}`,
      code: `SYS // ${num}`,
      title: title.split('—')[0]?.trim().toUpperCase() || title.toUpperCase(),
      category: category.toUpperCase(),
      src,
      videoSrc,
    });
  };

  for (const p of projects) {
    if (p.featured !== false) {
      pushFrame(p.imageUrl, p.title, p.category, p.walkthroughUrl);
    }
  }

  for (const p of projects) {
    if (p.featured === false || !p.gallery) continue;
    for (const g of p.gallery.slice(1, 3)) {
      if (frames.length >= 10) break;
      pushFrame(g.src, `${p.title.split('—')[0]?.trim() || p.title} · ${g.label}`, p.category);
    }
    if (frames.length >= 10) break;
  }

  for (const p of projects) {
    if (frames.length >= 10) break;
    pushFrame(p.imageUrl, p.title, p.category, p.walkthroughUrl);
  }

  return frames;
}
