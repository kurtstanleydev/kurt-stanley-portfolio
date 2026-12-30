import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Flame, Orbit, RotateCcw } from 'lucide-react';
import type { PortfolioData } from '../../data/portfolio';

interface LabPhysicsSkillsProps {
  skills: PortfolioData['skills'];
  experience: PortfolioData['experience'];
  highlightedSkill: string | null;
  onSelectSkill: (skill: string) => void;
}

interface PillBody {
  id: string;
  label: string;
  category: string;
  accent: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  rot: number;
  vrot: number;
}

const CAT_ACCENTS = ['#3CFF9E', '#4D7CFF', '#FF5C1A', '#F4F6FB'];

/**
 * Real 60fps 2D rigid-body physics sandbox for Kurt's tech stack (gravity, wall bounce,
 * pill-to-pill elastic collisions, pointer grab-and-fling with real velocity, Zero-G, Explode)
 * paired with a kinetic experience timeline selector.
 */
export function LabPhysicsSkills({
  skills,
  experience,
  highlightedSkill,
  onSelectSkill,
}: LabPhysicsSkillsProps) {
  const arenaRef = useRef<HTMLDivElement>(null);
  const pillRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [zeroG, setZeroG] = useState(false);
  const zeroGRef = useRef(false);
  zeroGRef.current = zeroG;

  const [activeExpIdx, setActiveExpIdx] = useState(0);

  const flatSkills = useMemo(() => {
    const out: { id: string; label: string; category: string; accent: string }[] = [];
    skills.forEach((g, gi) => {
      const accent = CAT_ACCENTS[gi % CAT_ACCENTS.length];
      g.items.forEach((item) => {
        out.push({ id: `${gi}-${item}`, label: item, category: g.category, accent });
      });
    });
    return out;
  }, [skills]);

  const bodiesRef = useRef<PillBody[]>([]);
  const dragRef = useRef<{
    idx: number;
    offsetX: number;
    offsetY: number;
    lastX: number;
    lastY: number;
    moved: boolean;
  } | null>(null);

  const initBodies = useCallback(() => {
    const arena = arenaRef.current;
    const width = arena ? arena.clientWidth : 640;
    bodiesRef.current = flatSkills.map((sk, i) => {
      const estW = Math.max(84, Math.min(200, sk.label.length * 8.4 + 28));
      const estH = 38;
      const cols = Math.max(2, Math.floor((width - 32) / 145));
      const col = i % cols;
      const row = Math.floor(i / cols);
      return {
        ...sk,
        x: 24 + col * ((width - 140) / Math.max(1, cols - 1)) + (row % 2) * 18,
        y: 24 + row * 48,
        vx: (Math.random() - 0.5) * 4,
        vy: Math.random() * 2,
        w: estW,
        h: estH,
        rot: (Math.random() - 0.5) * 12,
        vrot: (Math.random() - 0.5) * 0.6,
      };
    });
  }, [flatSkills]);

  useEffect(() => {
    initBodies();
    const arena = arenaRef.current;
    if (!arena) return;

    let rafId = 0;
    const step = () => {
      const w = arena.clientWidth;
      const h = arena.clientHeight;
      const bodies = bodiesRef.current;
      const grav = zeroGRef.current ? 0 : 0.42;
      const dragIdx = dragRef.current ? dragRef.current.idx : -1;

      for (let i = 0; i < bodies.length; i++) {
        const b = bodies[i];
        const el = pillRefs.current[i];
        if (el && el.offsetWidth > 0) {
          b.w = el.offsetWidth;
          b.h = el.offsetHeight;
        }
        if (i === dragIdx) continue;

        b.vy += grav;
        b.vx *= zeroGRef.current ? 0.996 : 0.992;
        b.vy *= zeroGRef.current ? 0.996 : 0.992;
        b.vrot *= 0.96;

        if (zeroGRef.current) {
          b.vx += (Math.random() - 0.5) * 0.04;
          b.vy += (Math.random() - 0.5) * 0.04;
        }

        b.x += b.vx;
        b.y += b.vy;
        b.rot += b.vrot;

        // Wall bounds + elastic bounce
        if (b.x < 8) {
          b.x = 8;
          b.vx = Math.abs(b.vx) * 0.72;
          b.vrot += b.vy * 0.08;
        } else if (b.x + b.w > w - 8) {
          b.x = Math.max(8, w - 8 - b.w);
          b.vx = -Math.abs(b.vx) * 0.72;
          b.vrot -= b.vy * 0.08;
        }

        if (b.y < 8) {
          b.y = 8;
          b.vy = Math.abs(b.vy) * 0.72;
        } else if (b.y + b.h > h - 8) {
          b.y = Math.max(8, h - 8 - b.h);
          b.vy = -Math.abs(b.vy) * (zeroGRef.current ? 0.85 : 0.52);
          b.vx *= 0.92;
          if (Math.abs(b.vy) < 0.65 && !zeroGRef.current) b.vy = 0;
        }
      }

      // Pairwise AABB-with-soft-separation collision solver
      for (let i = 0; i < bodies.length; i++) {
        for (let j = i + 1; j < bodies.length; j++) {
          const a = bodies[i];
          const b = bodies[j];
          const ax = a.x + a.w * 0.5;
          const ay = a.y + a.h * 0.5;
          const bx = b.x + b.w * 0.5;
          const by = b.y + b.h * 0.5;

          const dx = bx - ax;
          const dy = by - ay;
          const ox = (a.w + b.w) * 0.5 - Math.abs(dx);
          const oy = (a.h + b.h) * 0.5 - Math.abs(dy);

          if (ox > 0 && oy > 0) {
            if (ox < oy) {
              const sign = dx >= 0 ? 1 : -1;
              const push = ox * 0.5;
              if (i !== dragIdx) a.x -= sign * push;
              if (j !== dragIdx) b.x += sign * push;
              const avgVx = (a.vx + b.vx) * 0.5;
              a.vx = avgVx - sign * Math.max(0.6, Math.abs(a.vx - b.vx) * 0.45);
              b.vx = avgVx + sign * Math.max(0.6, Math.abs(a.vx - b.vx) * 0.45);
            } else {
              const sign = dy >= 0 ? 1 : -1;
              const push = oy * 0.5;
              if (i !== dragIdx) a.y -= sign * push;
              if (j !== dragIdx) b.y += sign * push;
              const avgVy = (a.vy + b.vy) * 0.5;
              a.vy = avgVy - sign * Math.max(0.4, Math.abs(a.vy - b.vy) * 0.4);
              b.vy = avgVy + sign * Math.max(0.4, Math.abs(a.vy - b.vy) * 0.4);
            }
            a.vrot += (Math.random() - 0.5) * 0.35;
            b.vrot += (Math.random() - 0.5) * 0.35;
          }
        }
      }

      for (let i = 0; i < bodies.length; i++) {
        const b = bodies[i];
        const el = pillRefs.current[i];
        if (el) {
          el.style.transform = `translate3d(${b.x.toFixed(1)}px, ${b.y.toFixed(1)}px, 0) rotate(${Math.max(-28, Math.min(28, b.rot)).toFixed(1)}deg)`;
        }
      }

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [initBodies]);

  const explodeArena = () => {
    for (const b of bodiesRef.current) {
      b.vx += (Math.random() - 0.5) * 18;
      b.vy -= 12 + Math.random() * 14;
      b.vrot += (Math.random() - 0.5) * 10;
    }
  };

  const activeExp = experience[activeExpIdx] ?? experience[0];

  return (
    <section id="lab-arsenal" className="relative py-16 sm:py-24">
      <div className="mx-auto max-w-[1380px] px-4 sm:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left 7 Cols: REAL 2D RIGID-BODY PHYSICS STACK ARENA */}
          <div className="lg:col-span-7">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <div>
                <span className="font-mono text-xs uppercase tracking-[0.2em] text-[#FF5C1A]">
                  02 // LIVE 2D PHYSICS SANDBOX
                </span>
                <h2 className="mt-1.5 font-sans text-[clamp(2rem,4.5vw,3.5rem)] font-semibold leading-[0.92] tracking-[-0.05em] text-[#F4F6FB]">
                  Grab &amp; Fling the Stack.
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={explodeArena}
                  className="lab-glass inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-mono text-xs text-[#FF5C1A] hover:border-[#FF5C1A]"
                >
                  <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>EXPLODE</span>
                </button>
                <button
                  type="button"
                  onClick={() => setZeroG((z) => !z)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-mono text-xs transition-colors ${
                    zeroG
                      ? 'border-[#3CFF9E] bg-[#3CFF9E]/20 text-[#3CFF9E]'
                      : 'lab-glass text-[#D4DEF5]'
                  }`}
                >
                  <Orbit className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{zeroG ? 'ZERO-G ON' : 'ZERO-G'}</span>
                </button>
                <button
                  type="button"
                  onClick={initBodies}
                  aria-label="Reset physics stack"
                  className="lab-glass inline-flex h-8 w-8 items-center justify-center rounded-full text-[#D4DEF5] hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div
              ref={arenaRef}
              className="lab-glass relative h-[410px] w-full overflow-hidden rounded-3xl sm:h-[450px]"
            >
              <span className="pointer-events-none absolute top-3.5 left-4 font-mono text-[10px] uppercase tracking-[0.18em] text-[#D4DEF5]/40">
                // GRAB + THROW TO COLLIDE · CLICK TO FILTER PROJECTS
              </span>

              {flatSkills.map((sk, idx) => {
                const isSelected = highlightedSkill === sk.label;
                return (
                  <button
                    key={sk.id}
                    ref={(el) => {
                      pillRefs.current[idx] = el;
                    }}
                    type="button"
                    onPointerDown={(e) => {
                      const arena = arenaRef.current;
                      const b = bodiesRef.current[idx];
                      if (!arena || !b) return;
                      e.currentTarget.setPointerCapture(e.pointerId);
                      const rect = arena.getBoundingClientRect();
                      const px = e.clientX - rect.left;
                      const py = e.clientY - rect.top;
                      b.vx = 0;
                      b.vy = 0;
                      b.vrot = 0;
                      dragRef.current = {
                        idx,
                        offsetX: px - b.x,
                        offsetY: py - b.y,
                        lastX: px,
                        lastY: py,
                        moved: false,
                      };
                    }}
                    onPointerMove={(e) => {
                      const drag = dragRef.current;
                      const arena = arenaRef.current;
                      if (!drag || drag.idx !== idx || !arena) return;
                      const rect = arena.getBoundingClientRect();
                      const px = e.clientX - rect.left;
                      const py = e.clientY - rect.top;
                      const b = bodiesRef.current[idx];
                      if (!b) return;
                      const vx = px - drag.lastX;
                      const vy = py - drag.lastY;
                      if (Math.abs(vx) > 2 || Math.abs(vy) > 2) drag.moved = true;
                      b.x = Math.max(8, Math.min(rect.width - b.w - 8, px - drag.offsetX));
                      b.y = Math.max(8, Math.min(rect.height - b.h - 8, py - drag.offsetY));
                      b.vx = Math.max(-24, Math.min(24, vx * 0.95));
                      b.vy = Math.max(-24, Math.min(24, vy * 0.95));
                      drag.lastX = px;
                      drag.lastY = py;
                    }}
                    onPointerUp={(e) => {
                      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                        e.currentTarget.releasePointerCapture(e.pointerId);
                      }
                      const wasTap = dragRef.current && !dragRef.current.moved;
                      dragRef.current = null;
                      if (wasTap) onSelectSkill(sk.label);
                    }}
                    style={{
                      borderColor: isSelected ? '#3CFF9E' : `${sk.accent}55`,
                      backgroundColor: isSelected ? '#3CFF9E' : `${sk.accent}18`,
                      color: isSelected ? '#060811' : sk.accent,
                    }}
                    className="lab-phys-pill rounded-full border px-3.5 py-2 font-mono text-xs font-medium backdrop-blur-md"
                  >
                    {sk.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right 5 Cols: Interactive Kinetic Experience Dial */}
          <div id="lab-story" className="flex flex-col justify-between lg:col-span-5">
            <div>
              <span className="font-mono text-xs uppercase tracking-[0.2em] text-[#4D7CFF]">
                03 // KINETIC FIELD LOG
              </span>
              <h2 className="mt-1.5 font-sans text-[clamp(2rem,4.5vw,3.5rem)] font-semibold leading-[0.92] tracking-[-0.05em] text-[#F4F6FB]">
                Signal Timeline.
              </h2>

              <div className="mt-6 space-y-2.5">
                {experience.map((item, idx) => {
                  const isActive = idx === activeExpIdx;
                  return (
                    <button
                      key={`${item.period}-${item.organization}`}
                      type="button"
                      onClick={() => setActiveExpIdx(idx)}
                      onMouseEnter={() => setActiveExpIdx(idx)}
                      className={`lab-glass block w-full rounded-2xl p-4 text-left transition-all duration-200 ${
                        isActive
                          ? 'translate-x-2 border-[#3CFF9E]/60 bg-[#3CFF9E]/[0.08]'
                          : 'border-white/10 opacity-75 hover:opacity-100'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                        <span className={isActive ? 'text-[#3CFF9E]' : 'text-[#4D7CFF]'}>
                          0{idx + 1} // {item.period}
                        </span>
                        <span className="text-[#D4DEF5]/55">{item.location}</span>
                      </div>
                      <h3 className="mt-1 text-sm font-medium text-[#F4F6FB] sm:text-base">
                        {item.role}
                      </h3>
                      <p className="font-mono text-xs text-[#D4DEF5]/65">{item.organization}</p>
                      {isActive && (
                        <p className="mt-2.5 border-t border-white/10 pt-2.5 text-xs leading-relaxed text-[#D4DEF5]/85">
                          {item.summary}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {activeExp && activeExp.achievements.length > 0 && (
              <div className="lab-glass mt-4 rounded-2xl border-[#4D7CFF]/35 p-4">
                <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#4D7CFF]">
                  ACTIVE NODE TELEMETRY
                </span>
                <p className="mt-1.5 text-xs leading-relaxed text-[#D4DEF5]/85">
                  {activeExp.achievements[0]}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
