import { useCallback, useRef, useState } from 'react';
import { ArrowUpRight, Move, RotateCcw, Shuffle } from 'lucide-react';
import type { PortfolioData, ProjectItem } from '../../data/portfolio';

interface LabHeroProps {
  profile: PortfolioData['profile'];
  projects: ProjectItem[];
  onInspectProject: (project: ProjectItem) => void;
  onJumpSection: (id: string) => void;
}

interface StickerState {
  id: string;
  label: string;
  sub: string;
  bg: string;
  fg: string;
  x: number;
  y: number;
  rot: number;
}

const INITIAL_STICKERS: readonly StickerState[] = [
  { id: 'st-1', label: 'BSIT · NCST', sub: 'CLASS 2027', bg: '#D9FF00', fg: '#0A0A0D', x: 0, y: 0, rot: -5 },
  { id: 'st-2', label: '490+ TESTS', sub: 'SHIPPED', bg: '#1947FF', fg: '#F2ECE1', x: 0, y: 0, rot: 4 },
  { id: 'st-3', label: 'LARAVEL + REACT', sub: 'FULL-STACK', bg: '#FF3B1D', fg: '#F2ECE1', x: 0, y: 0, rot: -3 },
  { id: 'st-4', label: 'CAVITE · UTC+8', sub: 'REMOTE READY', bg: '#121318', fg: '#D9FF00', x: 0, y: 0, rot: 6 },
];

const RIBBON_A = [
  'UNCONVENTIONAL EDITION',
  'FULL-STACK SYSTEMS',
  'LARAVEL 12 · REACT 19 · NEXT.JS 16',
  'ANTI-MINIMALIST SANDBOX',
  'POSTGRESQL · THREE.JS · RUST',
];

const RIBBON_B = [
  'LIKHANGKAMAY ERP',
  'IT OJT 3D CAMPUS',
  'PASTIL NI LILING',
  'MATTER AGENT SWARM',
  'AETHER BROWSER',
];

export function LabHero({ profile, projects, onInspectProject, onJumpSection }: LabHeroProps) {
  const featured = projects.filter((p) => p.featured !== false && Boolean(p.imageUrl));
  const [deckIdx, setDeckIdx] = useState(0);
  const [stickers, setStickers] = useState<StickerState[]>(() => INITIAL_STICKERS.map((s) => ({ ...s })));
  const [movedCount, setMovedCount] = useState(0);

  const dragRef = useRef<{
    id: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const activeBuild = featured[deckIdx % Math.max(1, featured.length)] ?? projects[0];
  const nextBuild = featured[(deckIdx + 1) % Math.max(1, featured.length)];

  const handleStickerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>, sticker: StickerState) => {
      e.currentTarget.setPointerCapture(e.pointerId);
      dragRef.current = {
        id: sticker.id,
        startX: e.clientX,
        startY: e.clientY,
        origX: sticker.x,
        origY: sticker.y,
      };
    },
    []
  );

  const handleStickerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    setStickers((prev) =>
      prev.map((s) => (s.id === drag.id ? { ...s, x: drag.origX + dx, y: drag.origY + dy } : s))
    );
  }, []);

  const handleStickerUp = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragRef.current = null;
    setMovedCount((c) => c + 1);
  }, []);

  const resetStickers = () => {
    setStickers(INITIAL_STICKERS.map((s) => ({ ...s })));
    setMovedCount(0);
  };

  const [firstName, ...rest] = profile.name.trim().toUpperCase().split(/\s+/);
  const lastName = rest.join(' ') || 'STANLEY';

  return (
    <section id="lab-hero" className="relative overflow-x-clip pt-8 pb-10 sm:pt-12 sm:pb-16">
      <div className="mx-auto max-w-[1380px] px-4 sm:px-8">
        {/* Asymmetric Poster Headline + Inline Cutout + Floating Shuffler Deck */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* Left 8 Columns: Monumental Anti-Minimalist Zine Poster Type */}
          <div className="lab-enter relative lg:col-span-8">
            <div className="mb-4 flex flex-wrap items-center gap-2.5">
              <span className="lab-shadow-sm inline-flex items-center gap-2 bg-[#FF3B1D] px-3 py-1 font-mono text-xs font-medium tracking-[0.12em] text-[#F2ECE1] uppercase">
                ISSUE 01 // CHAOS MODE
              </span>
              <span className="lab-shadow-sm inline-flex items-center gap-1.5 bg-[#D9FF00] px-3 py-1 font-mono text-xs font-medium text-[#0A0A0D]">
                <span className="h-2 w-2 rounded-full bg-[#0A0A0D]" />
                {profile.availabilityLabel}
              </span>
            </div>

            <h1 className="font-sans font-semibold tracking-[-0.06em] uppercase leading-[0.84]">
              <span className="block text-[clamp(4rem,13vw,9.75rem)] text-[#0A0A0D] [text-shadow:5px_5px_0_#FF3B1D]">
                {firstName}
              </span>
              <span className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-2">
                <span className="lab-outline-ink text-[clamp(3.6rem,11.8vw,8.75rem)]">
                  {lastName}
                </span>
                {activeBuild?.imageUrl && (
                  <button
                    type="button"
                    onClick={() => onInspectProject(activeBuild)}
                    title={`Inspect ${activeBuild.title}`}
                    className="lab-shadow hidden h-[clamp(3.2rem,7vw,5.4rem)] w-[clamp(6rem,13vw,10.5rem)] -rotate-3 overflow-hidden bg-[#121318] transition-transform duration-200 hover:rotate-0 hover:scale-105 sm:inline-block"
                  >
                    <img
                      src={activeBuild.imageUrl}
                      alt={activeBuild.title}
                      className="h-full w-full object-cover"
                    />
                  </button>
                )}
              </span>
            </h1>

            {/* Asymmetric offset manifesto block */}
            <div className="mt-7 max-w-xl sm:ml-10">
              <p className="lab-shadow bg-[#121318] p-4 text-sm leading-relaxed text-[#F2ECE1] sm:p-5 sm:text-base">
                <span className="font-mono text-xs uppercase tracking-[0.14em] text-[#D9FF00]">
                  // ALTER-EGO BRIEF
                </span>
                <span className="mt-1.5 block">
                  {profile.intro} This is the loud, asymmetric, unhinged playground — same real production systems, zero minimalist restraint.
                </span>
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onJumpSection('lab-work')}
                  className="lab-btn inline-flex min-h-[44px] items-center gap-2 bg-[#1947FF] px-5 py-2.5 font-mono text-xs font-medium tracking-[0.1em] text-[#F2ECE1] uppercase"
                >
                  <span>RAID THE ARCHIVE ({projects.length})</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onJumpSection('lab-contact')}
                  className="lab-btn inline-flex min-h-[44px] items-center gap-2 bg-[#D9FF00] px-5 py-2.5 font-mono text-xs font-medium tracking-[0.1em] text-[#0A0A0D] uppercase"
                >
                  <span>TEAR A TICKET / HIRE</span>
                </button>
              </div>
            </div>

            {/* Interactive Pointer-Draggable Brutalist Zine Stickers */}
            <div className="mt-7 flex flex-wrap items-center gap-3">
              {stickers.map((st) => (
                <div
                  key={st.id}
                  onPointerDown={(e) => handleStickerDown(e, st)}
                  onPointerMove={handleStickerMove}
                  onPointerUp={handleStickerUp}
                  onPointerCancel={handleStickerUp}
                  style={{
                    backgroundColor: st.bg,
                    color: st.fg,
                    transform: `translate3d(${st.x}px, ${st.y}px, 0) rotate(${st.rot}deg)`,
                  }}
                  className="lab-sticker lab-shadow-sm relative z-20 inline-flex items-center gap-2 px-3 py-1.5 font-mono text-[11px] font-medium tracking-[0.08em]"
                >
                  <Move className="h-3 w-3 opacity-65" aria-hidden="true" />
                  <span>{st.label}</span>
                  <span className="opacity-70">/ {st.sub}</span>
                </div>
              ))}
              {movedCount > 0 && (
                <button
                  type="button"
                  onClick={resetStickers}
                  className="lab-shadow-sm inline-flex items-center gap-1 bg-[#F2ECE1] px-2.5 py-1.5 font-mono text-[11px] font-medium text-[#0A0A0D] hover:bg-[#D9FF00]"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  <span>RESET STICKERS</span>
                </button>
              )}
            </div>
          </div>

          {/* Right 4 Columns: Tilted Polaroid Contact-Sheet Deck Shuffler */}
          {activeBuild && (
            <div className="lab-enter relative mt-2 lg:col-span-4 lg:mt-10" style={{ animationDelay: '100ms' }}>
              {nextBuild?.imageUrl && (
                <div
                  aria-hidden="true"
                  className="lab-shadow pointer-events-none absolute inset-0 translate-x-3 translate-y-4 rotate-3 bg-[#1947FF] p-3 opacity-90"
                >
                  <div className="aspect-[16/10] w-full overflow-hidden border-2 border-[#0A0A0D] bg-[#121318]">
                    <img src={nextBuild.imageUrl} alt="" className="h-full w-full object-cover opacity-70" />
                  </div>
                </div>
              )}

              <div className="lab-shadow-lg relative -rotate-2 bg-[#F2ECE1] p-3.5 transition-transform duration-200 hover:rotate-0">
                <div className="mb-2.5 flex items-center justify-between font-mono text-[11px] font-medium tracking-[0.12em] uppercase">
                  <span className="bg-[#0A0A0D] px-2 py-0.5 text-[#D9FF00]">
                    DECK {activeBuild.index} / 0{featured.length}
                  </span>
                  <span>{activeBuild.category}</span>
                </div>

                <button
                  type="button"
                  onClick={() => onInspectProject(activeBuild)}
                  className="group relative block aspect-[16/10] w-full overflow-hidden border-2 border-[#0A0A0D] bg-[#121318] text-left"
                >
                  {activeBuild.imageUrl && (
                    <img
                      src={activeBuild.imageUrl}
                      alt={activeBuild.title}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  )}
                  <span className="absolute right-2 bottom-2 border-2 border-[#0A0A0D] bg-[#D9FF00] px-2 py-0.5 font-mono text-[10px] font-medium text-[#0A0A0D] uppercase">
                    INSPECT
                  </span>
                </button>

                <div className="mt-3 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="truncate text-sm font-semibold tracking-[-0.02em] text-[#0A0A0D]">
                      {activeBuild.title.split('—')[0]?.trim()}
                    </h2>
                    <p className="mt-0.5 line-clamp-2 text-xs text-[#0A0A0D]/75">
                      {activeBuild.summary}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDeckIdx((i) => i + 1)}
                    aria-label="Shuffle next featured project"
                    className="lab-btn shrink-0 bg-[#FF3B1D] p-2.5 text-[#F2ECE1]"
                  >
                    <Shuffle className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Criss-Crossing Diagonal Counter-Scrolling Kinetic Ticker Ribbons */}
      <div className="relative mt-14 -mx-4 space-y-2.5 sm:mt-16" aria-hidden="true">
        <div className="-rotate-1 border-y-[2.5px] border-[#0A0A0D] bg-[#D9FF00] py-2.5">
          <div className="lab-marquee-track font-mono text-xs font-semibold tracking-[0.18em] text-[#0A0A0D] uppercase sm:text-sm">
            {[...RIBBON_A, ...RIBBON_A, ...RIBBON_A, ...RIBBON_A].map((item, idx) => (
              <span key={idx} className="mx-5 inline-flex items-center gap-5">
                <span>{item}</span>
                <span className="inline-block h-2 w-2 rotate-45 bg-[#0A0A0D]" />
              </span>
            ))}
          </div>
        </div>

        <div className="rotate-1 border-y-[2.5px] border-[#0A0A0D] bg-[#1947FF] py-2">
          <div className="lab-marquee-track lab-marquee-track--reverse font-mono text-xs font-medium tracking-[0.18em] text-[#F2ECE1] uppercase">
            {[...RIBBON_B, ...RIBBON_B, ...RIBBON_B, ...RIBBON_B].map((item, idx) => (
              <span key={idx} className="mx-6 inline-flex items-center gap-6">
                <span>{item}</span>
                <span className="text-[#D9FF00]">//</span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
