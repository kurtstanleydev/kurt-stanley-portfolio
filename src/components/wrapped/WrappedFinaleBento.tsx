import { useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Copy,
  Download,
  RotateCcw,
} from 'lucide-react';
import { copyTextToClipboard } from '../../utils/clipboard';
import { toast } from '../../utils/toast';
import { exportWrappedCardPng } from './wrappedCardExport';
import type { Wrapped2026Stats } from './wrappedStats';
import {
  SHARE_CARD_PALETTES,
  type ShareCardPaletteId,
  type WrappedSlideTheme,
} from './wrappedThemes';

export interface WrappedFinaleBentoProps {
  stats: Wrapped2026Stats;
  theme: WrappedSlideTheme;
  profileName: string;
  handle: string;
  onReplay: () => void;
  onExit: () => void;
}

/**
 * 09 — Apple Bento Keepsake Grid + iPhone Settings–style Grouped Controls.
 */
export function WrappedFinaleBento({
  stats,
  profileName,
  handle,
  onReplay,
  onExit,
}: WrappedFinaleBentoProps) {
  const [paletteId, setPaletteId] = useState<ShareCardPaletteId>('obsidian');
  const [exporting, setExporting] = useState(false);
  const [copied, setCopied] = useState(false);

  const palette =
    SHARE_CARD_PALETTES.find((p) => p.id === paletteId) ?? SHARE_CARD_PALETTES[3];
  const weeks = stats.weeks.slice(-52);
  const isLightCard = palette.id === 'ivory';
  const tileBg = isLightCard ? 'rgba(11, 11, 13, 0.055)' : 'rgba(255, 255, 255, 0.075)';
  const tileBorder = isLightCard ? 'rgba(11, 11, 13, 0.1)' : 'rgba(255, 255, 255, 0.12)';
  const maxMonth = Math.max(...stats.monthly.map((m) => m.count), 1);

  const ringR = 26;
  const ringCirc = 2 * Math.PI * ringR;
  const ringOffset = ringCirc * (1 - Math.min(100, Math.max(0, stats.consistencyPct)) / 100);
  const compactStackName = (name: string) =>
    name === 'TypeScript'
      ? 'TS'
      : name === 'Tailwind CSS'
        ? 'TW'
        : name === 'PostgreSQL'
          ? 'PG'
          : name;
  const topFourStack = stats.topStack.slice(0, 4).map((s) => compactStackName(s.name)).join(' · ');
  const archetypeLabel = stats.archetypeTitle
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());

  const handleDownloadPng = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (exporting) return;
    setExporting(true);
    try {
      const ok = await exportWrappedCardPng(stats, palette, profileName, handle);
      if (ok) toast.success('2026 Bento PNG saved', { id: 'wrapped-export' });
      else toast.error('Could not generate PNG', { id: 'wrapped-export' });
    } finally {
      setExporting(false);
    }
  };

  const handleCopyLink = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const shareUrl = `${window.location.origin}/2026`;
    const ok = await copyTextToClipboard(shareUrl);
    if (ok) {
      setCopied(true);
      toast.success('Link copied', { id: 'wrapped-link', description: shareUrl });
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <div className="flex h-full w-full flex-col justify-between gap-4 py-1 sm:py-3">
      <div className="wrapped-fade flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.18em] text-[#F6F4EF]/55">
        <span>10 — Keepsake</span>
        <span className="hidden sm:inline">2026 Bento Summary</span>
      </div>

      <div className="my-auto grid w-full items-center gap-6 lg:grid-cols-12 lg:gap-10">
        {/* Left: Tactile Apple Bento Keepsake Poster */}
        <div className="wrapped-fade flex justify-center lg:col-span-7 lg:justify-start">
          <div
            className="w-full max-w-[460px] rounded-[20px] p-3.5 transition-colors duration-500 sm:rounded-[22px] sm:p-5 2xl:max-w-[540px] 2xl:p-6"
            style={{
              backgroundColor: palette.bg,
              color: palette.ink,
              boxShadow: `inset 0 1px 0 ${isLightCard ? 'rgba(255,255,255,0.8)' : 'rgba(255,255,255,0.16)'}, 0 0 0 1px ${tileBorder}`,
            }}
          >
            {/* Card header */}
            <div className="mb-2.5 flex items-center justify-between px-0.5 font-mono text-[10px] uppercase tracking-[0.16em] sm:mb-3">
              <span style={{ color: palette.muted }}>{profileName}</span>
              <span style={{ color: palette.accent }}>2026 Wrapped</span>
            </div>

            {/* Bento Grid */}
            <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
              {/* Bento 1 (Full Width): Contributions + Circular Consistency Ring */}
              <div
                className="col-span-2 flex items-center justify-between gap-3 rounded-[14px] p-3 sm:p-4"
                style={{ backgroundColor: tileBg, boxShadow: `inset 0 0 0 1px ${tileBorder}` }}
              >
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-[0.12em]" style={{ color: palette.muted }}>
                    2026 Contributions
                  </div>
                  <div className="mt-1 text-3xl leading-none font-semibold tracking-[-0.045em] tabular-nums sm:text-4xl">
                    {stats.totalContributions.toLocaleString()}
                  </div>
                  <div className="mt-1.5 font-mono text-[10px] tabular-nums" style={{ color: palette.muted }}>
                    {stats.activeDays} / {stats.totalDays} active days · {stats.weeklyAvg}/wk
                  </div>
                </div>

                {/* Live circular consistency ring */}
                <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
                  <svg viewBox="0 0 64 64" className="h-16 w-16 -rotate-90" aria-hidden="true">
                    <circle
                      cx="32"
                      cy="32"
                      r={ringR}
                      fill="none"
                      stroke={tileBorder}
                      strokeWidth="5"
                    />
                    <circle
                      cx="32"
                      cy="32"
                      r={ringR}
                      fill="none"
                      stroke={palette.accent}
                      strokeWidth="5"
                      strokeLinecap="round"
                      strokeDasharray={ringCirc}
                      strokeDashoffset={ringOffset}
                    />
                  </svg>
                  <span className="absolute font-mono text-xs font-semibold tabular-nums">
                    {stats.consistencyPct}%
                  </span>
                </div>
              </div>

              {/* Bento 2: Longest Streak */}
              <div
                className="flex flex-col justify-between rounded-[14px] p-3.5"
                style={{ backgroundColor: tileBg, boxShadow: `inset 0 0 0 1px ${tileBorder}` }}
              >
                <div className="font-mono text-[10px] uppercase tracking-[0.12em]" style={{ color: palette.muted }}>
                  Best Streak
                </div>
                <div className="mt-2 flex items-baseline gap-1 tabular-nums">
                  <span className="text-2xl font-semibold tracking-[-0.04em] sm:text-3xl" style={{ color: palette.accent }}>
                    {stats.longestStreak}
                  </span>
                  <span className="font-mono text-xs" style={{ color: palette.muted }}>
                    days
                  </span>
                </div>
                <div className="mt-1.5 truncate font-mono text-[10px]" style={{ color: palette.muted }}>
                  {stats.longestStreakRange}
                </div>
              </div>

              {/* Bento 3: Peak Month & Micro 12-Bar Silhouette */}
              <div
                className="flex flex-col justify-between rounded-[14px] p-3.5"
                style={{ backgroundColor: tileBg, boxShadow: `inset 0 0 0 1px ${tileBorder}` }}
              >
                <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.12em]">
                  <span style={{ color: palette.muted }}>Peak</span>
                  <span className="tabular-nums" style={{ color: palette.accent }}>
                    {stats.peakCount} · {stats.peakDateLabel}
                  </span>
                </div>
                <div className="mt-2.5 flex h-8 items-end gap-[3px]" aria-hidden="true">
                  {stats.monthly.map((m) => {
                    const hPct = Math.max(16, Math.round((m.count / maxMonth) * 100));
                    const isBest = m.index === stats.peakMonth.index;
                    return (
                      <span
                        key={m.label}
                        className="flex-1 rounded-[1.5px]"
                        style={{
                          height: `${hPct}%`,
                          backgroundColor: isBest ? palette.accent : tileBorder,
                        }}
                      />
                    );
                  })}
                </div>
                <div className="mt-1.5 font-mono text-[10px]" style={{ color: palette.muted }}>
                  Top month: {stats.peakMonth.fullLabel}
                </div>
              </div>

              {/* Bento 4: Shipped Systems */}
              <div
                className="flex flex-col justify-between rounded-[14px] p-3.5"
                style={{ backgroundColor: tileBg, boxShadow: `inset 0 0 0 1px ${tileBorder}` }}
              >
                <div className="font-mono text-[10px] uppercase tracking-[0.12em]" style={{ color: palette.muted }}>
                  Shipped
                </div>
                <div className="mt-1.5 flex items-baseline gap-1.5 tabular-nums">
                  <span className="text-2xl font-semibold tracking-[-0.04em]">
                    0{stats.projects2026.length}
                  </span>
                  <span className="font-mono text-[10px]" style={{ color: palette.muted }}>
                    systems
                  </span>
                </div>
                <div className="mt-1 truncate font-mono text-[10px]" style={{ color: palette.muted }}>
                  {stats.uniqueTechCount} technologies
                </div>
              </div>

              {/* Bento 5: Identity & Core Stack */}
              <div
                className="flex flex-col justify-between rounded-[14px] p-3.5"
                style={{ backgroundColor: tileBg, boxShadow: `inset 0 0 0 1px ${tileBorder}` }}
              >
                <div className="font-mono text-[10px] uppercase tracking-[0.12em]" style={{ color: palette.muted }}>
                  Archetype
                </div>
                <div className="mt-1.5 truncate text-sm font-semibold tracking-[-0.02em]">
                  {archetypeLabel.replace(/^The\s+/i, '')}
                </div>
                <div className="mt-1 truncate font-mono text-[10px]" style={{ color: palette.muted }}>
                  {topFourStack}
                </div>
              </div>

              {/* Bento 6 (Full Width): 52-Week Footprint */}
              {weeks.length > 0 && (
                <div
                  className="col-span-2 rounded-[14px] p-3"
                  style={{ backgroundColor: tileBg, boxShadow: `inset 0 0 0 1px ${tileBorder}` }}
                >
                  <div
                    className="grid gap-[1.5px]"
                    style={{ gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))` }}
                  >
                    {weeks.map((week, wIdx) => (
                      <div key={wIdx} className="grid grid-rows-7 gap-[1.5px]">
                        {week.slice(0, 7).map((day) => (
                          <span
                            key={day.date}
                            className="aspect-square w-full rounded-[1px]"
                            style={{ backgroundColor: palette.heatLevels[day.level] ?? palette.heatLevels[0] }}
                          />
                        ))}
                      </div>
                    ))}
                  </div>
                  <div
                    className="mt-2 flex items-center justify-between font-mono text-[9.5px]"
                    style={{ color: palette.muted }}
                  >
                    <span>github.com/{handle}</span>
                    <span>/2026</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right: iPhone Settings–style Grouped Inset Controls */}
        <div
          className="wrapped-fade mx-auto flex w-full max-w-[460px] flex-col gap-4 lg:col-span-5 lg:max-w-none"
          data-wrapped-interactive="true"
          style={{ animationDelay: '140ms' }}
        >
          {/* Section 1: Edition / Finish (iOS Segmented Picker) */}
          <div>
            <div className="mb-1.5 px-3 font-mono text-[10px] uppercase tracking-[0.14em] text-[#F6F4EF]/45">
              Poster Finish
            </div>
            <div className="rounded-[14px] bg-[#161619] p-1.5 ring-1 ring-white/[0.08]">
              <div className="grid grid-cols-4 gap-1">
                {SHARE_CARD_PALETTES.map((p) => {
                  const active = p.id === palette.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      aria-pressed={active}
                      aria-label={`Select ${p.label} print edition`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setPaletteId(p.id);
                      }}
                      className={`flex min-h-[36px] items-center justify-center gap-1 rounded-[10px] px-1.5 text-[11px] font-medium transition-all sm:gap-1.5 sm:px-2 sm:text-xs ${
                        active
                          ? 'bg-white/[0.13] text-[#F6F4EF] shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]'
                          : 'text-[#F6F4EF]/55 hover:text-[#F6F4EF]'
                      }`}
                    >
                      <span
                        className="h-2 w-2 shrink-0 rounded-full ring-1 ring-white/25 sm:h-2.5 sm:w-2.5"
                        style={{ backgroundColor: p.bg }}
                      />
                      <span>{p.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Section 2: Export & Share (iOS Settings Grouped Inset List) */}
          <div>
            <div className="mb-1.5 px-3 font-mono text-[10px] uppercase tracking-[0.14em] text-[#F6F4EF]/45">
              Share &amp; Export
            </div>
            <div className="overflow-hidden rounded-[14px] bg-[#161619] ring-1 ring-white/[0.08]">
              <button
                type="button"
                onClick={handleDownloadPng}
                disabled={exporting}
                className="flex min-h-[50px] w-full items-center gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-white/[0.04] active:bg-white/[0.07] disabled:opacity-55"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[7px] bg-[#F6F4EF] text-[#09090B]">
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13.5px] font-medium text-[#F6F4EF]">
                    {exporting ? 'Rendering Bento PNG...' : 'Save Poster Image'}
                  </span>
                  <span className="block font-mono text-[10px] text-[#F6F4EF]/45">
                    1080×1350 · High-DPI PNG
                  </span>
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-[#F6F4EF]/35" aria-hidden="true" />
              </button>

              <div className="ml-[52px] h-px bg-white/[0.07]" />

              <button
                type="button"
                onClick={handleCopyLink}
                className="flex min-h-[50px] w-full items-center gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-white/[0.04] active:bg-white/[0.07]"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[7px] bg-white/[0.1] text-[#F6F4EF]">
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13.5px] font-medium text-[#F6F4EF]">
                    {copied ? 'Link Copied' : 'Copy Share Link'}
                  </span>
                  <span className="block font-mono text-[10px] text-[#F6F4EF]/45">
                    kurt-stanley-portfolio.vercel.app/2026
                  </span>
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-[#F6F4EF]/35" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Section 3: Navigation (iOS Settings Grouped Inset List) */}
          <div className="overflow-hidden rounded-[14px] bg-[#161619] ring-1 ring-white/[0.08]">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onReplay();
              }}
              className="flex min-h-[46px] w-full items-center gap-3 px-3.5 py-2 text-left transition-colors hover:bg-white/[0.04] active:bg-white/[0.07]"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[7px] bg-white/[0.08] text-[#F6F4EF]/80">
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <span className="flex-1 text-[13.5px] font-medium text-[#F6F4EF]">
                Replay 2026 Story
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-[#F6F4EF]/35" aria-hidden="true" />
            </button>

            <div className="ml-[52px] h-px bg-white/[0.07]" />

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onExit();
              }}
              className="flex min-h-[46px] w-full items-center gap-3 px-3.5 py-2 text-left transition-colors hover:bg-white/[0.04] active:bg-white/[0.07]"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[7px] bg-white/[0.08] text-[#F6F4EF]/80">
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <span className="flex-1 text-[13.5px] font-medium text-[#F6F4EF]">
                Return to Portfolio
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-[#F6F4EF]/35" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
