import type { IntroFrame } from './introReel';
import { createPlaceholderTexture } from './introShaders3D';

export interface IntroMediaPool {
  textures: WebGLTexture[];
  updateVideos: () => void;
  dispose: () => void;
}

interface VideoEntry {
  video: HTMLVideoElement;
  tex: WebGLTexture;
  lastTime: number;
}

/**
 * Downscales large screenshots to 512x320 on mobile to slash GPU VRAM (~85% smaller)
 * and eliminate texture-cache thrashing on tile-based mobile GPUs.
 */
function uploadImageTexture(
  gl: WebGLRenderingContext,
  tex: WebGLTexture,
  img: HTMLImageElement,
  downscaleForMobile: boolean
) {
  gl.bindTexture(gl.TEXTURE_2D, tex);
  if (downscaleForMobile && img.naturalWidth > 512) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 320;
    const ctx2d = c.getContext('2d');
    if (ctx2d) {
      ctx2d.drawImage(img, 0, 0, 512, 320);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    } else {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    }
  } else {
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
  }
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
}

export function createIntroMediaPool(
  gl: WebGLRenderingContext,
  frames: IntroFrame[],
  isLight: boolean,
  isMobile = false
): IntroMediaPool {
  const textures: WebGLTexture[] = [];
  const images: HTMLImageElement[] = [];
  const videos: VideoEntry[] = [];
  let disposed = false;

  const baseList =
    frames.length > 0
      ? frames
      : [{ id: 'f0', code: '01', title: 'KST', category: 'WORK', src: '' }];
  const list = isMobile ? baseList.slice(0, 6) : baseList;

  for (const frame of list) {
    const tex = createPlaceholderTexture(gl, !isLight);
    textures.push(tex);

    if (frame.src) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.decoding = 'async';
      img.onload = () => {
        if (disposed || gl.isContextLost()) return;
        uploadImageTexture(gl, tex, img, isMobile);
      };
      img.src = frame.src;
      images.push(img);
    }

    if (!isMobile && frame.videoSrc) {
      const video = document.createElement('video');
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      video.preload = 'auto';
      video.crossOrigin = 'anonymous';
      video.src = frame.videoSrc;
      video.playbackRate = 1.35;
      void video.play().catch(() => {
        // Fallback silently to the crisp .webp screenshot already bound to `tex`
      });
      videos.push({ video, tex, lastTime: -1 });
    }
  }

  return {
    textures,
    updateVideos: () => {
      if (disposed || videos.length === 0 || gl.isContextLost()) return;
      for (const entry of videos) {
        const v = entry.video;
        if (v.readyState >= 2 && !v.paused && v.currentTime !== entry.lastTime) {
          entry.lastTime = v.currentTime;
          gl.bindTexture(gl.TEXTURE_2D, entry.tex);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, v);
        }
      }
    },
    dispose: () => {
      disposed = true;
      for (const img of images) img.onload = null;
      for (const entry of videos) {
        entry.video.pause();
        entry.video.removeAttribute('src');
        entry.video.load();
      }
      if (!gl.isContextLost()) {
        for (const tex of textures) gl.deleteTexture(tex);
      }
    },
  };
}
