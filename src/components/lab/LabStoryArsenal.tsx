import type { PortfolioData } from '../../data/portfolio';

interface LabStoryArsenalProps {
  experience: PortfolioData['experience'];
  skills: PortfolioData['skills'];
  services: PortfolioData['services'];
  highlightedSkill: string | null;
  onSelectSkill: (skill: string) => void;
}

const STICKER_PALETTES = [
  { bg: 'bg-[#D9FF00]', fg: 'text-[#0A0A0D]' },
  { bg: 'bg-[#1947FF]', fg: 'text-[#F2ECE1]' },
  { bg: 'bg-[#FF3B1D]', fg: 'text-[#F2ECE1]' },
  { bg: 'bg-[#121318]', fg: 'text-[#D9FF00]' },
] as const;

const SERVICE_TILTS = ['lg:-rotate-1', 'lg:rotate-1 lg:mt-8', 'lg:-rotate-[0.8deg] lg:mt-3'] as const;
const SERVICE_COLORS = [
  'bg-[#121318] text-[#F2ECE1]',
  'bg-[#D9FF00] text-[#0A0A0D]',
  'bg-[#1947FF] text-[#F2ECE1]',
] as const;

export function LabStoryArsenal({
  experience,
  skills,
  services,
  highlightedSkill,
  onSelectSkill,
}: LabStoryArsenalProps) {
  return (
    <>
      {/* Asymmetric Story Ledger + Interactive Skill Stamp Cloud */}
      <section id="lab-story" className="relative border-t-[3px] border-[#0A0A0D] py-14 sm:py-20">
        <div className="mx-auto max-w-[1380px] px-4 sm:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            {/* Left 5 Cols: Tilted Experience Stamp Ledger */}
            <div className="lg:col-span-5">
              <span className="lab-shadow-sm inline-block rotate-1 bg-[#1947FF] px-3 py-1 font-mono text-xs font-medium tracking-[0.16em] text-[#F2ECE1] uppercase">
                02 // FIELD LOG
              </span>
              <h2 className="mt-3 font-sans text-[clamp(2.25rem,5.5vw,4.25rem)] font-semibold leading-[0.88] tracking-[-0.055em] text-[#0A0A0D] uppercase">
                TIMELINE <span className="lab-outline-ink">STAMP</span>
              </h2>

              <ol className="mt-8 space-y-5 border-l-[3px] border-dashed border-[#0A0A0D] pl-5">
                {experience.map((item, idx) => (
                  <li
                    key={`${item.period}-${item.organization}`}
                    className={`lab-shadow relative bg-[#F2ECE1] p-4 transition-transform duration-200 hover:rotate-0 ${
                      idx % 2 === 0 ? '-rotate-[0.7deg]' : 'rotate-[0.7deg]'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="absolute -left-[29px] top-5 h-3.5 w-3.5 border-2 border-[#0A0A0D] bg-[#FF3B1D]"
                    />
                    <span className="inline-block bg-[#0A0A0D] px-2 py-0.5 font-mono text-[11px] font-medium text-[#D9FF00] tabular-nums">
                      {item.period}
                    </span>
                    <h3 className="mt-2 text-base font-semibold tracking-[-0.02em] text-[#0A0A0D]">
                      {item.role}
                    </h3>
                    <p className="font-mono text-xs text-[#1947FF]">
                      {item.organization} · {item.location}
                    </p>
                    <p className="mt-2 text-sm leading-relaxed text-[#0A0A0D]/80">{item.summary}</p>
                  </li>
                ))}
              </ol>
            </div>

            {/* Right 7 Cols: Tactile Skill Sticker Board (Filters Projects!) */}
            <div id="lab-arsenal" className="lg:col-span-7 lg:pl-4">
              <div className="lab-shadow-lg bg-[#121318] p-5 text-[#F2ECE1] sm:p-8">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <span className="inline-block bg-[#FF3B1D] px-2.5 py-0.5 font-mono text-xs font-medium tracking-[0.14em] text-[#F2ECE1] uppercase">
                      03 // TACTILE STACK BOARD
                    </span>
                    <h2 className="mt-2.5 font-sans text-[clamp(2rem,5vw,3.75rem)] font-semibold leading-[0.9] tracking-[-0.05em] uppercase">
                      CLICK ANY <span className="lab-outline-light">STICKER</span>
                    </h2>
                  </div>
                  <p className="font-mono text-xs text-[#D9FF00]">
                    Tap a tech to filter projects above
                  </p>
                </div>

                <div className="mt-7 space-y-6">
                  {skills.map((group, gi) => {
                    const pal = STICKER_PALETTES[gi % STICKER_PALETTES.length];
                    return (
                      <div key={group.category}>
                        <h3 className="mb-2.5 font-mono text-xs uppercase tracking-[0.16em] text-[#F2ECE1]/65">
                          // {group.category}
                        </h3>
                        <div className="flex flex-wrap gap-2.5">
                          {group.items.map((skill, si) => {
                            const active = highlightedSkill === skill;
                            const rot = ((gi * 3 + si) % 5) - 2;
                            return (
                              <button
                                key={skill}
                                type="button"
                                onClick={() => onSelectSkill(skill)}
                                style={{ transform: `rotate(${active ? 0 : rot}deg)` }}
                                className={`lab-btn px-3 py-1.5 font-mono text-xs font-semibold transition-transform ${
                                  active
                                    ? 'bg-[#D9FF00] text-[#0A0A0D] ring-2 ring-white'
                                    : `${pal.bg} ${pal.fg}`
                                }`}
                              >
                                {skill}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Staggered Brutalist Service Posters */}
      <section className="border-t-[3px] border-[#0A0A0D] py-14 sm:py-20">
        <div className="mx-auto max-w-[1380px] px-4 sm:px-8">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="lab-shadow-sm inline-block -rotate-1 bg-[#D9FF00] px-3 py-1 font-mono text-xs font-semibold tracking-[0.16em] text-[#0A0A0D] uppercase">
                04 // CAPABILITIES
              </span>
              <h2 className="mt-3 font-sans text-[clamp(2.25rem,6vw,4.5rem)] font-semibold leading-[0.88] tracking-[-0.055em] text-[#0A0A0D] uppercase">
                WHAT WE <span className="lab-outline-ink">BUILD</span>
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 lg:items-start">
            {services.map((srv, idx) => (
              <div
                key={srv.index}
                className={`lab-shadow-lg p-5 transition-transform duration-200 hover:rotate-0 sm:p-6 ${
                  SERVICE_TILTS[idx % SERVICE_TILTS.length]
                } ${SERVICE_COLORS[idx % SERVICE_COLORS.length]}`}
              >
                <div className="flex items-center justify-between font-mono text-xs">
                  <span className="border-2 border-current px-2 py-0.5 font-semibold">{srv.index}</span>
                  <span className="tabular-nums opacity-85">{srv.timeline}</span>
                </div>
                <h3 className="mt-4 text-xl font-semibold tracking-[-0.03em]">{srv.title}</h3>
                <p className="mt-2 text-sm leading-relaxed opacity-85">{srv.description}</p>
                <ul className="mt-4 space-y-1.5 border-t-2 border-dashed border-current/35 pt-3 font-mono text-xs">
                  {srv.deliverables.map((d) => (
                    <li key={d}>+ {d}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
