import { useEffect, type RefObject } from 'react';
import type { ProjectItem, SkillGroup } from '../../data/portfolio';

export interface SkillNode {
  id: string;
  label: string;
  domain: string;
  domainIndex: number;
  /** Unit 3D coordinates on a golden-angle Fibonacci sphere */
  sx: number;
  sy: number;
  sz: number;
  matchedProjects: ProjectItem[];
}

function skillMatchesProject(skill: string, project: ProjectItem): boolean {
  const cleaned = skill
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\b\d+(\.\d+)*\+?\b/g, ' ')
    .replace(/\b(apis?|real-time|serverless)\b/g, ' ');
  const tokens = cleaned
    .split(/[\/&]+/)
    .map((t) => t.replace(/\s+/g, ' ').trim())
    .filter((t) => t.length >= 2);
  if (tokens.length === 0) return false;
  const hay = [
    project.title,
    project.summary,
    project.approach,
    project.outcome,
    ...project.stack,
  ]
    .join(' ')
    .toLowerCase();
  return tokens.some((tok) => {
    if (hay.includes(tok)) return true;
    if (tok === 'php') return hay.includes('laravel');
    if (tok === 'sql') {
      return (
        hay.includes('postgresql') ||
        hay.includes('sqlite') ||
        hay.includes('mysql')
      );
    }
    return false;
  });
}

export function buildStackGraph(
  skills: SkillGroup[],
  projects: ProjectItem[]
): { nodes: SkillNode[]; adjacency: Map<string, Set<string>> } {
  const flat: Array<{ label: string; domain: string; domainIndex: number }> = [];
  skills.forEach((group, gIdx) => {
    group.items.forEach((label) => {
      flat.push({ label, domain: group.category, domainIndex: gIdx });
    });
  });

  const total = Math.max(1, flat.length);
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  const built: SkillNode[] = flat.map((entry, idx) => {
    // Keep y within [-0.82, +0.82] so poles never bunch vertically at top/bottom edge
    const y = 0.82 - (idx / Math.max(1, total - 1)) * 1.64;
    const r = Math.sqrt(Math.max(0.04, 1 - y * y));
    const theta = goldenAngle * idx + 0.4;
    return {
      id: `${entry.domainIndex}-${entry.label}`,
      label: entry.label,
      domain: entry.domain,
      domainIndex: entry.domainIndex,
      sx: Math.cos(theta) * r,
      sy: y,
      sz: Math.sin(theta) * r,
      matchedProjects: projects.filter((p) => skillMatchesProject(entry.label, p)),
    };
  });

  const adj = new Map<string, Set<string>>();
  for (const n of built) adj.set(n.id, new Set());
  for (let i = 0; i < built.length; i++) {
    for (let j = i + 1; j < built.length; j++) {
      const a = built[i];
      const b = built[j];
      const sharedProject = a.matchedProjects.some((pa) =>
        b.matchedProjects.some((pb) => pb.id === pa.id)
      );
      const sameDomainAdjacent = a.domainIndex === b.domainIndex && Math.abs(i - j) <= 1;
      if (sharedProject || sameDomainAdjacent) {
        adj.get(a.id)?.add(b.id);
        adj.get(b.id)?.add(a.id);
      }
    }
  }
  return { nodes: built, adjacency: adj };
}

export interface OrbitControlState {
  rotY: number;
  rotX: number;
  velY: number;
  velX: number;
  hoveringNode: boolean;
  dragging: boolean;
}

/**
 * Projects all technology nodes on a true 3D Fibonacci orbital sphere around the
 * centered WebGL monolith at 60 FPS (zero React re-renders per frame), while drawing
 * real 3D-projected co-occurrence laser filaments on an underlying HTML5 Canvas.
 */
export function useOrbit3DSphere(params: {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  stageRef: RefObject<HTMLDivElement | null>;
  nodeElsRef: RefObject<(HTMLButtonElement | null)[]>;
  orbitRef: RefObject<OrbitControlState>;
  nodes: SkillNode[];
  adjacency: Map<string, Set<string>>;
  activeId: string | null;
  domainFilter: number | null;
}): void {
  const {
    canvasRef,
    stageRef,
    nodeElsRef,
    orbitRef,
    nodes,
    adjacency,
    activeId,
    domainFilter,
  } = params;

  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let isVisible = true;
    let w = 1;
    let h = 1;
    let dpr = 1;
    let rafId = 0;
    let lastNow = performance.now();

    const projected = nodes.map(() => ({ x: 0, y: 0, z: 0, depth: 0.5 }));
    const activeLinks = activeId ? adjacency.get(activeId) ?? new Set<string>() : new Set<string>();

    const resize = () => {
      const rect = stage.getBoundingClientRect();
      w = Math.max(1, Math.round(rect.width));
      h = Math.max(1, Math.round(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
    };

    const frame = (now: number) => {
      rafId = 0;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;

      const orb = orbitRef.current;
      if (orb && !reduced) {
        if (!orb.dragging) {
          const autoSpeed = orb.hoveringNode ? 0.015 : 0.19;
          orb.rotY += (autoSpeed + orb.velY) * dt;
          orb.rotX = Math.max(-0.52, Math.min(0.52, orb.rotX + orb.velX * dt));
          const damp = Math.exp(-3.8 * dt);
          orb.velY *= damp;
          orb.velX *= damp;
          // Gentle return of pitch toward subtle isometric tilt
          orb.rotX += (0.14 - orb.rotX) * Math.min(1, dt * 0.9);
        }
      }

      const rotY = orb?.rotY ?? 0.35;
      const rotX = orb?.rotX ?? 0.14;
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);

      const cx = w * 0.5;
      const cy = h * 0.5;
      // Wide elliptical orbital shell framing the centered WebGL monolith cleanly
      const rx = Math.min(w * 0.41, 470);
      const ry = Math.min(h * 0.42, 225);
      const rz = 260;
      const focal = 920;

      const els = nodeElsRef.current;

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        // Rotate unit sphere point around Y then X
        const x1 = n.sx * cosY - n.sz * sinY;
        const z1 = n.sx * sinY + n.sz * cosY;
        const y2 = n.sy * cosX - z1 * sinX;
        const z2 = n.sy * sinX + z1 * cosX;

        const worldX = x1 * rx;
        const worldY = y2 * ry;
        const worldZ = z2 * rz;

        const persp = focal / (focal - worldZ);
        const px = cx + worldX * persp;
        const py = cy + worldY * persp;
        const depth = (z2 + 1) * 0.5; // 0 = far back, 1 = front

        projected[i].x = px;
        projected[i].y = py;
        projected[i].z = z2;
        projected[i].depth = depth;

        const el = els?.[i];
        if (el) {
          const isSelected = n.id === activeId;
          const isLinked = activeLinks.has(n.id);
          const filteredOut = domainFilter !== null && n.domainIndex !== domainFilter;

          const scale = 0.78 + depth * 0.30;
          let alpha = 0.24 + depth * 0.76;
          if (filteredOut) {
            alpha *= 0.22;
          } else if (activeId && !isSelected && !isLinked) {
            alpha *= 0.42;
          }
          if (isSelected) alpha = 1;

          // Smoothly occlude far-side nodes passing behind the solid centered 3D monolith
          const distFromCenter = Math.hypot(px - cx, py - cy);
          const monolithMaskR = Math.min(w, h) * 0.24;
          let occludedBehind = false;
          if (z2 < -0.05 && distFromCenter < monolithMaskR && !isSelected) {
            const backFactor = Math.min(1, (-z2 - 0.05) / 0.35);
            const radialFactor = Math.max(0, 1 - distFromCenter / monolithMaskR);
            const occ = backFactor * radialFactor;
            alpha *= Math.max(0, 1 - occ * 1.15);
            occludedBehind = alpha < 0.12;
          }

          el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -50%) scale(${scale.toFixed(3)})`;
          el.style.opacity = alpha.toFixed(3);
          el.style.pointerEvents = occludedBehind ? 'none' : 'auto';
          el.style.zIndex = String(isSelected ? 40 : Math.round(10 + depth * 24));
        }
      }

      // Draw crisp 3D-projected orbital equator guide & active co-occurrence laser filaments
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // Subtle projected equatorial ellipse
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx * 0.96, ry * 0.34, rotX * 0.35, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(244, 242, 237, 0.055)';
      ctx.lineWidth = 1;
      ctx.stroke();

      if (activeId) {
        const aIdx = nodes.findIndex((n) => n.id === activeId);
        if (aIdx >= 0) {
          const pa = projected[aIdx];
          for (let j = 0; j < nodes.length; j++) {
            if (j === aIdx || !activeLinks.has(nodes[j].id)) continue;
            const pb = projected[j];
            const linkDepth = (pa.depth + pb.depth) * 0.5;

            const mx = (pa.x + pb.x) * 0.5 + (cx - (pa.x + pb.x) * 0.5) * 0.14;
            const my = (pa.y + pb.y) * 0.5 + (cy - (pa.y + pb.y) * 0.5) * 0.14;

            ctx.beginPath();
            ctx.moveTo(pa.x, pa.y);
            ctx.quadraticCurveTo(mx, my, pb.x, pb.y);
            ctx.strokeStyle = `rgba(255, 77, 28, ${(0.14 + linkDepth * 0.36).toFixed(3)})`;
            ctx.lineWidth = 0.8 + linkDepth * 0.5;
            ctx.stroke();

            if (!reduced) {
              const t = (now * 0.00048 + j * 0.19) % 1;
              const inv = 1 - t;
              const dotX = inv * inv * pa.x + 2 * inv * t * mx + t * t * pb.x;
              const dotY = inv * inv * pa.y + 2 * inv * t * my + t * t * pb.y;
              ctx.beginPath();
              ctx.arc(dotX, dotY, 1.8, 0, Math.PI * 2);
              ctx.fillStyle = `rgba(255, 140, 96, ${(0.35 + linkDepth * 0.6).toFixed(3)})`;
              ctx.fill();
            }
          }
        }
      }

      if (!reduced && isVisible && !document.hidden) {
        rafId = window.requestAnimationFrame(frame);
      }
    };

    const start = () => {
      if (rafId !== 0) return;
      lastNow = performance.now();
      rafId = window.requestAnimationFrame(frame);
    };
    const stop = () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    resize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(stage);
    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              isVisible = entries.some((e) => e.isIntersecting);
              if (isVisible) start();
              else stop();
            },
            { threshold: 0 }
          )
        : null;
    io?.observe(stage);

    start();
    return () => {
      stop();
      ro?.disconnect();
      io?.disconnect();
    };
  }, [canvasRef, stageRef, nodeElsRef, orbitRef, nodes, adjacency, activeId, domainFilter]);
}
