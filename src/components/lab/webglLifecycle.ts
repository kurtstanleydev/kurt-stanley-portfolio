import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

const MAX_RECOVERY_ATTEMPTS = 5;

export interface WebGLRecoveryController {
  contextEpoch: number;
  scheduleRetry: () => void;
  scheduleBackoffRetry: () => void;
  markHealthyFrame: () => void;
  clearRetry: () => void;
}

/**
 * Shared self-healing recovery controller for Three.js WebGL mounts.
 * Triggers clean remounts on `webglcontextlost` / `webglcontextrestored`
 * or temporary renderer init failures, resetting its retry budget once
 * 20 healthy frames render.
 */
export function useWebGLRecovery(): WebGLRecoveryController {
  const [contextEpoch, setContextEpoch] = useState(0);
  const attemptsRef = useRef(0);
  const healthyFramesRef = useRef(0);
  const retryTimerRef = useRef<number | null>(null);

  const clearRetry = useCallback(() => {
    if (retryTimerRef.current !== null) {
      window.clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
  }, []);

  const scheduleRetry = useCallback(() => {
    if (attemptsRef.current >= MAX_RECOVERY_ATTEMPTS) return;
    attemptsRef.current += 1;
    healthyFramesRef.current = 0;
    clearRetry();
    setContextEpoch((n) => n + 1);
  }, [clearRetry]);

  const scheduleBackoffRetry = useCallback(() => {
    if (attemptsRef.current >= MAX_RECOVERY_ATTEMPTS) return;
    attemptsRef.current += 1;
    healthyFramesRef.current = 0;
    const delayMs = 500 * attemptsRef.current;
    clearRetry();
    retryTimerRef.current = window.setTimeout(() => {
      retryTimerRef.current = null;
      setContextEpoch((n) => n + 1);
    }, delayMs);
  }, [clearRetry]);

  const markHealthyFrame = useCallback(() => {
    if (healthyFramesRef.current < 20) {
      healthyFramesRef.current += 1;
      if (healthyFramesRef.current === 20) attemptsRef.current = 0;
    }
  }, []);

  useEffect(() => clearRetry, [clearRetry]);

  return { contextEpoch, scheduleRetry, scheduleBackoffRetry, markHealthyFrame, clearRetry };
}

export interface ResilientRendererOptions {
  antialias: boolean;
  alpha: boolean;
  powerPreference?: WebGLPowerPreference;
}

/**
 * Attempts preferred high-performance WebGLRenderer settings first, falling back
 * to conservative defaults so strict GPU drivers or Brave Shields don't abort rendering.
 */
export function createResilientWebGLRenderer(
  opts: ResilientRendererOptions
): THREE.WebGLRenderer | null {
  try {
    return new THREE.WebGLRenderer({
      antialias: opts.antialias,
      alpha: opts.alpha,
      powerPreference: opts.powerPreference ?? 'high-performance',
    });
  } catch {
    try {
      return new THREE.WebGLRenderer({
        antialias: false,
        alpha: opts.alpha,
        powerPreference: 'default',
      });
    } catch {
      return null;
    }
  }
}

export function supportsHalfFloatRenderTarget(renderer: THREE.WebGLRenderer): boolean {
  try {
    const gl = renderer.getContext();
    if (renderer.capabilities.isWebGL2) {
      return Boolean(
        gl.getExtension('EXT_color_buffer_float') ||
          gl.getExtension('EXT_color_buffer_half_float')
      );
    }
    return Boolean(
      gl.getExtension('EXT_color_buffer_half_float') &&
        gl.getExtension('OES_texture_half_float')
    );
  } catch {
    return false;
  }
}

export interface WebGLContextGuard {
  isLost: () => boolean;
  checkAlive: () => boolean;
  disposeAndRelease: () => void;
}

/**
 * Protects a WebGLRenderer against permanent blank canvases on `webglcontextlost`,
 * automatically recovers on `webglcontextrestored` / tab focus / fallback timer,
 * and explicitly releases the GPU context slot on unmount (`forceContextLoss`)
 * so rapid mode switching never exhausts Chromium/Brave's WebGL context limit.
 */
export function attachWebGLContextGuard(
  renderer: THREE.WebGLRenderer,
  options: {
    onRecover: () => void;
    onVisible?: () => void;
    fallbackDelayMs?: number;
  }
): WebGLContextGuard {
  const canvas = renderer.domElement;
  const gl = renderer.getContext();
  const fallbackDelayMs = options.fallbackDelayMs ?? 900;

  let lost = gl.isContextLost();
  let recoveryRequested = false;
  let fallbackTimer: number | null = null;

  const clearFallbackTimer = () => {
    if (fallbackTimer !== null) {
      window.clearTimeout(fallbackTimer);
      fallbackTimer = null;
    }
  };

  const requestRecover = () => {
    if (recoveryRequested) return;
    recoveryRequested = true;
    clearFallbackTimer();
    options.onRecover();
  };

  const scheduleFallbackRecover = () => {
    if (recoveryRequested || fallbackTimer !== null || document.hidden) return;
    fallbackTimer = window.setTimeout(() => {
      fallbackTimer = null;
      if (lost && !document.hidden) requestRecover();
    }, fallbackDelayMs);
  };

  const onContextLost = (e: Event) => {
    e.preventDefault();
    lost = true;
    scheduleFallbackRecover();
  };

  const onContextRestored = () => {
    requestRecover();
  };

  const onVisibilityChange = () => {
    if (document.hidden) return;
    options.onVisible?.();
    if (lost || gl.isContextLost()) {
      lost = true;
      requestRecover();
    }
  };

  canvas.addEventListener('webglcontextlost', onContextLost, false);
  canvas.addEventListener('webglcontextrestored', onContextRestored, false);
  document.addEventListener('visibilitychange', onVisibilityChange);

  if (lost) scheduleFallbackRecover();

  return {
    isLost: () => lost,
    checkAlive() {
      if (lost) return false;
      if (gl.isContextLost()) {
        lost = true;
        scheduleFallbackRecover();
        return false;
      }
      return true;
    },
    disposeAndRelease() {
      clearFallbackTimer();
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      const alreadyLost = lost || gl.isContextLost();
      renderer.dispose();
      if (!alreadyLost) {
        try {
          renderer.forceContextLoss();
        } catch {
          // Best-effort GPU context slot release
        }
      }
    },
  };
}
