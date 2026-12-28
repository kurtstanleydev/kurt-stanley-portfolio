import {
  clamp01,
  easeInOutCubic,
  easeOutCubic,
  lerp,
  mat4LookAtInto,
  mat4MultiplyInto,
  mat4PerspectiveInto,
  sampleCameraTrackInto,
  smoothstep,
  type CameraKeyframe,
  type CameraSample,
  type Vec3,
} from './introMath';
import { buildEnclosureFrame, buildExtrudedWordmark } from './introFont3D';
import {
  buildCinemaDustMotes,
  buildCurvedPageGrid,
  buildFloatingPanels,
} from './introFlipbook3D';
import { createIntroMediaPool } from './introMedia';
import { createBloomFbo, createScenePrograms } from './introPipeline3D';
import type { IntroFrame } from './introReel';

export const MARVEL_TOTAL_MS = 11200;
export const MARVEL_LOCKUP_MS = 8650;
export const MARVEL_EXIT_MS = 10250;

export interface Marvel3DController {
  stop: () => void;
}

export function startMarvel3DScene(
  canvas: HTMLCanvasElement,
  wordmarkText: string,
  frames: IntroFrame[],
  isLight: boolean,
  onActChange?: (act: 'flipbook' | 'flythrough' | 'lockup' | 'exit') => void
): Marvel3DController {
  const isMobile =
    Math.min(window.innerWidth, window.innerHeight) < 640 ||
    Boolean(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);

  const gl = canvas.getContext('webgl', {
    alpha: false,
    antialias: !isMobile,
    depth: true,
    stencil: false,
    powerPreference: isMobile ? 'default' : 'high-performance',
  });

  if (!gl || gl.isContextLost()) {
    return { stop: () => {} };
  }

  const progs = createScenePrograms(gl);
  if (!progs) return { stop: () => {} };

  const makeBuf = (data: Float32Array): WebGLBuffer => {
    const b = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return b;
  };

  const quadBuf = makeBuf(new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]));
  const unitUvBuf = makeBuf(new Float32Array([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1]));
  const pageMesh = buildCurvedPageGrid(isMobile ? 16 : 26, isMobile ? 6 : 10);
  const pageBuf = makeBuf(pageMesh.vertices);
  const wordMesh = buildExtrudedWordmark(wordmarkText);
  const wordBuf = makeBuf(wordMesh.vertices);
  const frameMesh = buildEnclosureFrame(wordMesh.width, wordMesh.height);
  const frameBuf = makeBuf(frameMesh.vertices);
  const dustMesh = buildCinemaDustMotes(isMobile ? 75 : 190);
  const dustBuf = makeBuf(dustMesh.data);

  const mediaPool = createIntroMediaPool(gl, frames, isLight, isMobile);
  const textures = mediaPool.textures;
  const allPanels = buildFloatingPanels(wordMesh.width, textures.length);
  const floatingPanels = isMobile ? allPanels.filter((_, i) => i % 2 === 0) : allPanels;
  // Skip expensive full-res 2-pass FBO bloom on mobile GPUs to hold steady 60fps
  const bloomFbo = isMobile ? null : createBloomFbo(gl);

  let dpr = 1;
  let width = 1280;
  let height = 800;

  const halfW = wordMesh.width * 0.5;
  let cachedFlipKeys: CameraKeyframe[] = [];
  let cachedLetterKeys: CameraKeyframe[] = [];

  const updateCameraCaches = (aspect: number) => {
    const portraitBoost = aspect < 0.85 ? Math.min(2.1, 0.92 / Math.max(0.4, aspect)) : 1;
    const flipFov = aspect < 0.85 ? 52 : 46;
    cachedFlipKeys = [
      { t: 0.0, eye: [2.8 * portraitBoost * 0.72, -3.2 * portraitBoost * 0.85, 4.3 * portraitBoost], target: [0.55, -0.1, 0.2], fov: flipFov },
      { t: 1.4, eye: [1.2 * portraitBoost * 0.75, -2.2 * portraitBoost * 0.85, 4.7 * portraitBoost], target: [0.2, 0.0, 0.3], fov: flipFov },
      { t: 2.85, eye: [-0.15, -1.2 * portraitBoost * 0.85, 3.3 * portraitBoost], target: [0.05, 0.1, 0.4], fov: flipFov + 2 },
    ];

    const isPortrait = aspect < 0.85;
    const lockFov = isPortrait ? 44 : 40;
    const targetHalfWidth = frameMesh.width * (isPortrait ? 0.61 : 0.58);
    const fovRad = (lockFov * Math.PI) / 180;
    const tanHalfW = Math.tan(fovRad * 0.5) * Math.max(0.36, aspect);
    const finalZ = Math.max(11.5, targetHalfWidth / tanHalfW);
    const flyZ = isPortrait ? 5.2 : 2.85;
    const flyFov = isPortrait ? 56 : 51;
    const lockY = isPortrait ? -0.12 : -0.35;

    cachedLetterKeys = [
      { t: 2.55, eye: [-halfW - 0.5, -1.25, flyZ], target: [-halfW * 0.35, 0.18, 0.0], roll: -0.045, fov: flyFov + 2 },
      { t: 4.25, eye: [-halfW * 0.22, 1.38, flyZ + 0.2], target: [halfW * 0.24, -0.14, 0.0], roll: 0.035, fov: flyFov },
      { t: 5.85, eye: [halfW * 0.48, -1.22, flyZ + 0.3], target: [halfW * 0.82, 0.14, 0.0], roll: -0.025, fov: flyFov - 1 },
      { t: 7.25, eye: [halfW * 0.92, 1.15, Math.max(6.4, finalZ * 0.48)], target: [halfW * 0.16, -0.08, 0.0], roll: 0.012, fov: lockFov + 4 },
      { t: 8.95, eye: [0.0, lockY, finalZ], target: [0.0, lockY, 0.0], roll: 0.0, fov: lockFov },
      { t: 10.25, eye: [0.0, lockY, finalZ * 0.985], target: [0.0, lockY, 0.0], roll: 0.0, fov: lockFov },
      { t: 11.2, eye: [0.0, lockY, finalZ * 0.88], target: [0.0, lockY, 0.0], roll: 0.0, fov: lockFov },
    ];
  };

  const resize = () => {
    const maxDpr = isMobile ? 1.25 : 2;
    dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    width = Math.max(1, window.innerWidth);
    height = Math.max(1, window.innerHeight);
    const pw = Math.floor(width * dpr);
    const ph = Math.floor(height * dpr);
    canvas.width = pw;
    canvas.height = ph;
    bloomFbo?.resize(pw, ph);
    gl.viewport(0, 0, pw, ph);
    updateCameraCaches(width / Math.max(1, height));
  };
  resize();
  window.addEventListener('resize', resize, { passive: true });

  let disposed = false;
  let rafId = 0;
  let lastAct: 'flipbook' | 'flythrough' | 'lockup' | 'exit' = 'flipbook';
  let lastNow = -1;
  let elapsedSec = 0;

  // Pre-allocated scratch buffers for 0-GC hot render loop
  const projMat = new Float32Array(16);
  const viewMat = new Float32Array(16);
  const vpMat = new Float32Array(16);
  const upVec: Vec3 = [0, 1, 0];
  const camSample: CameraSample = { eye: [0, 0, 5], target: [0, 0, 0], roll: 0, fov: 44 };
  const texIndices: [number, number, number, number] = [0, 1, 2, 3];

  const drawExtruded = (
    buf: WebGLBuffer,
    count: number,
    vp: Float32Array,
    camPos: [number, number, number],
    texIndices: [number, number, number, number],
    solidMix: number,
    alpha: number,
    sweepX: number,
    timeSec: number,
    isFrame: boolean,
    scale: number
  ) => {
    const loc = progs.letterLoc;
    gl.useProgram(progs.letter);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    const stride = 10 * 4;
    gl.enableVertexAttribArray(loc.pos);
    gl.vertexAttribPointer(loc.pos, 3, gl.FLOAT, false, stride, 0);
    gl.enableVertexAttribArray(loc.normal);
    gl.vertexAttribPointer(loc.normal, 3, gl.FLOAT, false, stride, 3 * 4);
    gl.enableVertexAttribArray(loc.uv);
    gl.vertexAttribPointer(loc.uv, 2, gl.FLOAT, false, stride, 6 * 4);
    gl.enableVertexAttribArray(loc.face);
    gl.vertexAttribPointer(loc.face, 1, gl.FLOAT, false, stride, 8 * 4);
    gl.enableVertexAttribArray(loc.letter);
    gl.vertexAttribPointer(loc.letter, 1, gl.FLOAT, false, stride, 9 * 4);

    const units = [gl.TEXTURE0, gl.TEXTURE1, gl.TEXTURE2, gl.TEXTURE3];
    const texLocs = [loc.tex0, loc.tex1, loc.tex2, loc.tex3];
    for (let u = 0; u < 4; u++) {
      gl.activeTexture(units[u]);
      gl.bindTexture(gl.TEXTURE_2D, textures[texIndices[u] % textures.length]);
      gl.uniform1i(texLocs[u], u);
    }

    gl.uniformMatrix4fv(loc.vp, false, vp);
    gl.uniform1f(loc.scale, scale);
    gl.uniform1f(loc.solidMix, solidMix);
    gl.uniform1f(loc.alpha, alpha);
    gl.uniform3f(loc.camPos, camPos[0], camPos[1], camPos[2]);
    gl.uniform1f(loc.sweepX, sweepX);
    gl.uniform1f(loc.time, timeSec);
    gl.uniform1f(loc.light, isLight ? 1.0 : 0.0);
    gl.uniform1f(loc.isFrame, isFrame ? 1.0 : 0.0);
    gl.drawArrays(gl.TRIANGLES, 0, count);
  };

  const render = (now: number) => {
    if (disposed || gl.isContextLost()) return;
    if (lastNow < 0) {
      lastNow = now;
    } else {
      // Clamp frame delta to <=50ms so background tab/decode hiccups never teleport the camera
      elapsedSec += Math.min(0.05, Math.max(0, (now - lastNow) * 0.001));
      lastNow = now;
    }
    const t = elapsedSec;
    const elapsedMs = t * 1000;
    const aspect = width / Math.max(1, height);

    mediaPool.updateVideos();

    const nextAct: 'flipbook' | 'flythrough' | 'lockup' | 'exit' =
      elapsedMs >= MARVEL_EXIT_MS
        ? 'exit'
        : elapsedMs >= MARVEL_LOCKUP_MS
          ? 'lockup'
          : elapsedMs >= 2650
            ? 'flythrough'
            : 'flipbook';

    if (nextAct !== lastAct) {
      lastAct = nextAct;
      onActChange?.(nextAct);
    }

    // PASS 1: Render 3D scene into offscreen FBO (desktop) or direct screen (mobile)
    const useFbo = Boolean(bloomFbo && bloomFbo.ready());
    gl.bindFramebuffer(gl.FRAMEBUFFER, useFbo ? bloomFbo!.fbo : null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(isLight ? 0.988 : 0.024, isLight ? 0.988 : 0.024, isLight ? 0.984 : 0.031, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    // 1. Volumetric theater backdrop
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.useProgram(progs.bg);
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.enableVertexAttribArray(progs.bgLoc.pos);
    gl.vertexAttribPointer(progs.bgLoc.pos, 2, gl.FLOAT, false, 0, 0);
    const climax = smoothstep(7.4, 9.0, t) * (1 - smoothstep(10.0, 10.6, t));
    gl.uniform2f(progs.bgLoc.res, canvas.width, canvas.height);
    gl.uniform1f(progs.bgLoc.time, t);
    gl.uniform1f(progs.bgLoc.climax, climax);
    gl.uniform1f(progs.bgLoc.light, isLight ? 1.0 : 0.0);
    gl.uniform1f(progs.bgLoc.mobile, isMobile ? 1.0 : 0.0);
    gl.drawArrays(gl.TRIANGLES, 0, 6);

    // 2. Act I: True 3D Curved Flipbook
    const flipAlpha = 1 - smoothstep(2.45, 3.05, t);
    if (flipAlpha > 0.01) {
      sampleCameraTrackInto(camSample, cachedFlipKeys, t);
      upVec[0] = Math.sin(camSample.roll);
      upVec[1] = Math.cos(camSample.roll);
      upVec[2] = 0;
      mat4PerspectiveInto(projMat, (camSample.fov * Math.PI) / 180, aspect, 0.1, 80);
      mat4LookAtInto(viewMat, camSample.eye, camSample.target, upVec);
      mat4MultiplyInto(vpMat, projMat, viewMat);

      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(progs.page);
      gl.bindBuffer(gl.ARRAY_BUFFER, pageBuf);
      gl.enableVertexAttribArray(progs.pageLoc.uv);
      gl.vertexAttribPointer(progs.pageLoc.uv, 2, gl.FLOAT, false, 0, 0);
      gl.uniformMatrix4fv(progs.pageLoc.vp, false, vpMat);
      gl.uniform1f(progs.pageLoc.pageW, 4.4);
      gl.uniform1f(progs.pageLoc.pageH, 2.9);
      gl.uniform1f(progs.pageLoc.alpha, flipAlpha);
      gl.uniform1f(progs.pageLoc.light, isLight ? 1.0 : 0.0);

      const pageProgress = t * 2.6 + t * t * 1.45;
      const baseIdx = Math.floor(pageProgress);

      const drawPage = (texIdx: number, flipAmt: number, zBase: number, isBase: boolean) => {
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, textures[((texIdx % textures.length) + textures.length) % textures.length]);
        gl.uniform1i(progs.pageLoc.tex, 0);
        gl.uniform1f(progs.pageLoc.flip, flipAmt);
        gl.uniform1f(progs.pageLoc.zBase, zBase);
        gl.uniform1f(progs.pageLoc.isBase, isBase ? 1.0 : 0.0);
        gl.drawArrays(gl.TRIANGLES, 0, pageMesh.vertexCount);
      };

      drawPage(baseIdx + 1, 0.0, -0.08, true);
      if (baseIdx > 0) drawPage(baseIdx - 1, 1.0, -0.08, true);
      for (let k = 0; k < 3; k++) {
        const local = clamp01(pageProgress - (baseIdx - k));
        if (local > 0.001 && local < 0.999) {
          drawPage(baseIdx - k, easeInOutCubic(local), k * 0.03, false);
        }
      }
    }

    // 3. Act II -> III -> IV: Curved 3D Extruded Letters + Frame + Floating Panels + Dust
    const letterAlpha = smoothstep(2.48, 3.02, t) * (1 - smoothstep(10.12, 10.48, t));
    if (letterAlpha > 0.01) {
      sampleCameraTrackInto(camSample, cachedLetterKeys, t);
      upVec[0] = Math.sin(camSample.roll);
      upVec[1] = Math.cos(camSample.roll);
      upVec[2] = 0;
      mat4PerspectiveInto(projMat, (camSample.fov * Math.PI) / 180, aspect, 0.1, 120);
      mat4LookAtInto(viewMat, camSample.eye, camSample.target, upVec);
      mat4MultiplyInto(vpMat, projMat, viewMat);

      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

      // Gentle rhythmic rotation across live project clips (zero jarring rapid strobe)
      const baseShift = Math.floor(Math.max(0, (t - 2.5) * 0.72));
      texIndices[0] = baseShift;
      texIndices[1] = baseShift + 1;
      texIndices[2] = baseShift + 2;
      texIndices[3] = baseShift + 3;

      const solidMix = easeOutCubic(smoothstep(7.25, 8.85, t));
      const sweepX =
        t < 8.1
          ? Math.sin(t * 1.1) * halfW * 0.92
          : lerp(-halfW * 1.48, halfW * 1.48, easeInOutCubic(smoothstep(8.2, 10.05, t)));

      drawExtruded(wordBuf, wordMesh.vertexCount, vpMat, camSample.eye, texIndices, solidMix, letterAlpha, sweepX, t, false, 1.0);

      const frameAlpha = smoothstep(7.7, 8.75, t) * (1 - smoothstep(10.12, 10.48, t));
      if (frameAlpha > 0.01) {
        const frameScale = lerp(1.10, 1.0, easeOutCubic(smoothstep(7.7, 8.85, t)));
        drawExtruded(frameBuf, frameMesh.vertexCount, vpMat, camSample.eye, texIndices, 1, frameAlpha, sweepX, t, true, frameScale);
      }

      const panelAlpha = smoothstep(2.75, 3.35, t) * (1 - smoothstep(6.85, 7.85, t));
      if (panelAlpha > 0.01) {
        gl.depthMask(false);
        gl.useProgram(progs.panel);
        gl.bindBuffer(gl.ARRAY_BUFFER, unitUvBuf);
        gl.enableVertexAttribArray(progs.panelLoc.uv);
        gl.vertexAttribPointer(progs.panelLoc.uv, 2, gl.FLOAT, false, 0, 0);
        gl.uniformMatrix4fv(progs.panelLoc.vp, false, vpMat);
        gl.uniform1f(progs.panelLoc.alpha, panelAlpha * 0.52);

        for (const p of floatingPanels) {
          const dy = Math.sin(t * 0.8 + p.driftPhase) * 0.14;
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, textures[p.texIdx % textures.length]);
          gl.uniform1i(progs.panelLoc.tex, 0);
          gl.uniform3f(progs.panelLoc.center, p.cx, p.cy + dy, p.cz);
          gl.uniform2f(progs.panelLoc.size, p.w, p.h);
          gl.uniform2f(progs.panelLoc.rot, p.rotY, p.rotX);
          gl.drawArrays(gl.TRIANGLES, 0, 6);
        }
        gl.depthMask(true);
      }

      gl.depthMask(false);
      gl.useProgram(progs.dust);
      gl.bindBuffer(gl.ARRAY_BUFFER, dustBuf);
      const dStride = 5 * 4;
      gl.enableVertexAttribArray(progs.dustLoc.pos);
      gl.vertexAttribPointer(progs.dustLoc.pos, 3, gl.FLOAT, false, dStride, 0);
      gl.enableVertexAttribArray(progs.dustLoc.size);
      gl.vertexAttribPointer(progs.dustLoc.size, 1, gl.FLOAT, false, dStride, 3 * 4);
      gl.enableVertexAttribArray(progs.dustLoc.phase);
      gl.vertexAttribPointer(progs.dustLoc.phase, 1, gl.FLOAT, false, dStride, 4 * 4);
      gl.uniformMatrix4fv(progs.dustLoc.vp, false, vpMat);
      gl.uniform1f(progs.dustLoc.time, t);
      gl.uniform1f(progs.dustLoc.dpr, dpr);
      gl.uniform1f(progs.dustLoc.fade, letterAlpha);
      gl.uniform1f(progs.dustLoc.light, isLight ? 1.0 : 0.0);
      gl.drawArrays(gl.POINTS, 0, dustMesh.count);
      gl.depthMask(true);
    }

    // PASS 2: Cinema Optical Bloom, Anamorphic Streak & Filmic Composite (desktop)
    if (useFbo && bloomFbo) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      gl.useProgram(progs.post);
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
      gl.enableVertexAttribArray(progs.postLoc.pos);
      gl.vertexAttribPointer(progs.postLoc.pos, 2, gl.FLOAT, false, 0, 0);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, bloomFbo.tex);
      gl.uniform1i(progs.postLoc.scene, 0);
      gl.uniform2f(progs.postLoc.texel, 1 / canvas.width, 1 / canvas.height);
      gl.uniform1f(progs.postLoc.time, t);
      gl.uniform1f(progs.postLoc.bloom, 0.85 + climax * 0.75);
      gl.uniform1f(progs.postLoc.light, isLight ? 1.0 : 0.0);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }

    if (elapsedMs < MARVEL_TOTAL_MS) {
      rafId = window.requestAnimationFrame(render);
    }
  };

  rafId = window.requestAnimationFrame(render);

  return {
    stop: () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      mediaPool.dispose();
      bloomFbo?.dispose();
      progs.dispose();
      if (!gl.isContextLost()) {
        gl.deleteBuffer(quadBuf);
        gl.deleteBuffer(unitUvBuf);
        gl.deleteBuffer(pageBuf);
        gl.deleteBuffer(wordBuf);
        gl.deleteBuffer(frameBuf);
        gl.deleteBuffer(dustBuf);
      }
    },
  };
}
