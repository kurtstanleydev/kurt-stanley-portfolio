import type { RefObject } from 'react';
import type { ProjectItem } from '../../data/portfolio';
import { safeHref } from '../../utils/url';
import { LazyProjectSchematic } from './LazyProjectSchematic';

export const PREVIEW_LERP = 0.16;
const VIEWPORT_MARGIN = 16;
const CURSOR_OFFSET_X = 22;
const CURSOR_OFFSET_Y = 18;

export function clampPreviewPosition(
  cursorX: number,
  cursorY: number,
  cardWidth: number,
  cardHeight: number,
  viewportWidth: number,
  viewportHeight: number
) {
  const maxX = Math.max(
    VIEWPORT_MARGIN,
    viewportWidth - cardWidth - VIEWPORT_MARGIN
  );
  const maxY = Math.max(
    VIEWPORT_MARGIN,
    viewportHeight - cardHeight - VIEWPORT_MARGIN
  );

  const preferredX =
    cursorX + CURSOR_OFFSET_X + cardWidth + VIEWPORT_MARGIN <= viewportWidth
      ? cursorX + CURSOR_OFFSET_X
      : cursorX - cardWidth - CURSOR_OFFSET_X;

  const preferredY =
    cursorY + CURSOR_OFFSET_Y + cardHeight + VIEWPORT_MARGIN <= viewportHeight
      ? cursorY + CURSOR_OFFSET_Y
      : cursorY - cardHeight - CURSOR_OFFSET_Y;

  return {
    x: Math.min(Math.max(VIEWPORT_MARGIN, preferredX), maxX),
    y: Math.min(Math.max(VIEWPORT_MARGIN, preferredY), maxY),
  };
}

export interface ProjectHoverPreviewProps {
  project: ProjectItem;
  previewCardRef: RefObject<HTMLDivElement | null>;
  failedImages: Record<string, boolean>;
  onImageError: (projectId: string) => void;
}

export function ProjectHoverPreview({
  project,
  previewCardRef,
  failedImages,
  onImageError,
}: ProjectHoverPreviewProps) {
  const previewImageSrc = safeHref(project.imageUrl, {
    httpsOrRootOnly: true,
  });
  const showPreviewImage = Boolean(previewImageSrc && !failedImages[project.id]);

  return (
    <div
      ref={previewCardRef}
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 z-30 w-80 xl:w-[22rem]"
    >
      <div className="floating-preview-enter rounded-lg bg-white p-2.5 shadow-[0_20px_50px_rgba(9,9,11,0.14)] ring-1 ring-zinc-950/[0.08] dark:bg-[#141417] dark:shadow-[0_20px_50px_rgba(0,0,0,0.65)] dark:ring-white/[0.12]">
        {showPreviewImage ? (
          <div className="aspect-[16/10] w-full overflow-hidden rounded-md bg-zinc-50 ring-1 ring-zinc-950/[0.06] dark:bg-zinc-900 dark:ring-white/[0.08]">
            <img
              src={previewImageSrc}
              alt=""
              width={1280}
              height={800}
              decoding="async"
              onError={() => onImageError(project.id)}
              className="h-full w-full object-cover object-top"
            />
          </div>
        ) : (
          <LazyProjectSchematic previewType={project.previewType} />
        )}

        <div className="mt-2.5 flex items-center justify-between gap-2 px-1 font-mono text-[0.6875rem] text-zinc-500 dark:text-zinc-400">
          <span className="truncate text-zinc-900 dark:text-zinc-100">{project.role}</span>
          <span className="shrink-0 tabular-nums">{project.timeline}</span>
        </div>
      </div>
    </div>
  );
}
